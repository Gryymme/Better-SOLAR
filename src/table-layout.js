// End at half a subsequent row, including when rows wrap to different heights.
export function halfRowHeight(header,rows,limit){
 if(header+rows.reduce((sum,height)=>sum+height,0)<=limit)return null;
 let used=header,best=null;
 for(const height of rows){if(used+height/2<=limit)best=used+height/2;else break;used+=height;}
 return best;
}

const mounted=new Map();
const originalText=new WeakMap();
let measureContext;
let segmenter;

function wrapBody(table){
 if(!table.offsetWidth)return;
 measureContext??=document.createElement('canvas').getContext('2d');
 if(!measureContext)return;
 const widths=new Map(),updates=[];
 for(const cell of table.querySelectorAll('tbody td')){
   const style=getComputedStyle(cell);
   const width=parseFloat(style.width)-(style.boxSizing==='border-box'?
     ['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((sum,key)=>sum+parseFloat(style[key]),0):0);
   if(width<=0)continue;
   const walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);
   for(let node=walker.nextNode();node;node=walker.nextNode()){
     const source=originalText.get(node)??node.data;
     if(!source.trim())continue;
     const {fontStyle,fontWeight,fontSize,fontFamily}=getComputedStyle(node.parentElement);
     measureContext.font=`${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
     const value=source.replace(/\S+/gu,word=>{
       const key=measureContext.font+'\n'+word;
       if(!widths.has(key))widths.set(key,measureContext.measureText(word).width);
       if(widths.get(key)<=width)return word;
       // Soft hyphens are drawn only where the browser breaks a token.
       segmenter??=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
       const letters=segmenter?Array.from(segmenter.segment(word),part=>part.segment):Array.from(word);
       return letters.join('\u00ad');
     });
     if(value!==node.data)updates.push([node,source,value]);
   }
 }
 for(const [node,source,value] of updates){
   originalText.set(node,source);
   node.data=value;
 }
}
function layout(wrapper){
 const table=wrapper.querySelector('table');
 if(!table)return;
 wrapBody(table);
 if(wrapper.classList.contains('offering-table-scroll'))fit(wrapper);
}

function fit(wrapper){
 if(!wrapper.isConnected)return;
 wrapper.style.removeProperty('height');
 if(wrapper.scrollHeight<=wrapper.clientHeight+1)return;
 const table=wrapper.querySelector('table'),rows=[...table.querySelectorAll('tbody tr')];
 const borders=wrapper.offsetHeight-wrapper.clientHeight;
 const limit=wrapper.clientHeight;
 // Offset sizes ignore a dialog's opening scale animation.
 const height=halfRowHeight(table.querySelector('thead').offsetHeight,rows.map(row=>row.offsetHeight),limit);
 if(height!==null)wrapper.style.height=`${height+borders}px`;
}
export function syncTablePeeks(scope=document){
 for(const [wrapper,observer] of mounted)if(!wrapper.isConnected){observer?.disconnect();mounted.delete(wrapper);}
 for(const wrapper of scope.querySelectorAll('.table-scroll')){
   if(!mounted.has(wrapper)){
     const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>layout(wrapper)):null;
     observer?.observe(wrapper.querySelector('table'));
     if(wrapper.closest('#modal-offers'))observer?.observe(wrapper.parentElement);
     mounted.set(wrapper,observer);
   }
   layout(wrapper);
 }
}
if(typeof addEventListener==='function')addEventListener('resize',()=>{for(const wrapper of mounted.keys())layout(wrapper);});

// Cached reminders use inert image data URLs for offline display.
export function isReminderImage(image){
 if(typeof image?.dataUrl!=='string'||image.dataUrl.length>12000000||
   !/^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/]+={0,2}$/i.test(image.dataUrl)||
   (image.dataUrl.length-image.dataUrl.indexOf(',')-1)%4!==0)return false;
 if(image.alt!=null&&typeof image.alt!=='string')return false;
 try{
   const url=new URL(image.sourceUrl);
   return url.protocol==='https:'&&!url.username&&!url.password;
 }catch{return false;}
}

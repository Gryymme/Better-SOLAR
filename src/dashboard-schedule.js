import {clean} from './core.js';

export const assessmentStatus=record=>clean(record?.data?.summary?.['Enrollment Status']).toUpperCase();

function academicPeriod(record){
 const year=clean(record.year).match(/^(\d{4})\s*[-–—]?\s*(\d{4})$/);
 const term=clean(record.term);
 return year&&/^\d+$/.test(term)&&Number(term)>0?[Number(year[1]),Number(year[2]),Number(term)]:null;
}

export function dashboardSchedule(records,selection=null,owner=records[0]?.owner||''){
 const choices=records.flatMap(record=>{
  if(record.category!=='Assessment'||(record.owner||'')!==owner||!Array.isArray(record.data?.courses))return [];
  const student=clean(record.data.summary?.['Student Number']);
  if(owner&&student&&student!==clean(owner))return [];
  const period=academicPeriod(record);
  return period?[{record,period}]:[];
 }).sort((a,b)=>b.period[0]-a.period[0]||b.period[1]-a.period[1]||b.period[2]-a.period[2]).map(entry=>entry.record);
 const latest=choices.find(record=>assessmentStatus(record)==='ENROLLED')??null;
 const manual=choices.find(record=>record.id===selection)??null;
 return {choices,latest,displayed:manual??latest,selection:manual?.id??null};
}

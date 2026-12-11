import assert from 'node:assert/strict';
import test from 'node:test';
import {dashboardSchedule} from '../src/dashboard-schedule.js';
import {canonicalData} from '../src/db.js';
import {recordsRevision} from '../src/view-state.js';

const owner='student-1';
function assessment(term,year,status,changes={}){
 return {
  id:`${owner}|Assessment|${term}|${year}`,owner,category:'Assessment',term,year,
  scrapedAt:'2027-01-15T00:00:00Z',status:'success',
  data:{summary:{'Enrollment Status':status,'Student Number':owner},courses:[{code:'TEST101'}]},
  ...changes
 };
}

test('following latest advances only after a newer assessment is marked enrolled',()=>{
 const first=assessment('1','20262027','ENROLLED');
 const registered=assessment('2','20262027','REGISTERED');
 const enrolled={...registered,data:{...registered.data,summary:{...registered.data.summary,'Enrollment Status':' \tEnrolled\n'}}};
 assert.equal(dashboardSchedule([first]).displayed,first);
 assert.equal(dashboardSchedule([registered,first]).displayed,first);
 assert.deepEqual(registered.data.courses,enrolled.data.courses);
 assert.notEqual(canonicalData(registered.data),canonicalData(enrolled.data));
 assert.notEqual(recordsRevision([registered,first]),recordsRevision([enrolled,first]));
 assert.equal(dashboardSchedule([first,enrolled]).displayed,enrolled);
});

test('orders school years and numeric terms independently of profile, insertion order, or timestamps',()=>{
 const profile={owner,category:'User Profile',data:{enrollmentHeading:'Term 12 SY 20252026'}};
 const old=assessment('12','20252026','ENROLLED',{scrapedAt:'2028-01-01'});
 const term2=assessment('2','20262027','ENROLLED');
 const term10=assessment('10','2026 – 2027','ENROLLED',{scrapedAt:'2026-01-01'});
 assert.deepEqual(dashboardSchedule([profile,old,term2,term10]).choices,[term10,term2,old]);
 assert.equal(dashboardSchedule([profile,old,term2,term10]).latest,term10);
});

test('handles missing defaults, empty schedules, retained caches and student isolation',()=>{
 const registered=assessment('2','20262027','REGISTERED');
 const notEnrolled=assessment('3','20262027','not   enrolled');
 const wrongOwner=assessment('4','20262027','ENROLLED',{owner:'student-2',id:'foreign'});
 const wrongSummary=assessment('5','20262027','ENROLLED');
 wrongSummary.data.summary['Student Number']='student-2';
 const failed=assessment('6','20262027','ENROLLED',{status:'error',data:null});
 const records=[registered,notEnrolled,wrongOwner,wrongSummary,failed];
 assert.equal(dashboardSchedule([]).displayed,null);
 assert.equal(dashboardSchedule(records,null,owner).displayed,null);
 assert.deepEqual(dashboardSchedule(records,'foreign',owner).choices,[notEnrolled,registered]);
 const retained=assessment('1','20262027','ENROLLED',{status:'error'});
 assert.equal(dashboardSchedule([...records,retained],null,owner).displayed,retained);
 const empty=assessment('6','20262027','ENROLLED');
 empty.data.courses=[];
 assert.equal(dashboardSchedule([empty,retained]).displayed,empty);
});

test('preserves manual selection across refresh and resumes latest when cleared or removed',()=>{
 const old=assessment('1','20262027','ENROLLED');
 const latest=assessment('2','20262027','ENROLLED');
 const historical=assessment('3','20252026','REGISTERED');
 const updated={...historical,scrapedAt:'2027-03-02T00:00:00Z'};
 const initial=dashboardSchedule([old,historical],historical.id);
 assert.equal(initial.displayed,historical);
 const refreshed=dashboardSchedule([latest,updated,old],initial.selection);
 assert.equal(refreshed.displayed,updated);
 assert.equal(refreshed.latest,latest);
 assert.equal(dashboardSchedule([old,latest,updated],null).displayed,latest);
 const removed=dashboardSchedule([old,latest],refreshed.selection);
 assert.equal(removed.displayed,latest);
 assert.equal(removed.selection,null);
});

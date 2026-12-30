const sum=a=>a.reduce((x,y)=>x+y,0);
function stats(v,std){if(!v.length)return null;const s=[...v].sort((a,b)=>a-b),m=s.length>>1,avg=sum(v)/v.length;
return{n:v.length,avg,min:s[0],max:s[s.length-1],med:s.length%2?s[m]:(s[m-1]+s[m])/2,vr:std?avg-std:null,pct:std?(avg-std)/std*100:null}}
const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
function shiftOf(d,shifts){const t=d.getHours()*60+d.getMinutes();return shifts.find(s=>{const a=mins(s.start),b=mins(s.end);return a<b?t>=a&&t<b:t>=a||t<b})?.name||'-'}
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
/* production day starts when shift A starts, so night shift stays on one date */
function prodDay(d,shifts){const x=new Date(d);if(x.getHours()*60+x.getMinutes()<mins(shifts[0].start))x.setDate(x.getDate()-1);return ymd(x)}
function oee(e){const planned=e.planned-e.excluded,down=e.breakdown+e.setup+e.material+e.other,op=planned-down;
if([e.planned,e.excluded,e.breakdown,e.setup,e.material,e.other,e.total,e.good,e.target,e.ideal].some(x=>!(x>=0)))return{error:'Enter numbers of 0 or more.'};
if(planned<=0||op<=0)return{error:'Planned and operating time must be above 0.'};
if(e.good>e.total)return{error:'Good quantity cannot exceed total quantity.'};
const A=op/planned,P=e.ideal*e.total/(op*60),Q=e.total?e.good/e.total:0;
return{planned,op,down,A:A*100,P:P*100,Q:Q*100,OEE:A*P*Q*100,ach:e.target?e.total/e.target*100:null,rej:e.total?(e.total-e.good)/e.total*100:0}}
if(typeof module!=='undefined')module.exports={stats,shiftOf,prodDay,oee};

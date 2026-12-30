const TABS=['Dashboard','Cycle time','Machines','Reports','OEE and production','Settings'];
let S={machines:[['M01','Machine 01','Tensioner Assembly',12],['M02','Machine 02','VCT Assembly',15],['M03','Machine 03','Center Bolt Assembly',10]].map(a=>({id:a[0],name:a[1],line:'Line 1',part:'',product:a[2],std:a[3],status:'Active',demo:true})),
cycles:[],oee:[],shifts:[{name:'A',start:'06:00',end:'14:00'},{name:'B',start:'14:00',end:'22:00'},{name:'C',start:'22:00',end:'06:00'}],dark:false};
let tab=TABS[0],sel='M01',t0=null,edit=null,F={view:'Hourly',date:'',shift:'',line:'',machine:''},db,result='';
const $=q=>document.querySelector(q),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),n=(x,d=2)=>x==null?'-':x.toFixed(d);
const M=id=>S.machines.find(m=>m.id===id),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const table=(h,r)=>r.length?`<table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(c=>`<tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table>`:'<p>No records yet.</p>';
const cls=p=>p==null?'':p<=0?'g':p<=5?'a':'r';
const opts=(a,v)=>a.map(([k,l])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`).join('');
const inp=(id,label,v='',type='number')=>`<label>${label}<input id="${id}" type="${type}" value="${esc(v)}"></label>`;
function save(){const q=db.transaction('s','readwrite');q.objectStore('s').put(S,'state');q.onerror=q.onabort=()=>alert('Save failed. Export a backup now.')}
function statsRow(label,list,std){const s=stats(list.map(c=>c.ct),std);return[label,s.n,n(s.avg),n(s.min),n(s.max),n(s.med),n(std),`<span class="${cls(s.pct)}">${n(s.vr)} (${n(s.pct,1)}%)</span>`]}
const HEAD=['Group','Cycles','Avg s','Min','Max','Median','Std','Variance'];
function render(){
document.body.className=S.dark?'dark':'';$('#net').textContent=navigator.onLine?'● Online':'● Offline, records stay on this device';
$('#nav').innerHTML=TABS.map(t=>`<button class="${t===tab?'on':''}" data-tab="${t}">${t}</button>`).join('');
if(!M(sel))sel=S.machines[0]?.id;
const mo=S.machines.map(m=>[m.id,m.id+' '+m.product+(m.demo?' (DEMO)':'')]);let h='';
if(tab===TABS[0]){
const today=prodDay(new Date(),S.shifts),todayCycles=S.cycles.filter(c=>prodDay(new Date(c.ts),S.shifts)===today),avg=todayCycles.length?todayCycles.reduce((a,c)=>a+c.ct,0)/todayCycles.length:null;
const todayOee=S.oee.filter(e=>e.date===today),oa=todayOee.length?todayOee.reduce((a,e)=>a+oee(e).A,0)/todayOee.length:null,shift=shiftOf(new Date(),S.shifts);
h=`<section><h2>Production overview</h2><div class="subtle">Production date ${today} · Current shift ${shift} · ${navigator.onLine?'Online':'Offline mode'}</div>
<div class="kpis"><div class="kpi"><small>Cycles recorded today</small><strong>${todayCycles.length}</strong></div><div class="kpi"><small>Average cycle time</small><strong>${n(avg)} <small>s</small></strong></div><div class="kpi"><small>Active machines</small><strong>${S.machines.filter(m=>m.status==='Active').length}</strong></div><div class="kpi"><small>Average OA (logged shifts)</small><strong>${n(oa,1)}${oa==null?'':'%'}</strong></div></div></section>
<section><h2>Machine status & standards</h2>${table(['Machine','Product','Line','Standard CT','Today cycles','Today avg CT'],S.machines.map(m=>{const a=todayCycles.filter(c=>c.m===m.id);return[esc(m.id+' · '+m.name),esc(m.product),esc(m.line),n(m.std),a.length,n(a.length?a.reduce((x,c)=>x+c.ct,0)/a.length:null)]}))}</section>
<section><h2>Quick actions</h2><div class="row"><button data-tab="Cycle time">Start cycle monitoring</button><button data-tab="OEE and production">Enter shift production / OEE</button><button data-tab="Reports">Open production reports</button></div></section>`;
}
if(tab===TABS[1]){const m=M(sel),l=S.cycles.filter(c=>c.m===sel);
h=!m?'<section>Add a machine first.</section>':`<section><select id="sel" ${t0?'disabled':''}>${opts(mo,sel)}</select> Standard ${m.std} s<div id="clock">0.00</div><div class="big">${t0?'<button data-do="lap">Cycle done</button><button data-do="stop">Stop and record</button><button data-do="cancel">Discard</button>':'<button data-do="start" style="grid-column:1/-1">Start</button>'}</div></section>
<section>${table(HEAD,l.length?[statsRow('All readings',l,m.std)]:[])}</section><section>${table(['Time','CT s',''],l.slice(-15).reverse().map(c=>[new Date(c.ts).toLocaleString(),n(c.ct),`<button data-del="${esc(c.id)}">Delete</button>`]))}</section>`}
if(tab===TABS[2]){const e=M(edit)||{};h=`<section class="row">${[['id','Machine ID'],['name','Name'],['line','Line'],['part','Part number'],['product','Product'],['std','Standard CT s'],['status','Status']].map(([k,l])=>inp('m_'+k,l,e[k],k==='std'?'number':'text')).join('')}<button data-do="machine">${edit?'Save machine':'Add machine'}</button></section>
<section>${table(['ID','Product','Line','Std s','Status',''],S.machines.map(m=>[esc(m.id)+(m.demo?' DEMO':''),esc(m.product),esc(m.line),m.std,esc(m.status),`<button data-edit="${esc(m.id)}">Edit</button> <button data-rm="${esc(m.id)}">Delete</button>`]))}</section>`}
if(tab===TABS[3]){const l=S.cycles.filter(c=>{const d=new Date(c.ts),m=M(c.m);return(!F.date||prodDay(d,S.shifts)===F.date)&&(!F.shift||shiftOf(d,S.shifts)===F.shift)&&(!F.machine||c.m===F.machine)&&(!F.line||m?.line===F.line)});
const g={};l.forEach(c=>{const d=new Date(c.ts),day=prodDay(d,S.shifts),k=F.view==='Hourly'?ymd(d)+' '+String(d.getHours()).padStart(2,'0')+':00':F.view==='Shift'?day+' shift '+shiftOf(d,S.shifts):day;(g[k+'|'+c.m]??=[]).push(c)});
const keys=Object.keys(g).sort(),avg=k=>stats(g[k].map(c=>c.ct)).avg,max=Math.max(...keys.map(avg),1),name=k=>esc(k.replace('|',' · '));
h=`<section class="row"><select data-f="view">${opts(['Hourly','Shift','Daily'].map(x=>[x,x]),F.view)}</select>${inp('f_date','Date',F.date,'date')}<select data-f="shift">${opts([['','All shifts'],...S.shifts.map(s=>[s.name,'Shift '+s.name])],F.shift)}</select><select data-f="line">${opts([['','All lines'],...[...new Set(S.machines.map(m=>m.line))].map(x=>[x,x])],F.line)}</select><select data-f="machine">${opts([['','All machines'],...mo],F.machine)}</select></section>
<section>${table(HEAD,keys.map(k=>statsRow(name(k),g[k],M(g[k][0].m)?.std)))}</section><section>Average CT trend${keys.slice(-24).map(k=>`<div><small>${name(k)}: ${n(avg(k))} s</small><div class="bar" style="width:${avg(k)/max*100}%"></div></div>`).join('')}</section><section class="row"><button data-do="reportcsv">Export filtered report CSV</button></section>`}
if(tab===TABS[4]){h=`<section class="row"><label>Machine<select id="o_m">${opts(mo,sel)}</select></label>${inp('o_date','Date',prodDay(new Date(),S.shifts),'date')}<label>Shift<select id="o_shift">${opts(S.shifts.map(s=>[s.name,s.name]),shiftOf(new Date(),S.shifts))}</select></label>${[['planned','Planned min',480],['excluded','Excluded min',0],['breakdown','Breakdown min',0],['setup','Setup min',0],['material','Material short min',0],['other','Other down min',0],['ideal','Ideal CT s',M(sel)?.std],['target','Target qty',0],['total','Total qty',0],['good','Good qty',0]].map(([k,l,v])=>inp('o_'+k,l,v)).join('')}${inp('o_reason','Downtime reason','','text')}<button data-do="oee">Save shift entry</button></section><p>${result}</p>
<section>${table(['Date, shift, machine','OA %','Perf %','Qual %','OEE %','Down min','Achieved %','Reject %','Reason'],S.oee.map(e=>{const r=oee(e);return[esc(e.date+' '+e.shift+' '+e.m),n(r.A,1),`<span class="${r.P>100?'r':''}">${n(r.P,1)}${r.P>100?' check ideal CT':''}</span>`,n(r.Q,1),`<b class="${r.OEE>=85?'g':r.OEE>=60?'a':'r'}">${n(r.OEE,1)}</b>`,r.down,n(r.ach,1),n(r.rej,1),esc(e.reason)]}).reverse())}</section>`}
if(tab===TABS[5]){h=`<section class="row">${S.shifts.map((s,i)=>inp('s_s'+i,'Shift '+s.name+' start',s.start,'time')+inp('s_e'+i,'end',s.end,'time')).join('')}<button data-do="shifts">Save shifts</button></section>
<section class="row"><button data-do="theme">Dark / light</button><button data-do="csv">Export cycles CSV</button><button data-do="oeeCsv">Export OEE CSV</button><button data-do="backup">Download backup</button><label>Restore backup<input type="file" id="restore" accept=".json"></label><button data-do="demo">Clear demo data</button></section>`}
$('#main').innerHTML=h}
function record(){const now=Date.now();S.cycles.push({id:uid(),m:sel,ct:Math.round((now-t0)/10)/100,ts:now,demo:false});save();return now}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click()}
const V=id=>$('#'+id).value.trim();
const act={start(){t0=Date.now()},lap(){t0=record()},stop(){record();t0=null},cancel(){t0=null},
machine(){const m={};['id','name','line','part','product','std','status'].forEach(k=>m[k]=V('m_'+k));m.std=+m.std;
if(!m.id||!(m.std>0))return alert('Enter a machine ID and a standard CT above 0.');
if(!edit&&M(m.id))return alert('That machine ID already exists.');
if(edit){m.id=edit;Object.assign(M(edit),m,{demo:M(edit).demo})}else S.machines.push(m);edit=null;save()},
oee(){const e={id:uid(),m:V('o_m'),date:V('o_date'),shift:V('o_shift'),reason:V('o_reason')};['planned','excluded','breakdown','setup','material','other','ideal','target','total','good'].forEach(k=>e[k]=V('o_'+k)===''?NaN:+V('o_'+k));const r=oee(e);if(r.error)return alert(r.error);S.oee.push(e);save();result=`Saved. OEE ${n(r.OEE,1)}%`},
shifts(){S.shifts.forEach((s,i)=>{s.start=V('s_s'+i)||s.start;s.end=V('s_e'+i)||s.end});save()},
theme(){S.dark=!S.dark;save()},
csv(){const q=x=>'"'+String(x).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';download('cycles.csv',[['machine','product','timestamp','shift','production_day','ct_seconds','demo'],...S.cycles.map(c=>{const d=new Date(c.ts);return[c.m,M(c.m)?.product||'',d.toISOString(),shiftOf(d,S.shifts),prodDay(d,S.shifts),c.ct,c.demo]})].map(r=>r.map(q).join(',')).join('\n'))},
backup(){download('spm-backup.json',JSON.stringify({version:1,exportedAt:new Date().toISOString(),...S},null,2))},
reportcsv(){const rows=[['timestamp','machine','product','line','shift','production_day','cycle_time_seconds'],...S.cycles.filter(c=>{const d=new Date(c.ts),m=M(c.m);return(!F.date||prodDay(d,S.shifts)===F.date)&&(!F.shift||shiftOf(d,S.shifts)===F.shift)&&(!F.machine||c.m===F.machine)&&(!F.line||m?.line===F.line)}).map(c=>{const d=new Date(c.ts),m=M(c.m);return[d.toISOString(),c.m,m?.product||'',m?.line||'',shiftOf(d,S.shifts),prodDay(d,S.shifts),c.ct]})];download('spm-filtered-production-report.csv',rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\\n'))},
oeeCsv(){const rows=[['date','shift','machine','planned_min','operating_min','downtime_min','OA_pct','performance_pct','quality_pct','OEE_pct','target_qty','total_qty','good_qty','achievement_pct','rejection_pct','reason'],...S.oee.map(e=>{const r=oee(e);return[e.date,e.shift,e.m,r.planned,r.op,r.down,r.A,r.P,r.Q,r.OEE,e.target,e.total,e.good,r.ach,r.rej,e.reason]})];download('spm-oee-report.csv',rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\\n'))},
demo(){if(!confirm('Remove demo records? Real records stay.'))return;S.cycles=S.cycles.filter(c=>!c.demo);S.machines=S.machines.filter(m=>!m.demo||S.cycles.some(c=>c.m===m.id)||S.oee.some(e=>e.m===m.id));save()}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
if(d.tab){if(t0)return alert('Stop or discard the running cycle first.');tab=d.tab}
else if(d.do){act[d.do]()}
else if(d.del){if(!confirm('Delete this reading?'))return;S.cycles=S.cycles.filter(c=>c.id!==d.del);save()}
else if(d.edit)edit=d.edit;
else if(d.rm){if(!confirm('Delete this machine? Its readings are kept.'))return;S.machines=S.machines.filter(m=>m.id!==d.rm);edit=null;save()}
render()});
document.addEventListener('change',async e=>{const t=e.target;
if(t.id==='sel')sel=t.value;else if(t.dataset.f)F[t.dataset.f]=t.value;else if(t.id==='f_date')F.date=t.value;
else if(t.id==='restore'){try{const b=JSON.parse(await t.files[0].text());if(!b||!Array.isArray(b.machines)||!Array.isArray(b.cycles)||!Array.isArray(b.oee)||!Array.isArray(b.shifts)||typeof b.dark!=='boolean')throw Error('Invalid backup structure');for(const k of['machines','cycles','oee']){const have=new Set(S[k].map(x=>x.id));S[k].push(...b[k].filter(x=>x&&typeof x.id==='string'&&!have.has(x.id)))}save();alert('Backup merged. Existing records were preserved.')}catch{alert('That file is not a valid backup.')}}
else return;render()});
setInterval(()=>{if(t0&&$('#clock'))$('#clock').textContent=((Date.now()-t0)/1000).toFixed(2)},50);
addEventListener('online',()=>{if(!t0)render()});addEventListener('offline',()=>{if(!t0)render()});
const o=indexedDB.open('spm',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');
o.onerror=()=>$('#main').textContent='Storage unavailable. Turn off private browsing and reload.';
o.onsuccess=()=>{db=o.result;const g=db.transaction('s').objectStore('s').get('state');g.onsuccess=()=>{if(g.result)S=g.result;else save();render()}};
navigator.storage?.persist?.();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');

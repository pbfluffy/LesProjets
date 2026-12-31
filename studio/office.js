/* ============================================================================
   Pumba & Co. — Pixel Virtual Office · logic
   Forked from Pum's Office (studio). Adds: day/night theme toggle, bilingual
   TH/EN, click-to-assign tasks, layout switcher, plus the ambient scene,
   telemetry, day-phase dial, EQ visualizer, live work-log & Web-Audio music.
   ============================================================================ */

/* Art = small copies of the "Montreal French with Pumba" series pictures. cx = middle, foot = where the feet stand,
   size = width of the square picture, head = top of the ears (all % of the stage). */
const CREW='assets/crew/', ROOM='assets/room/';
const art=(who,pose)=>CREW+who+'-'+pose+'.webp';

/* ── Crew: the cast of the series, each with a tech job in building Montreal French ──────
   tall = how much of the square picture the character fills. */
const DOGS = {
  Pumba:   { roleKey:'roleP', skills:{"en":["Planning","Code review","Releases"],"th":["วางแผน","รีวิวโค้ด","ปล่อยงาน"]}, about:{en:"Plans the work and decides when it ships",th:"วางแผนงานและตัดสินใจว่าจะปล่อยเมื่อไร"}, cv:'--pumba', art:'corgi', size:37, tall:.62, tasks:[{en:"planning the release",th:"วางแผนรีลีส"},{en:"reviewing the code",th:"รีวิวโค้ด"},{en:"fixing the roadmap",th:"ปรับ roadmap"},{en:"writing the script tool",th:"เขียนเครื่องมือทำบท"},{en:"shipping it",th:"ปล่อยรีลีส"}] },
  'Boréal':{ roleKey:'roleB', skills:{"en":["Animation","Voices","Captions"],"th":["แอนิเมชัน","เสียงพากย์","ซับไตเติล"]}, about:{en:"Turns scripts into voices and finished episodes",th:"เปลี่ยนบทเป็นเสียงพากย์และวิดีโอ"}, cv:'--boreal', art:'bear', size:36, tall:.80, tasks:[{en:"rendering an episode",th:"เรนเดอร์ตอนใหม่"},{en:"tuning the voices",th:"ปรับเสียงพากย์"},{en:"removing a buzz",th:"ลบเสียงซ่า"},{en:"syncing the captions",th:"ซิงก์ซับไตเติล"},{en:"mixing the sound",th:"มิกซ์เสียง"}] },
  Gigi:    { roleKey:'roleG', skills:{"en":["Testing","Accessibility","Fact checks"],"th":["ทดสอบ","ใช้งานง่ายทุกคน","ตรวจข้อเท็จจริง"]}, about:{en:"Watches everything twice before it goes out",th:"ตรวจทุกอย่างสองรอบก่อนปล่อย"}, cv:'--gigi', art:'gigi', size:36, tall:.72, tasks:[{en:"testing on a phone",th:"ทดสอบบนมือถือ"},{en:"checking captions",th:"ตรวจซับไตเติล"},{en:"hunting a bug",th:"ล่าบั๊ก"},{en:"trying to break it",th:"ลองทำให้พัง"},{en:"not approving yet",th:"ยังไม่ให้ผ่าน"}] },
  Castor:  { roleKey:'roleC', skills:{"en":["Page design","Flyers","Mobile"],"th":["ออกแบบหน้าเว็บ","ใบปลิว","มือถือ"]}, about:{en:"Builds the pages and the flyers",th:"ทำหน้าเว็บและใบปลิว"}, cv:'--castor', art:'castor', size:33, tall:.70, tasks:[{en:"building a page",th:"สร้างหน้าเว็บ"},{en:"drawing the flyer",th:"ทำใบปลิว"},{en:"fixing the layout",th:"แก้เลย์เอาต์"},{en:"adding dark mode",th:"ทำโหมดมืด"},{en:"polishing buttons",th:"แต่งปุ่ม"}] },
  Orignal: { roleKey:'roleO', skills:{"en":["Data","Schedules","Numbers"],"th":["ข้อมูล","ตารางเวลา","ตัวเลข"]}, about:{en:"Keeps YouTube dates and the schedule in step",th:"ดูแลวันที่บน YouTube ให้ตรงกับตาราง"}, cv:'--orignal', art:'moose', size:37, tall:.81, tasks:[{en:"reading YouTube data",th:"อ่านข้อมูล YouTube"},{en:"syncing the schedule",th:"ซิงก์ตารางลงคลิป"},{en:"counting episodes",th:"นับจำนวนตอน"},{en:"checking the dates",th:"ตรวจวันที่"},{en:"tidying the data",th:"จัดระเบียบข้อมูล"}] },
  Grizou:  { roleKey:'roleZ', skills:{"en":["Publishing","Automation","Security"],"th":["ปล่อยเว็บ","ระบบอัตโนมัติ","ความปลอดภัย"]}, about:{en:"Publishes the site and keeps it safe",th:"ปล่อยเว็บและดูแลความปลอดภัย"}, cv:'--grizou', art:'grizzly', size:36, tall:.72, tasks:[{en:"deploying the site",th:"ดีพลอยเว็บ"},{en:"guarding the keys",th:"เฝ้ากุญแจระบบ"},{en:"watching the servers",th:"เฝ้าเซิร์ฟเวอร์"},{en:"running backups",th:"สำรองข้อมูล"},{en:"clearing the queue",th:"เคลียร์คิวงาน"}] }
};
/* Four fit in the room: Pumba and Gigi always, and a different pair of the others every hour. */
const FRIENDS=['Boréal','Castor','Orignal','Grizou'], hr=new Date().getHours();
const PLACE={ Pumba:{cx:38,foot:91}, Gigi:{cx:60,foot:91}, [FRIENDS[hr%4]]:{cx:16,foot:85,flip:true}, [FRIENDS[(hr+1)%4]]:{cx:81,foot:85} };
const HERE=Object.keys(PLACE), here=n=>!!PLACE[n];

/* PRIVACY: the titles themselves are never shown. Some are about the owner's private pages (sign-in, who may look), so each one only picks
   a general line below. No match = not shown. Don't put names of tools, services or private pages in these lines. */
const CHANGES={
  flyer:['Castor',/flyer/i,"Improved the flyers","ปรับปรุงใบปลิว"],
  office:['Castor',/pumba's office/i,"Gave the office a new look","ปรับโฉมออฟฟิศ"],
  insta:['Boréal',/instagram|reel|stor(y|ies)/i,"Prepared new Instagram posts","เตรียมโพสต์ Instagram ใหม่"],
  dates:['Orignal',/youtube|episode|date|week|calendar|schedule/i,"Updated the episode schedule","อัปเดตตารางตอน"],
};
let changes=null;
/* REST: when nobody is working on the project, the team takes a break. how high each resting picture reaches (share of the square), and
   what the labels say. The page asks only one yes/no question (status, see loadStatus), never what the work is. */
const REST_TALL={corgi:{sleep:0.42,sit:0.62},bear:{sleep:0.37,sit:0.68},gigi:{sleep:0.41,sit:0.6},castor:{sleep:0.33,sit:0.59},moose:{sleep:0.43,sit:0.68},grizzly:{sleep:0.4,sit:0.68}};
const REST={
  sleep:[{en:"napping",th:"งีบหลับ"},{en:"dreaming of poutine",th:"ฝันถึงปูทีน"},{en:"zzz…",th:"คร่อก…"}],
  sit:[{en:"on a break",th:"พักเบรก"},{en:"doing nothing",th:"นั่งเฉย ๆ"},{en:"enjoying the quiet",th:"นั่งชิล ๆ"}],
  drink:[{en:"coffee break",th:"พักจิบกาแฟ"},{en:"having a hot drink",th:"จิบเครื่องดื่มอุ่น ๆ"}],
};
let resting=false, restTurn=0;
/* ── i18n ────────────────────────────────────────────────────────────────── */
const T = {
  en:{ sub:"The team that builds Montreal French with Pumba", watch:"Watch Montreal French with Pumba on YouTube", lbl_status:"Status", lbl_session:"Session", lbl_tasks:"Tasks logged", lbl_np:"Now playing",
    working:"Working", paused:"Paused", onshift:"6 of 6 on shift", napping:"napping", sessionSub:"since the office opened", elapsed:"elapsed",
    tasksSub:"latest changes", silent:"— silent —", stageTitle:"The Office", crew:"The team", worklog:"Latest changes", onShiftMeta:"6 on the team",
    src_scripted:"scripted", src_live:"live", src_fresh:"fresh · scripted", pause:"Pause", resume:"Resume", music:"Music", on:"on", off:"off",
    livelog:"Live log", lay_console:"Console", lay_theater:"Stage", lay_den:"Den", tm_assign:"Assign a task", tm_custom:"Custom task…",
    tm_treat:"Give a treat 🦴", tm_promptCustom:"What should they work on?", boot:"booting up…",
    footnote:"your art, untouched · click a dog to assign work · pumba & co.",
    roleP:"Technical Lead", roleB:"Video & Audio", roleG:"QA Engineer", roleC:"Frontend Dev", roleO:"Data Engineer", roleZ:"DevOps Engineer", metaWorking:"working", metaPaused:"paused", metaRest:"on a break",
    logOpened:"Office opened. Bonjour, everyone!", logPaused:"Scene paused — everyone takes a nap.", logResumed:"Back to work.",
    logAskAI:"Asking the AI for fresh tasks…", logAIok:"Live tasks loaded ✦", logAIfail:"Live AI unavailable here — shuffled in fresh scripted tasks.", logTreat:"got a treat",
    logLiveOff:"Live log off — back to the house tasks.", lang_en:"EN", lang_th:"TH", t_auto:"Auto", t_day:"Day", t_night:"Night" },
  th:{ sub:"ทีมที่สร้าง Montreal French with Pumba", watch:"ดู Montreal French with Pumba บน YouTube", lbl_status:"สถานะ", lbl_session:"เซสชัน", lbl_tasks:"งานที่บันทึก", lbl_np:"กำลังเล่น",
    working:"กำลังทำงาน", paused:"หยุดชั่วคราว", onshift:"เข้าเวร 6 จาก 6", napping:"กำลังงีบ", sessionSub:"ตั้งแต่เปิดออฟฟิศ", elapsed:"ผ่านไป",
    tasksSub:"งานล่าสุด", silent:"— เงียบ —", stageTitle:"ออฟฟิศ", crew:"ทีมงาน", worklog:"การเปลี่ยนแปลงล่าสุด", onShiftMeta:"ทีม 6 ตัว",
    src_scripted:"สคริปต์", src_live:"สด", src_fresh:"ใหม่ · สคริปต์", pause:"หยุด", resume:"ทำต่อ", music:"เพลง", on:"เปิด", off:"ปิด",
    livelog:"บันทึกสด", lay_console:"คอนโซล", lay_theater:"เวที", lay_den:"มุมทำงาน", tm_assign:"มอบหมายงาน", tm_custom:"กำหนดเอง…",
    tm_treat:"ให้ขนม 🦴", tm_promptCustom:"ให้ทำงานอะไรดี?", boot:"กำลังบูต…",
    footnote:"ภาพของคุณ ไม่ถูกแตะต้อง · คลิกที่หมาเพื่อมอบงาน · pumba & co.",
    roleP:"หัวหน้าทีมเทคนิค", roleB:"วิดีโอและเสียง", roleG:"วิศวกร QA", roleC:"นักพัฒนาหน้าเว็บ", roleO:"วิศวกรข้อมูล", roleZ:"วิศวกร DevOps", metaWorking:"กำลังทำงาน", metaPaused:"หยุด", metaRest:"พักเบรก",
    logOpened:"เปิดออฟฟิศแล้ว บงชูร์ทุกคน", logPaused:"หยุดฉาก — ทุกคนงีบสักครู่", logResumed:"กลับมาทำงาน",
    logAskAI:"กำลังขอ AI หางานใหม่…", logAIok:"โหลดงานสดแล้ว ✦", logAIfail:"AI สดใช้ไม่ได้ที่นี่ — สุ่มงานสคริปต์ใหม่แทน", logTreat:"ได้ขนม",
    logLiveOff:"ปิดบันทึกสด — กลับไปงานประจำ", lang_en:"EN", lang_th:"TH", t_auto:"อัตโนมัติ", t_day:"กลางวัน", t_night:"กลางคืน" }
};
const LS = { lang:'pco.lang', time:'pco.time', layout:'pco.layout' };
// Shared `lang` key (set by the landing page / other apps) wins so the language carries over.
let lang = (['th','en'].includes(localStorage.getItem('lang')) && localStorage.getItem('lang')) || localStorage.getItem(LS.lang) || 'th';
function tr(k){ return (T[lang] && T[lang][k]!==undefined) ? T[lang][k] : (T.en[k]||k); }
function taskText(t){ return typeof t==='string' ? t : (t[lang]||t.en); }

/* ── refs ────────────────────────────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const stage=$('stage'), feed=$('feed'), crewEl=$('crew'), meta=$('meta'), logsrc=$('logsrc');
let curSrcKey='src_scripted';
function renderSrc(){ if(!logsrc) return; if(curSrcKey==='src_live'){ logsrc.innerHTML='<i></i>'+tr('src_live'); logsrc.classList.add('live'); } else { logsrc.textContent=tr(curSrcKey); logsrc.classList.remove('live'); } }
let running=true, taskCount=0;
const startTime = Date.now();
const state = { task:{}, timers:[] };
const AMB_SEL = '.lamp,.mote';

/* ── build ambient layers ────────────────────────────────────────────────── */
/* The room follows the season (visitor's date) and day/night. Same room in every picture, so nothing jumps. */
function roomName(){
  const d=new Date(), md=(d.getMonth()+1)*100+d.getDate();
  if(document.body.getAttribute('data-time')==='night') return (md>=415&&md<1015)?'night-summer':'night-winter';
  if(md>=1201||md<=106) return 'christmas';
  if(md<415) return 'winter';
  return md<921?'summer':'autumn';
}
const bg=stage.querySelector('.stage-bg');
function applyRoom(){ const src=ROOM+roomName()+'.webp'; if(bg.getAttribute('src')!==src) bg.setAttribute('src',src); }
[{x:97.5,y:33,w:22},{x:12,y:53,w:9}].forEach((l,i)=>{ const el=document.createElement('div'); el.className='lamp run';
  el.style.left=l.x+'%'; el.style.top=l.y+'%'; el.style.width=l.w+'%'; el.style.aspectRatio='1/1'; el.style.animationDelay=(i*-2.2)+'s'; stage.appendChild(el); });

/* ── build dogs (clickable) ──────────────────────────────────────────────── */
for (const name of HERE) {
  const d=DOGS[name], p=PLACE[name], head=p.foot-d.tall*d.size*16/9;
  const wrap=document.createElement('div'); wrap.className='dog breathe'; wrap.id='dog-'+name; wrap.style.setProperty('--c','var('+d.cv+')');
  wrap.style.left=(p.cx-d.size/2)+'%'; wrap.style.bottom=(100-p.foot)+'%'; wrap.style.width=d.size+'%'; wrap.style.zIndex=p.foot>88?2:1;
  wrap.style.animationDelay=(-1.3*HERE.indexOf(name))+'s';
  wrap.innerHTML=`<div class="shade"></div><div class="dog-fx" id="fx-${name}"><img id="pose-${name}" src="${art(d.art,'idle')}" alt="${name}"${p.flip?' class="flip"':''}></div>`;
  stage.appendChild(wrap);
  const chip=document.createElement('div'); chip.className='chip'; chip.id='chip-'+name; chip.style.setProperty('--c','var('+d.cv+')');
  chip.style.left=p.cx+'%'; chip.style.top=(head-1.5)+'%';
  chip.innerHTML='<span class="blink"></span><span id="chiptxt-'+name+'"></span>'; stage.appendChild(chip);
  const plate=document.createElement('div'); plate.className='deskplate'; plate.id='plate-'+name; plate.style.left=p.cx+'%';
  plate.innerHTML=`<div class="dp-name">${name}</div><div class="dp-role" id="prole-${name}">${tr(d.roleKey)}</div>`;
  stage.appendChild(plate);
}
/* Poses change calmly, and only to a picture that has already loaded. */
const still=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pose={};
function setPose(name,p){ const im=$('pose-'+name), src=art(DOGS[name].art,p); pose[name]=p;
  const pre=new Image(); pre.onload=()=>{ if(pose[name]===p){ im.src=src; placeChip(name,p); } }; pre.src=src; }
/* The label sits just above the head, also when the friend lies down or sits. */
function placeChip(name,p){ const d=DOGS[name]; $('chip-'+name).style.top=(PLACE[name].foot-(REST_TALL[d.art][p]||d.tall)*d.size*16/9-1.5)+'%'; }
function moveOn(){ if(running && !resting && !still && !document.hidden) HERE.forEach(n=>{ if(Math.random()<.35){
  const c=['phone','think','explain','drink','happy','idle'].filter(p=>p!==pose[n]); setPose(n,c[Math.floor(Math.random()*c.length)]); } }); }
setInterval(moveOn,7000);
/* A blink only where a matching closed-eyes picture exists: the idle pose. */
setInterval(()=>{ if(!running||resting||still||document.hidden) return; HERE.forEach(n=>{ if((pose[n]||'idle')==='idle'&&Math.random()<.6){
  setPose(n,'blink'); setTimeout(()=>{ if(pose[n]==='blink') setPose(n,'idle'); },150); } }); },2600);

/* ── dust motes ──────────────────────────────────────────────────────────── */
for (let i=0;i<16;i++){ const m=document.createElement('div'); m.className='mote run';
  const size=1.4+Math.random()*2.2; m.style.width=size+'px'; m.style.height=size+'px';
  m.style.left=(4+Math.random()*92)+'%'; m.style.top=(30+Math.random()*65)+'%';
  m.style.animationDuration=(7+Math.random()*9)+'s'; m.style.animationDelay=(-Math.random()*12)+'s';
  if (Math.random()<0.4) m.style.background='rgba(143,227,136,.6)'; stage.appendChild(m); }

/* ── crew rows ───────────────────────────────────────────────────────────── */
for (const [name,d] of Object.entries(DOGS)) {
  const card=document.createElement('article'); card.className='card mate'; card.style.setProperty('--c','var('+d.cv+')');
  card.innerHTML=`<div class="mate-pic"><img src="${art(d.art,'idle')}" style="transform-origin:50% ${Math.round((1-d.tall+.16-.263)/.474*100)}%" alt=""></div>
    <div class="mate-info"><h3>${name}</h3><div class="mate-role" id="crole-${name}"></div><p id="about-${name}"></p><ul class="mate-skills" id="skills-${name}"></ul>
    <div class="mate-task"><i></i><span id="task-${name}"></span></div></div>`;
  crewEl.appendChild(card);
}

/* ── work-log ────────────────────────────────────────────────────────────── */
function now(){ return new Date().toTimeString().slice(0,5); }
function esc(s){ return String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); } // BUG-22: escape dynamic text injected via innerHTML
function logEv(cv,text){
  const c = cv ? 'var('+cv+')' : '';
  const el=document.createElement('div'); el.className='ev';
  el.innerHTML=`<div class="ev-time">${now()}</div><div class="ev-mark" style="${c?`background:${c}`:''}"></div><div class="ev-body" style="${c?`color:${c}`:''}">${text}</div>`;
  feed.prepend(el);
  while(feed.children.length>10) feed.lastChild.remove();
}
function bumpTasks(){ taskCount++; const v=$('tasksVal'); if(v) v.textContent=taskCount; }

/* ── task rendering + cycle ──────────────────────────────────────────────── */
function renderDog(name){
  const t=state.task[name]; if(!t) return;
  $('task-'+name).textContent=taskText(t);
  if(here(name)) $('chiptxt-'+name).textContent=taskText(t);
}
function setTask(name,taskObj,silent){
  state.task[name]=taskObj; renderDog(name);
  if(!silent && !resting && !window.__CL){ logEv(DOGS[name].cv, `<b>${name}</b> — ${esc(taskText(taskObj))}`); bumpTasks(); }
}
function cycle(name){
  if(!running||resting) return;
  const d=DOGS[name]; const task=d.tasks[Math.floor(Math.random()*d.tasks.length)];
  if(task!==state.task[name]) setTask(name,task);
  const t=setTimeout(()=>cycle(name), 9000+Math.random()*9000); state.timers.push(t);
}
function tween(name,cls,dur){ const d=$('fx-'+name); d.classList.add(cls); const t=setTimeout(()=>d.classList.remove(cls),dur); state.timers.push(t); }
function flourish(){
  if(!running||resting) return;
  const names=HERE; const n=names[Math.floor(Math.random()*names.length)]; const fx=$('fx-'+n);
  if(!fx.classList.contains('type')){ if(Math.random()<0.5) tween(n,'tilt',2400); else tween(n,'perk',1100); }
  const t=setTimeout(flourish, 3500+Math.random()*4000); state.timers.push(t);
}


/* ── clock · date · weather · session ────────────────────────────────────── */
const WDAY=['SUN','MON','TUE','WED','THU','FRI','SAT'];
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
let wx='';
function dateStr(){ const d=new Date(); return 'BKK · '+WDAY[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]+wx; }
async function loadWeather(){
  try{ const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=13.7563&longitude=100.5018&current=temperature_2m');
    const j=await r.json(); const t=j&&j.current&&j.current.temperature_2m;
    if(typeof t==='number'){ wx=' · '+Math.round(t)+'°C'; $('date').textContent=dateStr(); } }catch(e){}
}
loadWeather(); setInterval(loadWeather,600000);
function pad2(n){ return (n<10?'0':'')+n; }
function tick(){
  $('clock').textContent=now(); $('date').textContent=dateStr();
  if(timeMode==='auto'){ const _w=resolveTime(); if(document.body.getAttribute('data-time')!==_w) { document.body.setAttribute('data-time',_w); applyRoom(); } } // BUG-21: Auto follows the clock
  const s=Math.floor((Date.now()-startTime)/1000);
  const hh=Math.floor(s/3600), mm=Math.floor((s%3600)/60), ss=s%60;
  const txt=hh>0 ? hh+':'+pad2(mm)+':'+pad2(ss) : pad2(mm)+':'+pad2(ss);
  const sv=$('sessionVal'); if(sv) sv.innerHTML=txt+'<span class="u">'+tr('elapsed')+'</span>';
}
setInterval(tick,1000);

/* ── run / pause ─────────────────────────────────────────────────────────── */
function setStatus(){ const w=running; const sv=$('statusVal'); if(sv) sv.textContent=w?tr('working'):tr('paused');
  const ss=$('statusSub'); if(ss) ss.textContent=w?tr('onshift'):tr('napping'); meta.textContent=!w?tr('metaPaused'):resting?tr('metaRest'):tr('metaWorking'); }
function start(){
  running=true; setStatus();
  document.querySelectorAll(AMB_SEL).forEach(e=>e.classList.add('run'));
  if(resting){ HERE.forEach(n=>{ $('dog-'+n).classList.add('breathe'); $('chip-'+n).style.opacity='1'; }); if(!pose.Pumba||!REST[pose.Pumba]) rest(); return; }
  const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; // BUG-26: reduced-motion = truly at rest
  Object.keys(DOGS).forEach((n,i)=>{
    if(!state.task[n]) setTask(n,DOGS[n].tasks[0],true); // nobody starts with an empty label
    if(rm){ state.task[n]=DOGS[n].tasks[0]; renderDog(n); } // static task: no cycling, no work-log churn
    else { const t=setTimeout(()=>cycle(n),4000+i*1500); state.timers.push(t); }
    if(here(n)){ $('dog-'+n).classList.add('breathe'); $('chip-'+n).style.opacity='1'; }
  });
  if(!rm){ const f=setTimeout(flourish,3000); state.timers.push(f); }
}
function stop(){
  running=false; setStatus();
  state.timers.forEach(t=>clearTimeout(t)); state.timers=[];
  document.querySelectorAll(AMB_SEL).forEach(e=>e.classList.remove('run'));
  HERE.forEach(n=>{ $('dog-'+n).classList.remove('breathe'); $('fx-'+n).classList.remove('type','tilt','perk'); $('chip-'+n).style.opacity='.4'; });
}
/* ── break time ──────────────────────────────────────────────────────────── */
const pick=l=>l[Math.floor(Math.random()*l.length)];
/* Lying friends are wide, so every second place sleeps and the ones between sit or have a drink; then they swap. */
function rest(){
  restTurn++; const said=[], say=p=>{ const t=pick(REST[p].filter(x=>!said.includes(x)).length?REST[p].filter(x=>!said.includes(x)):REST[p]); said.push(t); return t; }; // no two alike in the room
  HERE.slice().sort((a,b)=>PLACE[a].cx-PLACE[b].cx).forEach((n,i)=>{ const p=(i+restTurn)%2?'sleep':pick(['sit','sit','drink']);
    setPose(n,p); setTask(n,say(p),true); });
  Object.keys(DOGS).filter(n=>!here(n)).forEach(n=>setTask(n,pick(REST.sleep),true));
}
setInterval(()=>{ if(resting&&running&&!still&&!document.hidden) rest(); },45000);
function setResting(v){
  if(v===resting) return; resting=v; document.body.classList.toggle('resting',v);
  state.timers.forEach(clearTimeout); state.timers=[]; HERE.forEach(n=>$('fx-'+n).classList.remove('type','tilt','perk'));
  if(v) rest(); else Object.keys(DOGS).forEach(n=>{ if(here(n)) setPose(n,'idle'); setTask(n,pick(DOGS[n].tasks),true); });
  if(running) start(); else setStatus();
}
/* One yes/no from this site: {"working":true|false}. No answer (local preview, offline) = the team works as usual.
   /studio/?rest shows the break at any time. */
async function loadStatus(){
  if(new URLSearchParams(location.search).has('rest')) return setResting(true);
  if(document.hidden) return;
  try{ const r=await fetch('status'); if(!r.ok) return; const s=await r.json(); if(typeof s.working==='boolean') setResting(!s.working); }catch(e){}
}
setInterval(loadStatus,120000);
document.addEventListener('visibilitychange',loadStatus);

$('toggleBtn').addEventListener('click',()=>{
  if(running){ stop(); $('toggleBtn').innerHTML=`<span class="ic">▶</span> <span class="lbl">${tr('resume')}</span>`; }
  else { start(); $('toggleBtn').innerHTML=`<span class="ic">⏸</span> <span class="lbl">${tr('pause')}</span>`; }
});
document.addEventListener('visibilitychange',()=>{
  const amb=document.querySelectorAll(AMB_SEL);
  if(document.hidden){ amb.forEach(e=>e.classList.remove('run')); HERE.forEach(n=>{ $('dog-'+n).classList.remove('breathe'); $('fx-'+n).classList.remove('type','tilt','perk'); }); }
  else if(running){ amb.forEach(e=>e.classList.add('run')); HERE.forEach(n=>$('dog-'+n).classList.add('breathe')); }
});

/* ── EQ bars ─────────────────────────────────────────────────────────────── */
const EQ_N=16; const eqEl=$('eq'); const eqBars=[];
for(let i=0;i<EQ_N;i++){ const b=document.createElement('div'); b.className='eq-bar'; eqEl.appendChild(b); eqBars.push(b); }
const eqData=new Uint8Array(64);
function eqLoop(){
  const an=Music.getAnalyser&&Music.getAnalyser(); const playing=Music.isPlaying();
  $('npCell').classList.toggle('idle',!playing);
  if(playing&&an){ an.getByteFrequencyData(eqData); for(let i=0;i<EQ_N;i++){ const v=eqData[i*2]/255; eqBars[i].style.height=Math.max(8,v*100)+'%'; } }
  else { const tm=performance.now()/600; for(let i=0;i<EQ_N;i++){ eqBars[i].style.height=(10+(Math.sin(tm+i*0.5)+1)*7)+'%'; } }
  requestAnimationFrame(eqLoop);
}

/* ── procedural café-music engine (pure Web Audio) ───────────────────────── */
const Music = (function(){
  let actx=null,master=null,warmF=null,chordBus=null,drySum=null,reverbGain=null,conv=null,crackleGain=null,rainGain=null,analyser=null;
  let playing=false,lookahead=null,nextNote=0,step=0; const mtof=m=>440*Math.pow(2,(m-69)/12); let noiseBuf=null;
  function noise(){ if(noiseBuf) return noiseBuf; const n=actx.sampleRate*2; noiseBuf=actx.createBuffer(1,n,actx.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; return noiseBuf; }
  function makeReverb(sec,decay){ const len=Math.floor(actx.sampleRate*sec); const buf=actx.createBuffer(2,len,actx.sampleRate); for(let c=0;c<2;c++){ const d=buf.getChannelData(c); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay); } const cv=actx.createConvolver(); cv.buffer=buf; return cv; }
  const STYLES={
    'Rainy day':{ bpm:64,swing:0,inst:'pad',reverb:0.45,warm:2800,crackle:0,rain:0.05, chords:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]], bass:[36,33,29,31], comp:[{s:0,d:16,v:0.6}], bassHits:[{s:0,o:0}], drums:{} },
    'Café Jazz':{ bpm:70,swing:0.20,inst:'rhodes',reverb:0.32,warm:3400,crackle:0, chords:[[62,65,69,72,76],[55,59,65,69,64],[60,64,67,71,74],[57,61,64,67,70]], bass:[38,43,36,45], comp:[{s:0,d:7,v:0.9},{s:6,d:4,v:0.5},{s:10,d:5,v:0.6}], bassHits:[{s:0,o:0},{s:10,o:7}], drums:{kick:[0,8],brush:[4,12],ride:'swing8'} },
    'Lo-fi':{ bpm:74,swing:0.12,inst:'pad',reverb:0.18,warm:3000,crackle:0.012, chords:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]], bass:[36,33,29,31], comp:[{s:0,d:16,v:0.9}], bassHits:[{s:0,o:0},{s:8,o:0}], drums:{kick:[0,10],snare:[4,12],hat:'8'} },
    'Bossa':{ bpm:96,swing:0.0,inst:'pluck',reverb:0.22,warm:4200,crackle:0, chords:[[60,64,67,71,74],[57,60,64,67,71],[58,62,65,69],[55,59,62,65,69]], bass:[36,45,34,43], comp:[{s:0,d:6,v:0.7},{s:3,d:3,v:0.45},{s:6,d:4,v:0.6},{s:11,d:4,v:0.5}], bassHits:[{s:0,o:0},{s:6,o:7}], drums:{rim:[0,3,6,10,12],shaker:'16'} },
    'Late Night':{ bpm:60,swing:0.0,inst:'pad',reverb:0.5,warm:2500,crackle:0.006, chords:[[60,64,67,71,74],[57,60,64,67,71],[53,57,60,64,67],[55,58,62,65,69]], bass:[36,33,29,31], comp:[{s:0,d:16,v:0.7}], bassHits:[{s:0,o:0}], drums:{} }
  };
  const ORDER=['Café Jazz','Lo-fi','Bossa','Late Night','Rainy day']; let cur=STYLES['Café Jazz'];
  function rhodes(midi,t,dur,vel){ const f=mtof(midi); const car=actx.createOscillator(); car.type='sine'; car.frequency.value=f; const mod=actx.createOscillator(); mod.type='sine'; mod.frequency.value=f; const mg=actx.createGain(); mg.gain.setValueAtTime(f*2.2*vel,t); mg.gain.exponentialRampToValueAtTime(f*0.15,t+0.45); mod.connect(mg).connect(car.frequency); const g=actx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.16*vel,t+0.008); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); car.connect(g).connect(chordBus); car.start(t); mod.start(t); car.stop(t+dur+0.1); mod.stop(t+dur+0.1); }
  function pad(midi,t,dur){ const o=actx.createOscillator(),o2=actx.createOscillator(); o.type='triangle'; o2.type='sine'; o.frequency.value=mtof(midi); o2.frequency.value=mtof(midi)*1.005; const f=actx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=1100; const g=actx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.045,t+0.5); g.gain.linearRampToValueAtTime(0.038,t+dur*0.6); g.gain.linearRampToValueAtTime(0,t+dur); o.connect(f); o2.connect(f); f.connect(g).connect(chordBus); o.start(t); o2.start(t); o.stop(t+dur); o2.stop(t+dur); }
  function pluck(midi,t,vel){ const o=actx.createOscillator(),o2=actx.createOscillator(); o.type='triangle'; o2.type='sine'; o.frequency.value=mtof(midi); o2.frequency.value=mtof(midi)*2; const f=actx.createBiquadFilter(); f.type='lowpass'; f.frequency.setValueAtTime(3200,t); f.frequency.exponentialRampToValueAtTime(800,t+0.3); const g=actx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.12*vel,t+0.005); g.gain.exponentialRampToValueAtTime(0.0001,t+0.6); o.connect(f); o2.connect(f); f.connect(g).connect(chordBus); o.start(t); o2.start(t); o.stop(t+0.65); o2.stop(t+0.65); }
  function playChord(ch,t,dur,vel){ if(cur.inst==='rhodes') ch.forEach((n,i)=>rhodes(n,t+i*0.012,dur,vel*(i?0.85:1))); else if(cur.inst==='pluck') ch.forEach((n,i)=>pluck(n,t+i*0.02,vel*(i?0.8:1))); else ch.forEach(n=>pad(n,t,dur)); }
  function bassNote(midi,t,dur){ const o=actx.createOscillator(); o.type='triangle'; o.frequency.value=mtof(midi); const f=actx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; const g=actx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.13,t+0.03); g.gain.exponentialRampToValueAtTime(0.001,t+dur); o.connect(f).connect(g).connect(drySum); o.start(t); o.stop(t+dur); }
  function kick(t){ const o=actx.createOscillator(),g=actx.createGain(); o.frequency.setValueAtTime(95,t); o.frequency.exponentialRampToValueAtTime(42,t+0.13); g.gain.setValueAtTime(0.13,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.2); o.connect(g).connect(drySum); o.start(t); o.stop(t+0.22); }
  function brush(t){ const s=actx.createBufferSource(); s.buffer=noise(); const bp=actx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=2600; bp.Q.value=0.6; const g=actx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.045,t+0.02); g.gain.exponentialRampToValueAtTime(0.0008,t+0.18); s.connect(bp).connect(g); g.connect(drySum); g.connect(conv); s.start(t); s.stop(t+0.2); }
  function snare(t){ const s=actx.createBufferSource(); s.buffer=noise(); const bp=actx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1800; const g=actx.createGain(); g.gain.setValueAtTime(0.09,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.14); s.connect(bp).connect(g).connect(drySum); s.start(t); s.stop(t+0.16); }
  function hat(t){ const s=actx.createBufferSource(); s.buffer=noise(); const hp=actx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=7000; const g=actx.createGain(); g.gain.setValueAtTime(0.04,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.05); s.connect(hp).connect(g).connect(drySum); s.start(t); s.stop(t+0.06); }
  function ride(t,vel){ const s=actx.createBufferSource(); s.buffer=noise(); const hp=actx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=6500; const g=actx.createGain(); g.gain.setValueAtTime(0.03*vel,t); g.gain.exponentialRampToValueAtTime(0.0006,t+0.08); s.connect(hp).connect(g).connect(drySum); s.start(t); s.stop(t+0.09); }
  function rim(t){ const o=actx.createOscillator(); o.type='square'; o.frequency.value=410; const g=actx.createGain(); g.gain.setValueAtTime(0.05,t); g.gain.exponentialRampToValueAtTime(0.0005,t+0.04); o.connect(g).connect(drySum); o.start(t); o.stop(t+0.05); }
  function shaker(t,vel){ const s=actx.createBufferSource(); s.buffer=noise(); const hp=actx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=8200; const g=actx.createGain(); g.gain.setValueAtTime(0.02*vel,t); g.gain.exponentialRampToValueAtTime(0.0004,t+0.05); s.connect(hp).connect(g).connect(drySum); s.start(t); s.stop(t+0.06); }
  function schedule(s,t){ const bar=Math.floor(s/16)%4, st=s%16, sd=60/cur.bpm/4;
    cur.comp.forEach(c=>{ if(c.s===st) playChord(cur.chords[bar],t,sd*c.d,c.v); });
    cur.bassHits.forEach(b=>{ if(b.s===st) bassNote(cur.bass[bar]+(b.o||0),t,sd*4); });
    const D=cur.drums;
    if(D.kick&&D.kick.includes(st)) kick(t); if(D.brush&&D.brush.includes(st)) brush(t); if(D.snare&&D.snare.includes(st)) snare(t); if(D.rim&&D.rim.includes(st)) rim(t);
    if(D.hat==='8'&&st%2===0){ const sw=(st%4===2)?sd*cur.swing:0; hat(t+sw); }
    if(D.ride==='swing8'&&st%2===0){ const sw=(st%4===2)?sd*cur.swing:0; ride(t+sw, st%4===0?0.9:0.6); }
    if(D.shaker==='16'){ shaker(t, st%2===0?0.9:0.5); }
  }
  function loop(){ while(nextNote<actx.currentTime+0.25){ schedule(step,nextNote); nextNote+=60/cur.bpm/4; step=(step+1)%(16*4); } }
  function applyStyle(){ if(!actx) return; reverbGain.gain.setTargetAtTime(cur.reverb,actx.currentTime,0.3); warmF.frequency.setTargetAtTime(cur.warm,actx.currentTime,0.3); crackleGain.gain.setTargetAtTime(cur.crackle,actx.currentTime,0.3); if(rainGain) rainGain.gain.setTargetAtTime(cur.rain||0,actx.currentTime,0.4); }
  function init(){
    actx=new (window.AudioContext||window.webkitAudioContext)(); master=actx.createGain(); master.gain.value=0.0;
    warmF=actx.createBiquadFilter(); warmF.type='lowpass'; warmF.frequency.value=cur.warm; master.connect(warmF).connect(actx.destination);
    analyser=actx.createAnalyser(); analyser.fftSize=64; analyser.smoothingTimeConstant=0.78; master.connect(analyser);
    drySum=actx.createGain(); drySum.connect(master);
    conv=makeReverb(2.6,2.2); reverbGain=actx.createGain(); reverbGain.gain.value=cur.reverb; conv.connect(reverbGain).connect(master);
    chordBus=actx.createGain(); chordBus.gain.value=0.9; chordBus.connect(drySum); chordBus.connect(conv);
    const lfo=actx.createOscillator(); lfo.type='sine'; lfo.frequency.value=4.5; const lg=actx.createGain(); lg.gain.value=0.05; lfo.connect(lg).connect(chordBus.gain); lfo.start();
    const src=actx.createBufferSource(); src.buffer=noise(); src.loop=true; const hp=actx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=2000; crackleGain=actx.createGain(); crackleGain.gain.value=cur.crackle; src.connect(hp).connect(crackleGain).connect(master); src.start();
    const rsrc=actx.createBufferSource(); rsrc.buffer=noise(); rsrc.loop=true; const rlp=actx.createBiquadFilter(); rlp.type='lowpass'; rlp.frequency.value=2200; rainGain=actx.createGain(); rainGain.gain.value=cur.rain||0; rsrc.connect(rlp).connect(rainGain).connect(master); rsrc.start();
  }
  return {
    styles(){ return ORDER; }, current(){ return ORDER.find(n=>STYLES[n]===cur); },
    setStyle(name){ if(STYLES[name]){ cur=STYLES[name]; applyStyle(); } },
    isPlaying(){ return playing; }, getAnalyser(){ return analyser; },
    toggle(){ if(!actx) init();
      if(!playing){ actx.resume(); playing=true; nextNote=actx.currentTime+0.15; step=0; lookahead=setInterval(loop,40); master.gain.cancelScheduledValues(actx.currentTime); master.gain.linearRampToValueAtTime(0.85,actx.currentTime+1.3); }
      else { playing=false; clearInterval(lookahead); master.gain.linearRampToValueAtTime(0.0,actx.currentTime+0.7); }
      return playing; }
  };
})();
function syncNowPlaying(){ const on=Music.isPlaying(); $('npVal').textContent= on ? Music.current() : tr('silent'); }
$('musicBtn').addEventListener('click',()=>{ const on=Music.toggle(); $('musicBtn').innerHTML=`<span class="ic">♪</span> <span class="lbl">${tr('music')}: ${on?tr('on'):tr('off')}</span>`; $('musicBtn').classList.toggle('on',on); syncNowPlaying(); });
$('styleBtn').addEventListener('click',()=>{ const order=Music.styles(); const i=order.indexOf(Music.current()); const next=order[(i+1)%order.length]; Music.setStyle(next); $('styleBtn').innerHTML=`<span class="ic">⤮</span> <span class="lbl">${next}</span>`; syncNowPlaying(); });

/* ── day / night toggle (Auto · Day · Night) ─────────────────────────────── */
let timeMode = localStorage.getItem(LS.time) || 'auto';
function resolveTime(){ if(timeMode==='day') return 'day'; if(timeMode==='night') return 'night'; const h=new Date().getHours(); return (h>=6&&h<18)?'day':'night'; }
function applyTime(){ document.body.setAttribute('data-time', resolveTime()); applyRoom();
  $('timeSeg').querySelectorAll('button').forEach(b=>b.classList.toggle('sel', b.dataset.t===timeMode)); localStorage.setItem(LS.time,timeMode); }
$('timeSeg').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{ timeMode=b.dataset.t; applyTime(); }));


/* ── language toggle ─────────────────────────────────────────────────────── */
function applyLang(){
  renderSrc();
  document.documentElement.lang = lang==='th' ? 'th' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(el=>{ el.textContent = tr(el.dataset.i18n); });
  $('langSeg').querySelectorAll('button').forEach(b=>b.classList.toggle('sel', b.dataset.lang===lang));
  // dynamic bits
  setStatus();
  showChanges(); Object.keys(DOGS).forEach(n=>{ renderDog(n); $('crole-'+n).textContent=tr(DOGS[n].roleKey); $('about-'+n).textContent=taskText(DOGS[n].about); $('skills-'+n).innerHTML=taskText(DOGS[n].skills).map(s=>'<li>'+s+'</li>').join(''); const pr=$('prole-'+n); if(pr) pr.textContent=tr(DOGS[n].roleKey); });
  $('toggleBtn').innerHTML = running ? `<span class="ic">⏸</span> <span class="lbl">${tr('pause')}</span>` : `<span class="ic">▶</span> <span class="lbl">${tr('resume')}</span>`;
  const mOn=Music.isPlaying(); $('musicBtn').innerHTML=`<span class="ic">♪</span> <span class="lbl">${tr('music')}: ${mOn?tr('on'):tr('off')}</span>`;
  $('npVal').textContent = Music.isPlaying() ? Music.current() : tr('silent');
  $('sessionSub') && ($('sessionSub').textContent=tr('sessionSub'));
  $('tasksSub') && ($('tasksSub').textContent=tr('tasksSub'));
  tick();
}
$('langSeg').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{ lang=b.dataset.lang; localStorage.setItem(LS.lang,lang); localStorage.setItem('lang',lang); applyLang(); }));

/* ── boot ────────────────────────────────────────────────────────────────── */
applyTime(); applyLang(); tick();
eqLoop();
logEv(null, tr('logOpened'));
(function(){ const h=new Date().getHours(); const st=(h>=18||h<6)?'Late Night':'Café Jazz'; Music.setStyle(st); $('styleBtn').innerHTML=`<span class="ic">⤮</span> <span class="lbl">${st}</span>`; })();
start(); loadStatus();


/* live work-log: the latest real changes to the Montreal French project (public GitHub history of this site).
   Work on other apps isn't shown. Each line goes to the friend whose job is closest. */
function showChanges(){
  if(!changes) return;
  feed.innerHTML='';
  changes.forEach(e=>{ const [who,,en,th]=CHANGES[e.k], dt=new Date(e.at), row=document.createElement('div'); row.className='ev';
    row.innerHTML='<div class="ev-time">'+dt.getDate()+' '+MON[dt.getMonth()].charAt(0)+MON[dt.getMonth()].slice(1).toLowerCase()+'</div><div class="ev-mark" style="background:var('+DOGS[who].cv+')"></div><div class="ev-body"><b>'+who+'</b> — '+taskText({en,th})+'</div>';
    feed.appendChild(row); });
}
async function loadChangelog(){
  const KEY='studio_cl_v6', TTL=600000;
  const ok=l=>Array.isArray(l)&&l.length&&l.every(e=>Object.hasOwn(CHANGES,e.k)&&!isNaN(new Date(e.at)));
  const show=l=>{ window.__CL=true; changes=l; showChanges(); curSrcKey='src_live'; renderSrc(); };
  try{ for(const k of ['studio_cl_v4','studio_cl_v5']) localStorage.removeItem(k); // older copies kept the full titles
    const o=JSON.parse(localStorage.getItem(KEY)||'null'); if(o&&Date.now()-o.ts<TTL&&ok(o.list)){ show(o.list); return; } }catch(e){}
  try{
    const got=await fetch('https://api.github.com/repos/pbfluffy/LesProjets/commits?per_page=100').then(r=>r.json());
    if(!Array.isArray(got)) throw new Error('no list');
    const seen=new Set(), list=[];
    for(const c of got){ const t=c.commit.message.split('\n')[0]; if(!/montreal.french|instagram|flyer|pumba's office/i.test(t)) continue;
      const k=Object.keys(CHANGES).find(k=>CHANGES[k][1].test(t)), at=c.commit.author.date, day=k+new Date(at).toDateString();
      if(k&&!seen.has(day)&&list.length<8){ seen.add(day); list.push({at,k}); } } // one line per kind and day
    if(!ok(list)) throw new Error('empty');
    try{ localStorage.setItem(KEY,JSON.stringify({ts:Date.now(),list})); }catch(e){}
    show(list);
  }catch(e){ window.__CL=false; } // not reachable: the built-in tasks keep the log alive
}
loadChangelog();

// Counts visits for the owner and shows them in the owner panel. The server side is functions/api/visitors.js.
// A name is sent only after its owner saved it on a page that says so (KEY_TOLD). Grades never leave the device.
const VIS_API='/api/visitors',VIS_HOSTS=['hadafikw.pages.dev','127.0.0.1'],KEY_VID='hadafi-visitor',KEY_TOLD='hadafi-told',KEY_VTOKEN='hadafi-owner-view',KEY_VSENT='hadafi-counted',KEY_BAN='hadafi-blocked';
const visNote=()=>T('اسمك وصفك يوصلون لصاحب الموقع عشان يعرف منو يستخدمه. درجاتك تبقى على جهازك.','Your name and grade level are shared with the site owner, so they know who uses it. Your marks stay on your device.');
const visTold=()=>ownSet(KEY_TOLD,'1');
function visSend(force){
  if(!VIS_HOSTS.includes(location.hostname)||!state.profile||ownerName())return;
  let id=ownGet(KEY_VID);if(!/^[0-9a-f]{32}$/.test(id)){id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');ownSet(KEY_VID,id);if(ownGet(KEY_VID)!==id)return}
  const p=ownGet(KEY_TOLD)?{name:state.profile.name,grade:state.profile.grade}:{},sig=JSON.stringify(p);let was=null;try{was=sessionStorage.getItem(KEY_VSENT)}catch(e){}
  if(visBusySend||!force&&was===sig&&Date.now()-visAsked<6e4)return;visBusySend=true;visAsked=Date.now(); // the page asks again when opened and at most once a minute, so a block reaches an open page too
  fetch(VIS_API,{method:'POST',body:JSON.stringify({id,...p,again:was!==null,check:!!force})}).then(async r=>{const x=await r.json();if(!r.ok||!x.ok)throw 0;try{sessionStorage.setItem(KEY_VSENT,sig)}catch(e){}if(/^[0-9a-f]{32}$/.test(x.id))ownSet(KEY_VID,x.id);visBusySend=false;visBan(x.banned===true)}).catch(()=>{visBusySend=false})}
let visAsked=0,visBusySend=false;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&typeof state!=='undefined')visSend()});
// A blocked person sees this page only. Their marks stay on their device and come back if the owner lets them in again.
function visBan(on){const was=!!ownGet(KEY_BAN);if(on!==was)ownSet(KEY_BAN,on?'1':'');visWall();if(was&&!on){render();scrollTo(0,0)}}
function visWall(){
  const on=!!ownGet(KEY_BAN)&&!isOwner(),old=document.querySelector('.ban');document.documentElement.classList.toggle('banned',on);if(old)old.remove();if(!on)return;
  const m=document.createElement('div');m.className='modal ban fpage';m.setAttribute('role','alert');m.innerHTML=pageTop()+`<div class="box"><div class="banic">🚫</div><h2>${T('أنت محظور','You are blocked')}</h2><p>${T('صاحب الموقع حظرك، وما تقدر تدخل هدفي.','The site owner has blocked you from using Hadafi.')}</p><div class="muted">${T('إذا تحس إنه بالغلط، كلّم صاحب الموقع.','If you think this is a mistake, talk to the site owner.')}</div></div>`;document.body.appendChild(m)}
// Blocking needs the publishing key too: it must be on this device and GitHub must accept it. The key goes to GitHub only, never to our server.
async function visKey(){
  const key=ownGet(KEY_TOKEN);if(!key){toast(T('حط رمز النشر أول عشان تقدر تحظر.','Add the publishing key first to block people.'));const i=document.getElementById('okey');if(i){i.scrollIntoView({block:'center'});i.focus()}return false}
  try{const r=await fetch(SITE_API.replace(/\/contents\/.*/,''),{headers:{Authorization:'Bearer '+key,Accept:'application/vnd.github+json'},cache:'no-store'});if(r.status===401||r.status===403||r.status===404){toast(T('رمز النشر غلط أو انتهت مدته.','The publishing key is wrong or expired.'));return false}if(!r.ok)throw 0;const x=await r.json();if(x.permissions&&x.permissions.push)return true;toast(T('رمز النشر ما عنده صلاحية على الموقع.','The publishing key has no access to the site.'));return false}
  catch(e){toast(T('ما قدرنا نتأكد من الرمز. تأكد من الإنترنت.','Could not check the key. Check your connection.'));return false}}
let visData=null,visErr='',visBusy=false;
async function visToken(code){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code.trim().toLowerCase().replace(/\s+/g,' ')),'PBKDF2',false,['deriveBits']);return [...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('hadafikw-visitors'),iterations:400000},k,256))].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function visLoad(){
  const t=ownGet(KEY_VTOKEN);if(!t||visBusy)return;visBusy=true;visErr='';visDraw();
  try{const r=await fetch(VIS_API,{headers:{'x-owner':t},cache:'no-store'});if(r.status===401){ownSet(KEY_VTOKEN,'');visData=null;visErr=T('الرمز غلط. حاول مرة ثانية.','Wrong code. Try again.')}else{if(!r.ok)throw 0;const x=await r.json();if(!x.ok)throw 0;visData=x}}
  catch(e){visErr=T('ما قدرنا نجيب العدد. تأكد من الإنترنت وحاول مرة ثانية.','Could not load the count. Check your connection and try again.')}
  visBusy=false;visDraw()}
function visWhen(t){const l=T('ar-KW-u-nu-latn-ca-gregory','en-GB'),z={timeZone:'Asia/Kuwait'},d=x=>new Date(x).toLocaleDateString('en-CA',z),h=new Date(t).toLocaleTimeString(l,{...z,hour:'numeric',minute:'2-digit'});return d(t)===d(Date.now())?T('اليوم','Today')+' '+h:d(t)===d(Date.now()-864e5)?T('أمس','Yesterday')+' '+h:new Date(t).toLocaleDateString(l,{...z,day:'numeric',month:'long'})}
function visCard(){return `<div class="panel" id="ovis"></div>`}
function visDraw(){
  const m=document.getElementById('ovis');if(!m)return;const x=visData,err=visErr?`<div class="ocerr" role="alert">${visErr}</div>`:'';
  m.innerHTML=`<h2>👥 ${T('كم شخص دخل','Visitors')}</h2>`+(!ownGet(KEY_VTOKEN)?`<div class="muted">${T('اكتب رمز المالك مرة وحدة عشان تشوف العدد والأسماء.','Type the owner code once to see the count and the names.')}</div><form class="orow"><input id="vcode" type="password" autocomplete="off" autocapitalize="off" dir="auto" aria-label="${T('رمز المالك','Owner code')}"><button type="submit">${T('اعرض','Show')}</button></form>${err}`
  :!x?err+(visErr?`<button class="secondary wide" data-vre>${T('حاول مرة ثانية','Try again')}</button>`:`<div class="muted">${T('لحظة...','Loading...')}</div>`)
  :`<div class="vtot"><strong>${x.total}</strong><span>${T('شخص دخل التطبيق','people have opened the app')}</span></div><div class="vsub"><div><b>${x.today}</b>${T('دخلوا اليوم','today')}</div><div><b>${x.fresh}</b>${T('جدد اليوم','new today')}</div><div><b>${x.visits}</b>${T('كل الزيارات','all visits')}</div></div>${err}<h3>${T('الأسماء','Names')}</h3>${x.list.length?x.list.map(p=>`<div class="vrow"><div><b><bdi>${esc(p.name)}</bdi></b><small>${esc(tr(p.grade))} · ${T('آخر دخول','last visit')} ${visWhen(p.last)}</small></div><button class="danger" data-vban="${esc(p.id)}">${T('حظر','Block')}</button><button class="ghost" data-vdel="${esc(p.id)}" aria-label="${T('شيل الاسم','Remove the name')} ${esc(p.name)}">✕</button></div>`).join(''):`<div class="muted">${T('ما في أسماء للحين.','No names yet.')}</div>`}${x.total-x.blocked>x.named?`<div class="muted vmore">${T(`و${x.total-x.blocked-x.named} بدون اسم`,`and ${x.total-x.blocked-x.named} without a name`)}</div>`:''}${x.named>x.list.length?`<div class="muted vmore">${T(`تطلع آخر ${x.list.length} اسم بس.`,`Only the latest ${x.list.length} names are shown.`)}</div>`:''}<h3>🚫 ${T('المحظورين','Blocked')} (${x.blocked})</h3>${x.banned.length?x.banned.map(p=>`<div class="vrow"><div><b><bdi>${esc(p.name||T('بدون اسم','No name'))}</bdi></b><small>${esc(tr(p.grade))}${p.grade?' · ':''}${T('انحظر','blocked')} ${visWhen(p.banned)}</small></div><button class="secondary" data-vfree="${esc(p.id)}">${T('ارفع الحظر','Unblock')}</button></div>`).join(''):`<div class="muted">${T('ما حظرت أحد.','You have not blocked anyone.')}</div>`}<div class="muted vmore">${T('يتحدث وحده كل 20 ثانية والصفحة مفتوحة','Updates by itself every 20 seconds while this page is open')}</div><button class="secondary wide" data-vre${visBusy?' disabled':''}>↻ ${T('حدّث العدد','Refresh')}</button>`);
  const f=m.querySelector('form');if(f)f.onsubmit=async e=>{e.preventDefault();const i=f.querySelector('input');if(!i.value.trim())return;f.querySelector('button').disabled=true;ownSet(KEY_VTOKEN,await visToken(i.value));visLoad()};
  m.querySelectorAll('[data-vre]').forEach(b=>b.onclick=visLoad);
  const set=async(id,banned)=>{try{const r=await fetch(VIS_API,{method:'PUT',headers:{'x-owner':ownGet(KEY_VTOKEN)},body:JSON.stringify({id,banned})});if(!r.ok)throw 0;toast(banned?T('انحظر 🚫','Blocked 🚫'):T('ارتفع الحظر ✅','Unblocked ✅'));visLoad()}catch(e){toast(T('ما ضبط. حاول مرة ثانية.','That did not work. Try again.'))}},who=id=>{const p=[...x.list,...x.banned].find(p=>p.id===id);return p&&p.name||''};
  m.querySelectorAll('[data-vban]').forEach(b=>b.onclick=async()=>ownGet(KEY_TOKEN)?ask(T(`تحظر ${who(b.dataset.vban)}؟ ما راح يقدر يدخل الموقع.`,`Block ${who(b.dataset.vban)}? They will not be able to use the site.`),async()=>{if(await visKey())set(b.dataset.vban,true)}):visKey());
  m.querySelectorAll('[data-vfree]').forEach(b=>b.onclick=()=>set(b.dataset.vfree,false));
  m.querySelectorAll('[data-vdel]').forEach(b=>b.onclick=()=>ask(T('تشيل هالاسم من القائمة؟ العدد ما ينقص.','Remove this name from the list? The count stays the same.'),async()=>{try{const r=await fetch(VIS_API+'?id='+b.dataset.vdel,{method:'DELETE',headers:{'x-owner':ownGet(KEY_VTOKEN)}});if(!r.ok)throw 0;visLoad()}catch(e){toast(T('ما قدرنا نشيله. حاول مرة ثانية.','Could not remove it. Try again.'))}}))}

// Checks for blocks every 20 seconds, so a blocked person is stopped even while the app is open. A check never counts as a visit.
setInterval(()=>visSend(true),2e4);

// Live numbers: while the owner has the panel open, the count and names refresh by themselves.
setInterval(()=>{if(tab==='owner'&&ownGet(KEY_VTOKEN)&&!visBusy&&document.getElementById('ovis'))visLoad()},2e4);

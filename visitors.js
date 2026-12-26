// Counts visits for the owner and shows them in the owner panel. The server side is functions/api/visitors.js.
// A name is sent only after its owner saved it on a page that says so (KEY_TOLD). Grades never leave the device.
const VIS_API='/api/visitors',VIS_HOSTS=['hadafikw.pages.dev','127.0.0.1'],KEY_VID='hadafi-visitor',KEY_TOLD='hadafi-told',KEY_VTOKEN='hadafi-owner-view',KEY_VSENT='hadafi-counted';
const visNote=()=>T('اسمك وصفك يوصلون لصاحب الموقع عشان يعرف منو يستخدمه. درجاتك تبقى على جهازك.','Your name and grade level are shared with the site owner, so they know who uses it. Your marks stay on your device.');
const visTold=()=>ownSet(KEY_TOLD,'1');
function visSend(){
  if(!VIS_HOSTS.includes(location.hostname)||!state.profile||ownerName())return;
  let id=ownGet(KEY_VID);if(!/^[0-9a-f]{32}$/.test(id)){id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');ownSet(KEY_VID,id);if(ownGet(KEY_VID)!==id)return}
  const p=ownGet(KEY_TOLD)?{name:state.profile.name,grade:state.profile.grade}:{},sig=JSON.stringify(p);let was=null;try{was=sessionStorage.getItem(KEY_VSENT)}catch(e){}
  if(was===sig)return;try{sessionStorage.setItem(KEY_VSENT,sig)}catch(e){}
  fetch(VIS_API,{method:'POST',body:JSON.stringify({id,...p,again:was!==null}),keepalive:true}).then(r=>{if(!r.ok)throw 0}).catch(()=>{try{was===null?sessionStorage.removeItem(KEY_VSENT):sessionStorage.setItem(KEY_VSENT,was)}catch(e){}})}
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
  :`<div class="vtot"><strong>${x.total}</strong><span>${T('شخص دخل التطبيق','people have opened the app')}</span></div><div class="vsub"><div><b>${x.today}</b>${T('دخلوا اليوم','today')}</div><div><b>${x.fresh}</b>${T('جدد اليوم','new today')}</div><div><b>${x.visits}</b>${T('كل الزيارات','all visits')}</div></div>${err}<h3>${T('الأسماء','Names')}</h3>${x.list.length?x.list.map(p=>`<div class="vrow"><div><b><bdi>${esc(p.name)}</bdi></b><small>${esc(tr(p.grade))} · ${T('آخر دخول','last visit')} ${visWhen(p.last)}</small></div><button class="ghost" data-vdel="${esc(p.id)}" aria-label="${T('شيل الاسم','Remove the name')} ${esc(p.name)}">✕</button></div>`).join(''):`<div class="muted">${T('ما في أسماء للحين.','No names yet.')}</div>`}${x.total>x.named?`<div class="muted vmore">${T(`و${x.total-x.named} بدون اسم`,`and ${x.total-x.named} without a name`)}</div>`:''}${x.named>x.list.length?`<div class="muted vmore">${T(`تطلع آخر ${x.list.length} اسم بس.`,`Only the latest ${x.list.length} names are shown.`)}</div>`:''}<button class="secondary wide" data-vre${visBusy?' disabled':''}>↻ ${T('حدّث العدد','Refresh')}</button>`);
  const f=m.querySelector('form');if(f)f.onsubmit=async e=>{e.preventDefault();const i=f.querySelector('input');if(!i.value.trim())return;f.querySelector('button').disabled=true;ownSet(KEY_VTOKEN,await visToken(i.value));visLoad()};
  m.querySelectorAll('[data-vre]').forEach(b=>b.onclick=visLoad);
  m.querySelectorAll('[data-vdel]').forEach(b=>b.onclick=()=>ask(T('تشيل هالاسم من القائمة؟ العدد ما ينقص.','Remove this name from the list? The count stays the same.'),async()=>{try{const r=await fetch(VIS_API+'?id='+b.dataset.vdel,{method:'DELETE',headers:{'x-owner':ownGet(KEY_VTOKEN)}});if(!r.ok)throw 0;visLoad()}catch(e){toast(T('ما قدرنا نشيله. حاول مرة ثانية.','Could not remove it. Try again.'))}}))}

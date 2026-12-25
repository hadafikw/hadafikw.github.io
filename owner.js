// Owner panel: rename, add and remove tabs, and rename subjects for everyone.
// What visitors get is site.json. The panel writes that file to main through GitHub, so only a phone that holds the owner's
// GitHub key can publish. The name, grade and entry code only open the panel (only a slow hash of the code is kept here).
// site.json is edited from the site itself: fetch main and keep its version before pushing other work.
const OWNER_HASH='1vitqyt',OWNER_GRADE='6',KEY_TOKEN='hadafi-owner-key',KEY_SITE='hadafi-site',SITE_API='https://api.github.com/repos/hadafikw/hadafikw.github.io/contents/site.json';
const TAB_IDS=['home','subjects','goals','finals','study','explain','history','settings'],TAB_KEEP=['home','settings'];
function cleanSite(x){
  const O=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},S=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'',o=O(x),seen=new Set(),tabs=[];
  for(const t of Array.isArray(o.tabs)?o.tabs.slice(0,40):[]){const id=O(t).id,own=typeof id==='string'&&/^x-[a-z0-9]{1,20}$/.test(id);if(seen.has(id)||!own&&!TAB_IDS.includes(id))continue;
    if(own&&!S(t.name,20))continue;seen.add(id);tabs.push({id,name:S(t.name,20),...(own?{text:S(t.text,5000)}:t.hidden&&!TAB_KEEP.includes(id)?{hidden:true}:{})})}
  for(const id of TAB_IDS)if(!seen.has(id))tabs.push({id,name:''});
  const subjects={};for(const k of SITE_SUBJ){const v=S(O(o.subjects)[k],25);if(Object.hasOwn(O(o.subjects),k)&&v&&v!==k)subjects[k]=v}
  return{v:Number.isFinite(o.v)?o.v:0,tabs,subjects}}
let SITE_SUBJ=[],siteCfg=null,siteDraft=null,ownBusy=false;
const ownGet=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},ownSet=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
function initSite(subj){
  SITE_SUBJ=subj;let c=null;try{c=JSON.parse(ownGet(KEY_SITE))}catch(e){}siteCfg=cleanSite(c);
  if(!location.protocol.startsWith('http'))return;
  fetch('site.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>{
    if(!x)return;const n=cleanSite(x);if(n.v<siteCfg.v||JSON.stringify(n)===JSON.stringify(siteCfg))return; // older copy: a publish is still on its way
    siteCfg=n;ownSet(KEY_SITE,JSON.stringify(n));
    const a=document.activeElement,typing=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    if(quiz||typing||document.querySelector('.modal')||tab==='owner')applySite();else render()}).catch(()=>{})}
function siteName(v){return siteCfg&&Object.hasOwn(siteCfg.subjects,v)?siteCfg.subjects[v]:''}
function tabOn(id){return !siteCfg.tabs.some(t=>t.id===id&&t.hidden)}
function applySite(){
  const nav=document.querySelector('.tabs'),ids=new Set(siteCfg.tabs.map(t=>t.id));
  nav.querySelectorAll('[data-tab^="x-"]').forEach(b=>{if(!ids.has(b.dataset.tab))b.remove()});
  siteCfg.tabs.forEach((t,i)=>{let b=nav.querySelector(`[data-tab="${t.id}"]`);
    if(!b){b=document.createElement('button');b.dataset.tab=t.id;b.onclick=()=>{tab=t.id;render()}}
    if(t.name)b.textContent=t.name;b.hidden=!!t.hidden;if(nav.children[i]!==b)nav.insertBefore(b,nav.children[i]||null)});
  if(tab.startsWith('x-')&&!ids.has(tab)||tab==='owner'&&!isOwner())tab='home'}
function customView(){const t=siteCfg.tabs.find(x=>x.id===tab);return `<section class="section"><h2>${esc(t.name)}</h2><div class="panel xtext" dir="auto">${t.text?esc(t.text).replace(/https:\/\/[^\s<>"'،]+/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`):`<span class="muted">${T('قريبًا','Coming soon')}</span>`}</div></section>`}

const OWNER_CODE='8a394f0d50655ffb4b2f82a9a3645b6e0615b44cf0e1fd3c6967c80b8f762986',KEY_OK='hadafi-owner-ok';
function isOwner(){return ownerName()&&ownGet(KEY_OK)===OWNER_CODE}
function ownerName(){const p=state.profile;if(!p||String(p.grade).replace(/\D/g,'')!==OWNER_GRADE)return false;let h=2166136261;for(const c of String(p.name).trim().toLowerCase())h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return h.toString(36)===OWNER_HASH}
function ownerHome(){return isOwner()?`<button class="goex gown" data-go-owner><span>👑</span><div><b>${T('لوحة المالك','Owner panel')}</b><small>${T('عدّل الخانات وأسامي المواد للكل','Edit tabs and subject names for everyone')}</small></div></button>`:''}
function ownerBadge(){return isOwner()?`<div class="ownb">👑 ${T('المالك','')} <bdi>the owner</bdi></div>`:''}
function tabLabel(t){const b=TAB_IDS.includes(t.id)&&document.querySelector(`[data-tab="${t.id}"]`);return t.name||(b?b.dataset.base||b.textContent:'')}
function ownerView(){
  const d=siteDraft=siteDraft||JSON.parse(JSON.stringify(siteCfg)),key=ownGet(KEY_TOKEN);
  return `<section class="section"><div class="section-head"><div><h2>👑 ${T('لوحة المالك','Owner panel')}</h2><div class="muted">${T('عدّل اللي تبيه، وبعدها اضغط «انشر للكل».','Make your changes, then press “Publish for everyone”.')}</div></div></div>
<div class="panel"><h2>${T('الخانات','Tabs')}</h2>${d.tabs.map((t,i)=>{const own=t.id.startsWith('x-');return `<div class="otab${t.hidden?' off':''}"><div class="orow"><input data-otab="${i}" maxlength="20" aria-label="${T('اسم الخانة','Tab name')}" value="${esc(tabLabel(t))}"${t.hidden?' disabled':''}><button class="secondary" data-oup="${i}" aria-label="${T('قدّمها','Move earlier')}"${i?'':' disabled'}>↑</button>${TAB_KEEP.includes(t.id)?`<span class="okeep">${T('أساسية','Fixed')}</span>`:`<button class="${t.hidden?'':'danger'}" data-odel="${i}">${t.hidden?T('رجّعها','Restore'):T('حذف','Delete')}</button>`}</div>${own?`<textarea data-otext="${i}" maxlength="5000" placeholder="${T('اكتب محتوى الخانة هنا','Write the tab content here')}">${esc(t.text)}</textarea>`:''}</div>`}).join('')}<button class="secondary wide" data-oadd>＋ ${T('أضف خانة','Add a tab')}</button></div>
<div class="panel section"><h2>${T('أسامي المواد','Subject names')}</h2>${SITE_SUBJ.map(k=>`<div class="orow"><label for="os-${esc(k)}">${esc(k)}</label><input id="os-${esc(k)}" data-osub="${esc(k)}" maxlength="25" value="${esc(d.subjects[k]||k)}"></div>`).join('')}</div>
<div class="panel section"><h2>🔑 ${T('رمز النشر','Publishing key')}</h2>${key?`<div class="muted">${T('الرمز محفوظ على هالجهاز بس.','The key is saved on this device only.')}</div><button class="ghost wide" data-okeydel>${T('احذف الرمز من هالجهاز','Remove the key from this device')}</button>`:`<div class="muted">${T('تسويها مرة وحدة. الرمز يخلي النشر لك إنت بس، حتى لو أحد عرف الاسم.','You do this once. The key makes sure only you can publish, even if someone knows the name.')}</div><ol class="osteps"><li><a href="https://github.com/settings/personal-access-tokens/new?name=hadafi-owner&target_name=hadafikw&contents=write" target="_blank" rel="noopener noreferrer">${T('افتح صفحة الرمز في GitHub','Open the key page on GitHub')}</a></li><li>${T('عند Resource owner اختر hadafikw.','Resource owner: hadafikw.')}</li><li>${T('عند Repository access اختر Only select repositories ثم hadafikw.github.io.','Repository access: Only select repositories, then hadafikw.github.io.')}</li><li>${T('عند Permissions خل Contents على Read and write.','Permissions: Contents, Read and write.')}</li><li>${T('اضغط Generate token وانسخه والصقه هنا. لا ترسله لأي أحد.','Press Generate token, copy it and paste it here. Never send it to anyone.')}</li></ol><input id="okey" type="password" autocomplete="off" dir="ltr" placeholder="github_pat_..."><button class="wide" data-okey>${T('احفظ الرمز','Save the key')}</button>`}</div>
<div class="obar"><button data-opub></button><button class="ghost" data-oundo>${T('تراجع','Undo')}</button></div></section>`}
function ownerDirty(){const c=x=>{const y=cleanSite(x);return JSON.stringify([y.tabs,y.subjects])};return !!siteDraft&&c(siteDraft)!==c(siteCfg)}
// Updated while typing, without redrawing the page, so a tap on the button right after typing is never lost.
function ownerBar(){const b=document.querySelector('[data-opub]'),dirty=ownerDirty();if(!b)return;b.disabled=ownBusy||!dirty;b.textContent=ownBusy?T('جاري النشر...','Publishing...'):dirty?'🚀 '+T('انشر للكل','Publish for everyone'):T('ما في تعديلات جديدة','No new changes');document.querySelector('[data-oundo]').hidden=ownBusy||!dirty}
async function ownerPublish(){
  const key=ownGet(KEY_TOKEN);if(!key){toast(T('حط رمز النشر أول.','Add the publishing key first.'));const i=document.getElementById('okey');if(i){i.scrollIntoView({block:'center'});i.focus()}return}
  if(siteDraft.tabs.some(t=>t.id.startsWith('x-')&&!t.name.trim())){toast(T('اكتب اسم للخانة الجديدة.','Give the new tab a name.'));return}
  const next=cleanSite({...siteDraft,v:Math.max(Date.now(),siteCfg.v+1)}),H={Authorization:'Bearer '+key,Accept:'application/vnd.github+json'};ownBusy=true;render();let msg='';
  try{
    const g=await fetch(SITE_API+'?ref=main&t='+Date.now(),{headers:H,cache:'no-store'});if(!g.ok&&g.status!==404)throw g.status;
    const sha=g.ok?(await g.json()).sha:undefined;let b='';for(const c of new TextEncoder().encode(JSON.stringify(next,null,1)+'\n'))b+=String.fromCharCode(c);
    const p=await fetch(SITE_API,{method:'PUT',headers:H,body:JSON.stringify({message:'Update tabs and subject names from the owner panel',content:btoa(b),branch:'main',...(sha?{sha}:{})})});if(!p.ok)throw p.status;
    siteCfg=next;siteDraft=null;ownSet(KEY_SITE,JSON.stringify(next));msg=T('تم النشر ✅ يطلع عند الكل خلال دقايق.','Published ✅ Everyone gets it within minutes.')}
  catch(e){msg=e===401?T('الرمز غلط أو انتهت مدته. احذفه وسوّ واحد جديد.','The key is wrong or expired. Remove it and create a new one.'):e===403||e===404?T('الرمز ما عنده صلاحية على الموقع. تأكد من خطوات الرمز.','The key has no access to the site. Check the key steps.'):e===409||e===422?T('صار تعديل ثاني بنفس الوقت. اضغط انشر مرة ثانية.','Another change happened at the same time. Publish again.'):T('ما قدرنا ننشر. تأكد من الإنترنت وحاول مرة ثانية. تعديلاتك باقية.','Could not publish. Check your connection and try again. Your changes are still here.')}
  ownBusy=false;render();toast(msg)}
function wireOwner(){
  const all=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b.dataset)),d=siteDraft;
  all('[data-go-owner]',()=>{tab='owner';render();scrollTo(0,0)});if(tab!=='owner'||!d)return;ownerBar();
  document.querySelectorAll('[data-otab]').forEach(i=>i.oninput=()=>{const t=d.tabs[+i.dataset.otab],v=i.value.trim(),b=document.querySelector(`.tabs [data-tab="${t.id}"]`);t.name=b&&b.dataset.base===v?'':v;ownerBar()});
  document.querySelectorAll('[data-otext]').forEach(i=>i.oninput=()=>{d.tabs[+i.dataset.otext].text=i.value;ownerBar()});
  document.querySelectorAll('[data-osub]').forEach(i=>i.oninput=()=>{const k=i.dataset.osub,v=i.value.trim();if(v&&v!==k)d.subjects[k]=v;else delete d.subjects[k];ownerBar()});
  all('[data-oup]',x=>{const i=+x.oup;[d.tabs[i-1],d.tabs[i]]=[d.tabs[i],d.tabs[i-1]];render()});
  all('[data-odel]',x=>{const t=d.tabs[+x.odel];if(!t.id.startsWith('x-')){t.hidden=!t.hidden;render()}else ask(T('حذف الخانة ومحتواها؟','Delete this tab and its content?'),()=>{d.tabs.splice(+x.odel,1);render()})});
  all('[data-oadd]',()=>{if(d.tabs.filter(t=>t.id.startsWith('x-')).length>=10){toast(T('أقصى حد 10 خانات جديدة.','You can add up to 10 tabs.'));return}d.tabs.push({id:'x-'+Date.now().toString(36),name:T('خانة جديدة','New tab'),text:''});render();const n=[...document.querySelectorAll('[data-otab]')].pop();n.focus();n.select()});
  all('[data-okey]',()=>{const v=document.getElementById('okey').value.trim();if(!/^(github_pat_|ghp_)\w{20,}$/.test(v)){toast(T('الرمز مو صحيح. لازم يبدأ بـ github_pat_','This key does not look right. It starts with github_pat_'));return}ownSet(KEY_TOKEN,v);render();toast(T('انحفظ الرمز على جهازك.','Key saved on your device.'))});
  all('[data-okeydel]',()=>{ownSet(KEY_TOKEN,'');render()});all('[data-oundo]',()=>{siteDraft=null;render()});all('[data-opub]',ownerPublish)}

// The owner's name and grade do not get in until the code is typed. Leaving the name asks for the code again next time.
function ownerGate(){
  if(!ownerName()){if(state.profile)ownSet(KEY_OK,'');return}
  if(isOwner()||document.querySelector('.ogate'))return;
  const m=document.createElement('div');m.className='modal ogate fpage';
  m.innerHTML=pageTop()+`<form class="box"><h2 style="margin-top:0">👑 ${T('رمز المالك','Owner code')}</h2><div class="muted">${T('هالاسم حق مالك الموقع. اكتب الرمز عشان تدخل.','This name belongs to the site owner. Type the code to get in.')}</div><div class="field" style="margin-top:12px"><label for="ocode">${T('الرمز','Code')}</label><input id="ocode" type="password" autocomplete="off" autocapitalize="off" dir="auto"></div><div class="ocerr" role="alert"></div><div class="row" style="margin-top:14px"><button type="submit">${T('ادخل','Enter')}</button><button type="button" class="ghost" data-x>${T('رجوع','Back')}</button></div></form>`;
  const i=m.querySelector('input'),e=m.querySelector('.ocerr'),b=m.querySelector('[type=submit]');
  m.querySelector('[data-x]').onclick=()=>{m.remove();state.profile=null;save();tab='home';render()};
  m.querySelector('form').onsubmit=async ev=>{ev.preventDefault();if(!i.value.trim()||b.disabled)return;b.disabled=true;e.textContent='';let h='';
    try{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(i.value.trim().toLowerCase().replace(/\s+/g,' ')),'PBKDF2',false,['deriveBits']);h=[...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('hadafikw-owner'),iterations:400000},k,256))].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(x){}
    b.disabled=false;if(h!==OWNER_CODE){e.textContent=T('الرمز غلط. حاول مرة ثانية.','Wrong code. Try again.');i.value='';i.focus();return}
    ownSet(KEY_OK,h);m.remove();render();scrollTo(0,0)};
  document.body.appendChild(m);i.focus()}

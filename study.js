// Study features: exam countdown, study plan, daily streak, mistakes, badges, challenges and the result picture.
// Paused at the owner's request: the Final, Study and Explain tabs, the poem, challenges and today's questions.
// Everything is kept: set PAUSED to false to bring it all back (and put «مع مذكرات الفاينل» back in the page description).
const PAUSED=true,PAUSED_TABS=['finals','study','explain'];
function isPaused(id){return PAUSED&&PAUSED_TABS.includes(id)}
// Loaded before the main script in index.html and uses its helpers (state, T, esc, render...). Everything is saved in state.more, on the device only.
const SITE='https://hadafikw.github.io/';
let vs=null; // challenge opened from a link: {k, q: question ids, n: name, s: score, t: total, r: true when it answers my challenge, m: my score}
const okMore=new WeakSet();
// The saved data can come from a backup file or an old link, so its shape is checked once before use.
function more(){
  const O=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},A=v=>Array.isArray(v)?v:[],N=v=>Number.isFinite(v)&&v>=0?Math.floor(v):0,day=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(dayN(v));
  if(okMore.has(state.more))return state.more;
  const m=O(state.more),s=O(m.streak),t=O(m.today),x={exams:{},done:{},wrong:{},badges:{},subs:{},over90:N(m.over90),streak:{n:N(s.n),best:N(s.best),days:A(s.days).filter(day).slice(-60)},today:{day:day(t.day)?t.day:'',ids:A(t.ids).filter(v=>typeof v==='string'&&TASK_ID.test(v))}};
  for(const [id] of FSUB){if(day(O(m.exams)[id]))x.exams[id]=m.exams[id];if(O(m.subs)[id])x.subs[id]=1}
  for(const k in O(m.done))if(TASK_ID.test(k)&&day(m.done[k]))x.done[k]=m.done[k];
  if(typeof QUIZ!=='undefined')for(const k in O(m.wrong))if(Object.hasOwn(QUIZ,k))x.wrong[k]=A(m.wrong[k]).filter(v=>typeof v==='string'&&/^[a-z0-9]+$/.test(v));
  for(const b of BADGES)if(O(m.badges)[b[0]])x.badges[b[0]]=1;
  x.live=A(m.live).filter(v=>v&&typeof v.id==='string'&&[v.s,v.t,v.c].every(n=>Number.isInteger(n)&&n>=0)&&v.t>0).map(v=>({id:v.id,s:v.s,t:v.t,c:v.c})).slice(-10);
  okMore.add(x);return state.more=x}

/* Days: kept as local calendar dates, so a day ends at midnight on the student's own clock. */
const TASK_ID=/^(arabic|english|math|science|social|islamic):[a-z]+$/;
function dayStr(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dayN(s){const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5}
function dayName(n,o={weekday:'long'}){return new Date(n*864e5).toLocaleDateString(T('ar-u-nu-latn','en'),{...o,timeZone:'UTC'})}
function days(n){return T(n===1?'يوم واحد':n===2?'يومين':n<=10?n+' أيام':n+' يوم',n===1?'1 day':n+' days')}
function subOf(id){return FSUB.find(x=>x[0]===id)}
function kName(k){return tr(subOf(k.slice(1))[1])+' · '+tr('الصف '+k[0])}
function myGrade(){return((state.profile&&state.profile.grade||'').match(/[6-9]/)||[])[0]||''}

/* Question ids: a short code of the text, so links and saved mistakes survive changes in question order. */
function qid(x){let h=2166136261;for(const c of x[0]+'|'+x[1][0])h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return h.toString(36)}
function byIds(k,ids){const m=new Map(QUIZ[k].q.map(x=>[qid(x),x]));return[...new Set(ids)].map(i=>m.get(i)).filter(Boolean)}

/* Badges */
const BADGES=[['perfect','🎯','أول 100%','First 100%','جاوب اختبار كامل صح','Get a full quiz right'],['week','🔥','أسبوع كامل','Full week','7 أيام ورا بعض','7 days in a row'],['win','⚔️','فوز بتحدي','Challenge won','اكسر نتيجة رفيجك','Beat a friend’s score'],['goal','📈','وصلت هدفك','Goal reached','كمّل موادك بمعدل هدفك','Finish with your goal average'],['all','📚','كل المواد','All subjects','اختبر نفسك بالمواد الست','Take a quiz in all six subjects'],['ninety','👑','عشرة فوق 90','Ten above 90','10 اختبارات بنسبة 90% وأكثر','10 quizzes at 90% or more']];
function award(id){const m=more();if(m.badges[id])return;m.badges[id]=1;const b=BADGES.find(x=>x[0]===id);toast('🏅 '+T('وسام جديد: ','New badge: ')+T(b[2],b[3]))}
function checkGoal(){if(PAUSED)return;const n=nums();if(plan().subjects.length&&n.remaining===0&&n.final>=state.target-1e-9&&!more().badges.goal){award('goal');save()}}

/* Streak */
function streakNow(){const s=more().streak,l=s.days[s.days.length-1];return l&&dayN(dayStr())-dayN(l)<=1?s.n:0}
function dailyDone(){const d=more().streak.days;return d[d.length-1]===dayStr()}
function addDay(){if(dailyDone())return;const s=more().streak;s.n=streakNow()+1;s.best=Math.max(s.best,s.n);s.days=[...s.days,dayStr()].slice(-60);if(s.n>=7)award('week')}
function startDaily(){const g=myGrade(),ks=shuffled(FSUB.map(x=>g+x[0]).filter(k=>QUIZ[k])).slice(0,5);launchQuiz(ks[0],ks.map(k=>[shuffled(QUIZ[k].q.filter(x=>!x[3]))[0],k]),{mode:'daily'})}
function startReview(k){launchQuiz(k,shuffled(byIds(k,more().wrong[k]||[])).slice(0,QUIZ_LEN).sort((a,b)=>(b[3]||0)-(a[3]||0)).map(x=>[x,k]),{mode:'review'})}

/* Called once when a quiz is finished */
function quizFinished(){
  const m=more(),z=quiz,ok=z.items.filter(x=>x.pick===x.right).length,pc=ok/z.items.length*100;
  for(const x of z.items){const w=new Set(m.wrong[x.k]||[]),id=qid(x.raw);x.pick===x.right?w.delete(id):w.add(id);m.wrong[x.k]=[...w]}
  if(z.mode==='daily')addDay();
  if(z.mode==='live'){z.secs=Math.max(1,Math.round((Date.now()-z.live.at)/1000));m.live=[...m.live.filter(x=>x.id!==z.live.id),{id:z.live.id,s:ok,t:z.items.length,c:z.secs}].slice(-10)}
  if(!z.mode||z.mode==='vs'||z.mode==='live'){const s=z.k.slice(1);m.subs[s]=1;if(z.k[0]===myGrade()&&coming().some(x=>x[0]===s))setDone(s+':quiz',true);
    if(!z.again){if(ok===z.items.length)award('perfect');if(pc>=90&&++m.over90>=10)award('ninety')}
    if(FSUB.every(x=>m.subs[x[0]]))award('all')}
  if(z.mode==='vs'&&pc>z.vs.s/z.vs.t*100+1e-9)award('win');
  save()}

/* Exam dates and the study plan */
const STEPS=[['read','اقرأ أهم الدروس','Read the key lessons'],['solve','حل المذكرة','Solve the booklet'],['quiz','اختبر نفسك','Test yourself'],['last','مراجعة أخيرة','Final review']];
function coming(){const t=dayN(dayStr());return FSUB.map(x=>[x[0],more().exams[x[0]]]).filter(x=>x[1]&&dayN(x[1])>=t).map(x=>[x[0],dayN(x[1])-t]).sort((a,b)=>a[1]-b[1])}
function setDone(id,v){const m=more();if(v)m.done[id]=m.done[id]||dayStr();else delete m.done[id]}
// Tasks go to the earliest exams first, with the smallest daily load that still finishes each subject the day before its exam. The final review is always on that last day.
function spread(ex,skip){
  const steps=ex.flatMap(([s,d])=>STEPS.slice(0,3).map(p=>[s+':'+p[0],d-1])).filter(x=>!skip(x[0]));let out;
  for(let cap=1;;cap++){out={};let late=false;steps.forEach(([id,end],i)=>{const d=Math.floor(i/cap);if(d>end)late=true;(out[d]=out[d]||[]).push(id)});if(!late||cap>steps.length)break}
  for(const [s,d] of ex)if(!skip(s+':last'))(out[d-1]=out[d-1]||[]).push(s+':last');return out}
// Today's list is fixed for the day, so ticking a task does not pull tomorrow's work forward.
function studyPlan(){
  const m=more(),ex=coming().filter(x=>x[1]>0),day=dayStr();
  if(m.today.day!==day){m.today={day,ids:spread(ex,id=>!!m.done[id])[0]||[]};save()}
  const ids=m.today.ids.filter(id=>ex.some(x=>x[0]===id.split(':')[0]));
  const rest=spread(ex.map(x=>[x[0],Math.max(1,x[1]-1)]),id=>!!m.done[id]||ids.includes(id)),next=[];
  for(const d of Object.keys(rest).map(Number).sort((a,b)=>a-b))next.push([d+1,rest[d]]);
  return{ids,next}}
function taskText(id){const [s,p]=id.split(':'),x=STEPS.find(v=>v[0]===p);return tr(subOf(s)[1])+': '+T(x[1],x[2])}
function editExams(){
  const m=more(),el=document.createElement('div');el.className='modal';
  el.innerHTML=`<div class="box" style="max-height:90vh;overflow:auto"><h2 style="margin-top:0">📅 ${T('مواعيد اختباراتك','Your exam dates')}</h2><div class="muted">${T('حط تاريخ كل مادة، واللي ما تعرفه خله فاضي.','Set a date for each subject. Leave the unknown ones empty.')}</div>${FSUB.map(x=>`<div class="exrow"><label for="ex-${x[0]}">${x[2]} ${tr(x[1])}</label><input type="date" id="ex-${x[0]}" value="${m.exams[x[0]]||''}"></div>`).join('')}<div class="row" style="margin-top:16px"><button data-y>${T('حفظ','Save')}</button><button class="ghost" data-n>${T('إلغاء','Cancel')}</button></div></div>`;
  el.querySelector('[data-n]').onclick=()=>el.remove();
  el.querySelector('[data-y]').onclick=()=>{const t=dayN(dayStr());let past=false;
    for(const [s] of FSUB){const v=el.querySelector('#ex-'+s).value,old=m.exams[s];if(v===(old||''))continue;
      if(v&&(!/^\d{4}-\d\d-\d\d$/.test(v)||dayN(v)<t)){past=true;continue}
      if(old&&dayN(old)<t)STEPS.forEach(p=>delete m.done[s+':'+p[0]]);if(v)m.exams[s]=v;else delete m.exams[s]}
    if(past){toast(T('في تاريخ فات، تأكد منه.','One date is in the past. Please check it.'));return}
    m.today={day:'',ids:[]};save();el.remove();render()};
  document.body.appendChild(el)}

/* Home summary and the study tab */
function studyMini(){
  if(typeof QUIZ==='undefined'||!myGrade())return '';
  return `<section class="section mini"><button data-duel class="mduel"><span>⚔️</span><div><b>${T('تحدَّ ربعك','Challenge a friend')}</b><small>${T('فردي، أو مباشر بنفس الوقت','Solo, or live at the same time')}</small></div></button></section>`}
// Step 1: solo (take the quiz, then send it) or live (send first, both start together). Step 2: the subject.
function pickDuel(){
  const el=document.createElement('div');el.className='modal';
  const opt=(m,i,t,d)=>`<button class="secondary dmode" data-m="${m}"><span>${i}</span><div><b>${t}</b><small>${d}</small></div></button>`;
  el.innerHTML=`<div class="box"><h2 style="margin-top:0">⚔️ ${T('تحدَّ ربعك','Challenge a friend')}</h2>${opt('solo','👤',T('فردي','Solo'),T('تختبر نفسك أول، بعدها ترسل لخويك ويختبر نفسه.','Take the quiz first, then send it to your friend.'))}${opt('live','⚡',T('مباشر','Live'),T('ترسل لخويك، وتختبرون الاثنين بنفس الوقت.','Send it first, then both of you start at the same time.'))}<button class="ghost wide" data-n>${T('إلغاء','Cancel')}</button></div>`;
  el.querySelector('[data-n]').onclick=()=>el.remove();el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{el.remove();pickSubject(b.dataset.m==='live')});
  document.body.appendChild(el)}
function pickSubject(isLive){
  const g=myGrade(),el=document.createElement('div');el.className='modal';let min=3;
  el.innerHTML=`<div class="box"><h2 style="margin-top:0">${isLive?'⚡ '+T('تحدي مباشر','Live challenge'):'👤 '+T('تحدي فردي','Solo challenge')}</h2>${isLive?`<div class="muted">${T('متى يبدأ؟ عط خويك وقت يفتح الرابط.','When does it start? Give your friend time to open the link.')}</div><div class="lmins">${[.5,1,3,5,10].map(x=>`<button class="${x===min?'':'secondary'}" data-min="${x}" aria-pressed="${x===min}">${x===.5?T('30 ثانية','30 sec'):x===1?T('دقيقة','1 min'):T(x+' دقايق',x+' min')}</button>`).join('')}</div>`:`<div class="muted">${T('جاوب الأسئلة أول، وبعدها يطلع لك زر ترسل فيه التحدي.','Answer the questions first, then a button lets you send the challenge.')}</div>`}<div class="muted" style="margin-top:14px">${T('اختر المادة','Pick a subject')}</div><div class="fsubs">${FSUB.filter(x=>QUIZ[g+x[0]]).map(x=>`<button class="secondary" data-k="${g+x[0]}"><span>${x[2]}</span>${tr(x[1])}</button>`).join('')}</div><button class="ghost wide" data-n>${T('إلغاء','Cancel')}</button></div>`;
  el.querySelectorAll('[data-min]').forEach(b=>b.onclick=()=>{min=+b.dataset.min;el.querySelectorAll('[data-min]').forEach(x=>{x.className=x===b?'':'secondary';x.setAttribute('aria-pressed',x===b)})});
  el.querySelector('[data-n]').onclick=()=>el.remove();el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{el.remove();isLive?makeLive(b.dataset.k,min):startQuiz(b.dataset.k)});
  document.body.appendChild(el)}
function study(){
  const m=more(),ex=coming(),g=typeof QUIZ!=='undefined'&&myGrade(),t=dayN(dayStr()),n=streakNow();
  const head=`<section class="section"><div class="section-head"><div><h2>${T('مذاكرتي','My study')}</h2><div class="muted">${T('مواعيدك وخطتك وأسئلتك اليومية.','Your dates, plan and daily questions.')}</div></div></div>`;
  const count=ex.length?`<div class="xhero"><span>${T('أقرب اختبار: ','Next exam: ')}${tr(subOf(ex[0][0])[1])}</span><strong>${ex[0][1]?days(ex[0][1]):T('اليوم!','Today!')}</strong><span>${ex[0][1]?T('وتبدأ. استعد!','to go. Get ready!'):T('بالتوفيق 🎯','Good luck 🎯')}</span></div><div class="panel xlist">${ex.map(([s,d])=>`<div><span>${subOf(s)[2]}</span><b>${tr(subOf(s)[1])}<small>${dayName(t+d,{weekday:'long',day:'numeric',month:'numeric'})}</small></b><em>${d?days(d):T('اليوم','Today')}</em></div>`).join('')}</div><button class="secondary wide" data-exams>${T('تعديل المواعيد','Edit dates')}</button>`
    :`<div class="panel xempty"><div>⏳</div><b>${T('متى الفاينل؟','When are your finals?')}</b><p class="muted">${T('حط مواعيد اختباراتك، ويطلع لك العداد وخطة مذاكرة جاهزة.','Add your exam dates to get a countdown and a ready study plan.')}</p><button data-exams>${T('أضف المواعيد','Add dates')}</button></div>`;
  let plan='';
  if(ex.some(x=>x[1]>0)){const p=studyPlan(),dn=p.ids.filter(i=>m.done[i]).length;
    plan=`<section class="panel section"><div class="section-head" style="margin:0"><h2>📅 ${T('خطة المذاكرة','Study plan')}</h2>${p.ids.length?`<span class="badge">${dn} ${T('من','of')} ${p.ids.length}</span>`:''}</div><h3>${T('اليوم','Today')}</h3>${p.ids.length?p.ids.map(id=>`<div class="task${m.done[id]?' on':''}"><button role="checkbox" aria-checked="${!!m.done[id]}" data-task="${id}"><i>${m.done[id]?'✓':''}</i><span>${taskText(id)}</span></button>${g?`<button class="secondary" data-open="${id}">${T('افتح','Open')}</button>`:''}</div>`).join('')+(dn===p.ids.length?`<div class="notice">${T('خلصت مذاكرة اليوم 👏','You finished today’s plan 👏')}</div>`:''):`<div class="muted">${T('ما عليك شي اليوم.','Nothing for today.')}</div>`}${p.next.slice(0,3).map(([d,a])=>`<h3>${d===1?T('باجر','Tomorrow'):dayName(t+d)}</h3>${a.map(id=>`<div class="tnext">${taskText(id)}</div>`).join('')}`).join('')}${p.next.length>3?`<div class="muted" style="margin-top:10px">${T(`وبعدها مذاكرة ${days(p.next.length-3)}.`,`Then ${days(p.next.length-3)} more of study.`)}</div>`:''}</section>`}
  const fire=g?`<section class="panel section xfire"><h2>🔥 ${T('سلسلة الأيام','Daily streak')}</h2><strong>${n?days(n):T('ابدأ اليوم','Start today')}</strong><div class="muted">${n===1?T('بداية حلوة، كمّل باجر!','Good start. Keep going tomorrow!'):n?T('ورا بعض، لا تقطعها!','in a row. Keep it up!'):m.streak.best?T('أطول سلسلة لك: ','Your best: ')+days(m.streak.best):T('كل يوم 5 أسئلة سريعة من موادك.','5 quick questions from your subjects every day.')}</div><div class="week">${[6,5,4,3,2,1,0].map(i=>`<div><i>${m.streak.days.includes(new Date((t-i)*864e5).toISOString().slice(0,10))?'🔥':''}</i>${i?dayName(t-i,{weekday:T('long','short')}).replace(/^ال/,''):T('اليوم','Today')}</div>`).join('')}</div><button class="wide${dailyDone()?' secondary':''}" data-daily>${dailyDone()?T('خلصت اليوم ✓ حل 5 زيادة','Done today ✓ Try 5 more'):T('حل أسئلة اليوم','Answer today’s questions')}</button></section>`:'';
  const w=g?Object.keys(m.wrong).map(k=>[k,byIds(k,m.wrong[k]).length]).filter(x=>x[1]):[];
  const rev=g?`<section class="panel section"><h2>🔁 ${T('راجع أخطاءك','Review your mistakes')}</h2><div class="muted">${w.length?T('إذا جاوبت السؤال صح ينشال من القائمة.','Answer a question right and it leaves the list.'):T('ما عندك أخطاء الحين. أي سؤال تغلط فيه بالاختبار يطلع لك هنا.','No mistakes now. Questions you miss in quizzes will show up here.')}</div>${w.map(([k,c])=>`<button class="revk" data-review="${k}"><span>${subOf(k.slice(1))[2]}</span><b>${kName(k)}<small>${T(c===1?'سؤال واحد':c===2?'سؤالين':c<=10?c+' أسئلة':c+' سؤال',c===1?'1 question':c+' questions')}</small></b><em>${T('راجع','Review')}</em></button>`).join('')}</section>`:'';
  const got=BADGES.filter(b=>m.badges[b[0]]).length;
  return head+count+`</section>${plan}${fire}${rev}<section class="panel section"><div class="section-head" style="margin:0"><h2>🏅 ${T('أوسمتك','Your badges')}</h2><span class="badge">${got} ${T('من','of')} ${BADGES.length}</span></div><div class="bdgs">${BADGES.map(b=>`<div class="${m.badges[b[0]]?'on':''}"><span>${b[1]}</span><b>${T(b[2],b[3])}</b><small>${m.badges[b[0]]?T('تم ✓','Earned ✓'):T(b[4],b[5])}</small></div>`).join('')}</div></section>`}
function wireStudy(){
  const all=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b.dataset,b)),go=t=>{tab=t;render();document.querySelector('.tabs .active').scrollIntoView({inline:'center',block:'nearest'});scrollTo(0,0)};
  all('[data-go-study]',()=>go('study'));all('[data-exams]',editExams);all('[data-duel]',pickDuel);all('[data-daily]',startDaily);all('[data-review]',d=>startReview(d.review));
  all('[data-task]',d=>{setDone(d.task,!more().done[d.task]);save();render()});
  all('[data-open]',d=>{const [s,p]=d.open.split(':'),k=myGrade()+s;if(p==='solve')window.open(`pdf/finals-${myGrade()}-${s}.pdf?v=5`,'_blank','noopener');else if(p==='quiz')startQuiz(k);else if(p==='last'&&byIds(k,more().wrong[k]||[]).length)startReview(k);else{fSub=s;fGrade=myGrade();quiz=null;go('finals')}});
  all('[data-vs-ok]',()=>{const v=vs;vs=null;launchQuiz(v.k,vsQuestions(v).map(x=>[x,v.k]),{mode:'vs',vs:v})});
  all('[data-vs-no]',()=>{vs=null;render()});all('[data-vs-new]',()=>{const k=vs.k;vs=null;startQuiz(k)});
  all('[data-challenge]',()=>shareChallenge());all('[data-live-send]',sendLive);all('[data-live-go]',startLive);all('[data-live-no]',()=>{live=null;keepLive();render()});
  all('[data-card]',()=>{const ok=quiz.items.filter(x=>x.pick===x.right).length,n=quiz.items.length;resultCard(Math.round(ok/n*100)+'%',ok/n*100,T('نتيجتي في اختبر نفسك','My quiz score'),kName(quiz.k),T(`${ok} صح من ${n}`,`${ok} right out of ${n}`))});
  all('[data-avgcard]',()=>{const n=nums();resultCard(fmt(n.current)+'%',n.current,T('معدلي الحالي','My current average'),T(`هدفي ${fmt(state.target)}%`,`My goal ${fmt(state.target)}%`),T(`${n.done.length} من ${plan().subjects.length} مواد مكتملة`,`${n.done.length} of ${plan().subjects.length} subjects completed`))})}

/* Live challenge: the link carries the start time, so both phones count down to the same moment. There is no server, so each player sends their result as a link at the end. */
const LIVE_LATE=10*60e3,LIVE_KEY='hadafi-live'; // a late friend can still join for 10 minutes
let live=null; // {id, k, q: host's question ids, at: start time, n: host's name, host, wait: opened before the start}
function keepLive(){try{live?sessionStorage.setItem(LIVE_KEY,JSON.stringify(live)):sessionStorage.removeItem(LIVE_KEY)}catch(e){}}
function restoreLive(){if(PAUSED){live=null;return}try{const x=JSON.parse(sessionStorage.getItem(LIVE_KEY));if(x&&Object.hasOwn(QUIZ,x.k)&&byIds(x.k,x.q).length>=5&&Date.now()<x.at+LIVE_LATE){live=x;tab='finals';return}}catch(e){}live=null;keepLive()}
function makeLive(k,min){
  const q=shuffled(QUIZ[k].q).slice(0,QUIZ_LEN).map(qid);
  live={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),k,q,at:Date.now()+min*60e3,n:myName(),host:true,wait:true};
  keepLive();quiz=null;vs=null;tab='finals';render();scrollTo(0,0)}
function startLive(){
  const l=live;live=null;vs=null;keepLive();document.querySelectorAll('.modal').forEach(x=>x.remove());
  const list=l.host?byIds(l.k,l.q).sort((a,b)=>(b[3]||0)-(a[3]||0)):vsQuestions(l);
  launchQuiz(l.k,list.map(x=>[x,l.k]),{mode:'live',live:l})}
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function liveTick(){
  const el=document.querySelector('[data-clock]');
  if(quiz&&quiz.mode==='live'&&!quiz.done&&el)el.textContent='⏱ '+clock(Date.now()-quiz.live.at);
  if(!live||!state.profile)return;
  const d=live.at-Date.now();
  if(d>0){if(el)el.textContent=clock(d+999)}
  else if(-d>=LIVE_LATE){if(!live.over){live.over=true;if(tab==='finals')render()}}
  else if(live.wait)startLive()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)liveTick()});
function liveView(){
  const l=live,d=l.at-Date.now(),box=(ic,h,body)=>`<section class="section"><div class="panel vsbox"><div class="vsic">${ic}</div><h2>${h}</h2><div class="muted">${kName(l.k)} · ${T(`${QUIZ_LEN} سؤال`,`${QUIZ_LEN} questions`)}</div>${body}<button class="ghost wide" data-live-no>${T(d>0?'إلغاء':'إغلاق',d>0?'Cancel':'Close')}</button></div></section>`;
  const who=l.host?T('تحدي مباشر','Live challenge'):T('تحدي مباشر من','A live challenge from')+` <bdi>${esc(l.n)}</bdi>`;
  if(-d>=LIVE_LATE)return box('⌛',T('انتهى وقت هالتحدي','This live challenge is over'),`<p>${T('سوّ تحدي جديد وأرسله لخويك.','Create a new one and send it to your friend.')}</p><button class="wide" data-duel>${T('تحدي جديد','New challenge')}</button>`);
  if(d<=0)return box('⚡',who,`<p>${T('التحدي بدأ! ادخل بسرعة، الوقت يمشي.','It has started! Join now, the clock is running.')}</p><button class="wide" data-live-go>${T('ادخل الحين','Join now')}</button>`);
  return box('⚡',who,`<p>${T('يبدأ عندكم الاثنين بعد','Starts for both of you in')}</p><strong class="vspc" dir="ltr" data-clock>${clock(d+999)}</strong>${l.host?`<button class="wide" data-live-send>${T('أرسل الرابط لخويك','Send the link to your friend')}</button>`:''}<p>${T('خل هالصفحة مفتوحة، والاختبار يبدأ بروحه. بعض الأسئلة مشتركة والباقي مختلف.','Keep this page open. The quiz starts by itself. Some questions are shared, the rest are different.')}</p>`)}
function sendLive(){return sendLink(T(`⚡ تحدي مباشر في ${kName(live.k)}! نبدأ الاثنين بنفس الوقت، ادخل قبل لا يبدأ:`,`⚡ Live challenge in ${kName(live.k)}! We both start at the same time. Join before it starts:`),packLink({L:1,id:live.id,k:live.k,q:live.q,at:live.at,n:live.n}))}
// Result link of a live challenge: compared with my own saved result. Same score: the faster one wins.
function liveResultView(){
  const me=vs.me,a=me?pct(me.s,me.t):0,b=pct(vs.s,vs.t),w=me?liveWin(me,vs):0;
  return `<section class="section"><div class="panel vsbox"><div class="vsic">⚡</div><h2>${me?T('نتيجة التحدي المباشر','Live challenge result'):T('وصلت نتيجة','You got the result of')+` <bdi>${esc(vs.n)}</bdi>`}</h2><div class="muted">${kName(vs.k)}</div>${me?duel(a,b,vs.n)+`<div class="muted ltimes"><span>⏱ <bdi dir="ltr">${clock(me.c*1000)}</bdi></span><span>⏱ <bdi dir="ltr">${clock(vs.c*1000)}</bdi></span></div><p>${w>0?T('الفوز لك! 👑','You won! 👑'):w<0?T('هالمرة ما ضبطت، جرّب تحدي ثاني.','Not this time. Try another challenge.'):T('تعادل!','It’s a tie!')}${a===b&&w?' '+T('(نفس النتيجة، والأسرع يفوز)','(same score, the faster one wins)'):''}</p>`:`<p>${T('ما لقينا نتيجتك في هالتحدي على هالجهاز. خلص اختبارك أول، وبعدها افتح الرابط مرة ثانية.','We could not find your result for this challenge on this device. Finish your quiz first, then open the link again.')}</p>`}<button class="wide" data-duel>${T('تحدي جديد','New challenge')}</button><button class="ghost wide" data-vs-no>${T('إغلاق','Close')}</button></div></section>`}
function liveWin(me,him){const a=me.s/me.t,b=him.s/him.t;return Math.abs(a-b)>1e-9?Math.sign(a-b):Math.sign(him.c-me.c)}

/* Challenges: the link carries the challenger's question ids, a first name and a score. Nothing is sent to a server. */
function readChallenge(){
  if(PAUSED){if(location.hash.startsWith('#vs=')){history.replaceState(null,'',location.pathname+location.search);setTimeout(()=>toast(T('التحديات متوقفة حاليًا.','Challenges are paused for now.')))}return false}
  const h=location.hash;if(!h.startsWith('#vs='))return false;
  try{window.history.replaceState(null,'',location.pathname);
    const x=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.slice(4).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))),I=v=>Number.isInteger(v)&&v>=0;
    if(x.L===1){
      if(typeof x.k!=='string'||!Object.hasOwn(QUIZ,x.k)||!Array.isArray(x.q)||!I(x.at)||x.at>Date.now()+36e5||typeof x.id!=='string')throw 0;
      const q=x.q.slice(0,QUIZ_LEN).map(String);if(byIds(x.k,q).length<5)throw 0;
      if(!(live&&live.id===x.id&&live.host))live={id:x.id.slice(0,20),k:x.k,q,at:x.at,n:String(x.n||'').trim().slice(0,20)||T('رفيجك','Your friend'),host:false,wait:Date.now()<x.at};
      keepLive();vs=null;quiz=null;tab='finals';return true}
    if(x.L===2){
      if(typeof x.k!=='string'||!Object.hasOwn(QUIZ,x.k)||!I(x.s)||!I(x.t)||x.t<1||x.t>QUIZ_LEN||x.s>x.t||!I(x.c)||typeof x.id!=='string')throw 0;
      const me=more().live.find(y=>y.id===x.id);
      vs={L:2,k:x.k,n:String(x.n||'').trim().slice(0,20)||T('رفيجك','Your friend'),s:x.s,t:x.t,c:x.c,me};
      quiz=null;tab='finals';if(vs.me&&liveWin(vs.me,vs)>0){award('win');save()}return true}
    if(typeof x.k!=='string'||!Object.hasOwn(QUIZ,x.k)||!Array.isArray(x.q)||!I(x.s)||!I(x.t)||x.s>x.t||x.t<1||x.t>QUIZ_LEN||(x.r&&(!I(x.m)||x.m>x.t)))throw 0;
    const q=x.q.slice(0,QUIZ_LEN).map(String);if(byIds(x.k,q).length<5)throw 0;
    vs={k:x.k,q,n:String(x.n||'').trim().slice(0,20)||T('رفيجك','Your friend'),s:x.s,t:x.t,r:!!x.r,m:x.m};
    quiz=null;tab='finals';if(vs.r&&vs.m>vs.s){award('win');save()}return true}
  catch(e){vs=null;setTimeout(()=>toast(T('رابط التحدي غير صالح أو قديم.','This challenge link is not valid any more.')),300);return false}}
// A friend gets a few of the challenger's questions and the rest are new. Small sets top up from the challenger's questions.
const VS_SHARED=5;
function vsQuestions(v){const his=shuffled(byIds(v.k,v.q)),fresh=shuffled(QUIZ[v.k].q.filter(x=>!his.includes(x))),same=his.slice(0,VS_SHARED);return[...same,...[...fresh,...his.slice(VS_SHARED)].slice(0,QUIZ_LEN-same.length)].sort((a,b)=>(b[3]||0)-(a[3]||0))}
const pct=(a,b)=>Math.round(a/b*100);
function duel(mine,his,name){return `<div class="duel"><div class="${mine>=his?'up':''}"><b>${T('أنت','You')}${mine>his?' 👑':''}</b><strong dir="ltr">${mine}%</strong></div><span>${T('ضد','vs')}</span><div class="${his>=mine?'up':''}"><b><bdi>${esc(name)}</bdi>${his>mine?' 👑':''}</b><strong dir="ltr">${his}%</strong></div></div>`}
function vsView(){
  if(vs.L===2)return liveResultView();
  if(vs.r){const a=pct(vs.m,vs.t),b=pct(vs.s,vs.t);return `<section class="section"><div class="panel vsbox"><div class="vsic">⚔️</div><h2>${T('وصل رد التحدي','Your challenge was answered')}</h2><div class="muted">${kName(vs.k)}</div>${duel(a,b,vs.n)}<p>${a>b?T('الفوز لك! 👑','You won! 👑'):a<b?T('هالمرة ما ضبطت، جرّب تحدي ثاني.','Not this time. Try another challenge.'):T('تعادل!','It’s a tie!')}</p><button class="wide" data-vs-new>${T('تحدي جديد','New challenge')}</button><button class="ghost wide" data-vs-no>${T('إغلاق','Close')}</button></div></section>`}
  return `<section class="section"><div class="panel vsbox"><div class="vsic">⚔️</div><h2>${T('تحدي من','A challenge from')} <bdi>${esc(vs.n)}</bdi></h2><div class="muted">${kName(vs.k)} · ${T(`${QUIZ_LEN} سؤال`,`${QUIZ_LEN} questions`)}</div><strong class="vspc" dir="ltr">${pct(vs.s,vs.t)}%</strong><p>${T('بعض الأسئلة نفسها والباقي مختلف. تقدر تكسرها؟','Some questions are the same, the rest are new. Can you beat it?')}</p><button class="wide" data-vs-ok>${T('اقبل التحدي','Accept')}</button><button class="ghost wide" data-vs-no>${T('مو الحين','Not now')}</button></div></section>`}
function challengeLink(){
  const s=quiz.items.filter(x=>x.pick===x.right).length,x={k:quiz.k,q:quiz.items.map(z=>qid(z.raw)),n:myName(),s,t:quiz.items.length};
  if(quiz.mode==='live')return packLink({L:2,id:quiz.live.id,k:quiz.k,n:x.n,s,t:x.t,c:quiz.secs});
  if(quiz.mode==='vs'){x.r=1;x.m=Math.min(x.t,Math.round(quiz.vs.s/quiz.vs.t*x.t))}
  return packLink(x)}
function myName(){return isOwner()?T('المالك','Owner'):(state.profile&&state.profile.name||'').trim().split(/\s+/)[0].slice(0,20)}
function packLink(x){
  let b='';for(const c of new TextEncoder().encode(JSON.stringify(x)))b+=String.fromCharCode(c);
  return SITE+'#vs='+btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function shareChallenge(){
  const url=challengeLink(),pc=pct(quiz.items.filter(x=>x.pick===x.right).length,quiz.items.length),text=quiz.mode==='live'?T(`خلصت التحدي المباشر في ${kName(quiz.k)} وجبت ${pc}%. افتح الرابط وشوف منو فاز:`,`I finished our live challenge in ${kName(quiz.k)} with ${pc}%. Open it to see who won:`):quiz.mode==='vs'?T(`رديت على تحديك في ${kName(quiz.k)} وجبت ${pc}%. شوف منو فاز:`,`I answered your challenge in ${kName(quiz.k)} with ${pc}%. See who won:`):T(`جبت ${pc}% في ${kName(quiz.k)}. تقدر تكسرها؟`,`I got ${pc}% in ${kName(quiz.k)}. Can you beat it?`);
  return sendLink(text,url)}
async function sendLink(text,url){
  if(navigator.share){try{await navigator.share({text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(text+'\n'+url);toast(T('تم نسخ الرابط، أرسله لرفيجك.','Link copied. Send it to your friend.'))}
  catch(e){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box"><p style="margin-top:0">${T('انسخ الرابط وأرسله لرفيجك:','Copy this link and send it:')}</p><textarea readonly></textarea><button data-x>${T('إغلاق','Close')}</button></div>`;m.querySelector('textarea').value=text+'\n'+url;m.querySelector('[data-x]').onclick=()=>m.remove();document.body.appendChild(m);m.querySelector('textarea').select()}}

/* Result picture, story size (1080 x 1920) */
async function drawCard(big,pc,title,l1,l2){
  const F='"IBM Plex Sans Arabic",system-ui,sans-serif';try{await Promise.race([Promise.all([400,700].map(w=>document.fonts.load(w+' 60px "IBM Plex Sans Arabic"','هدفي 90%'))),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d'),G=x.createLinearGradient(0,0,1080,1920);G.addColorStop(0,'#5b4bdb');G.addColorStop(.6,'#35289c');G.addColorStop(1,'#14756c');x.fillStyle=G;x.fillRect(0,0,1080,1920);
  x.fillStyle='#ffffff0d';for(const [a,b,r] of [[60,260,300],[1040,1660,420]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}
  x.textAlign='center';x.textBaseline='middle';
  const t=(s,y,z,w,col,dir=T('rtl','ltr'))=>{x.direction=dir;x.fillStyle=col;do{x.font=`${w} ${z}px ${F}`;z-=4}while(x.measureText(s).width>940&&z>20);x.fillText(s,540,y)};
  t(T('هدفي','Hadafi'),300,120,700,'#fff');t(title,430,56,400,'#ffffffdd');
  x.lineWidth=58;x.lineCap='round';x.strokeStyle='#ffffff26';x.beginPath();x.arc(540,880,300,0,Math.PI*2);x.stroke();
  if(pc>0){x.strokeStyle='#5ff0cb';x.beginPath();x.arc(540,880,300,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,pc/100));x.stroke()}
  x.direction='ltr';x.fillStyle='#fff';x.font=`700 ${big.length>5?122:168}px ${F}`;x.fillText(big,540,890);
  t(l1,1330,74,700,'#fff');t(l2,1440,56,400,'#ffffffdd');
  x.fillStyle='#ffffff26';x.beginPath();x.roundRect?x.roundRect(170,1590,740,130,40):x.rect(170,1590,740,130);x.fill();t('hadafikw.github.io',1657,62,700,'#fff','ltr');
  return new Promise(r=>c.toBlob(r,'image/png'))}
async function resultCard(...a){
  const blob=await drawCard(...a);if(!blob){toast(T('ما قدرنا نسوي الصورة.','Could not make the picture.'));return}
  const url=URL.createObjectURL(blob),file=new File([blob],'hadafi.png',{type:'image/png'}),can=!!(navigator.canShare&&navigator.canShare({files:[file]})),m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="box cardbox"><img alt="${T('بطاقة النتيجة','Result card')}" src="${url}"><div class="row">${can?`<button data-s>${T('مشاركة أو حفظ','Share or save')}</button>`:`<a class="fpdf" download="hadafi.png" href="${url}">${T('حفظ الصورة','Save picture')}</a>`}<button class="ghost" data-x>${T('إغلاق','Close')}</button></div></div>`;
  m.querySelector('[data-x]').onclick=()=>{m.remove();URL.revokeObjectURL(url)};
  if(can)m.querySelector('[data-s]').onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(!e||e.name!=='AbortError')toast(T('اضغط على الصورة مطوّل واحفظها.','Press and hold the picture to save it.'))}};
  document.body.appendChild(m)}

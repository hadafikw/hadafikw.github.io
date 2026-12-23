// Builds two PDFs per grade and subject from finals.js, booklet-practice.js and booklet-extra.txt:
//   pdf/finals-<grade>-<subject>.pdf (unsolved) and pdf/finals-<grade>-<subject>-solved.pdf
//   npm i playwright @fontsource/ibm-plex-sans-arabic && node tools/make-booklets.js
// FONT_DIR may point at the folder holding the font's .woff2 files.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),out=path.join(root,'pdf');
const {FINALS,mcq}=new Function(fs.readFileSync(path.join(root,'finals.js'),'utf8')+';return{FINALS,mcq}')();
const PRACTICE=require('./booklet-practice.js');
const EXTRA={};let cur;
for(const l of fs.readFileSync(path.join(__dirname,'booklet-extra.txt'),'utf8').split('\n')){
  if(!l||l[0]==='#')continue;if(l[0]==='@'){EXTRA[l.slice(1)]=cur=[];continue}
  const x=l.split(' || ');if(x.length!==2)throw Error('Bad line: '+l);cur.push(x)}
const SUB={arabic:'اللغة العربية',english:'اللغة الإنجليزية',math:'الرياضيات',science:'العلوم',social:'الاجتماعيات',islamic:'التربية الإسلامية'};
const GRADE={6:'السادس',7:'السابع',8:'الثامن',9:'التاسع'};
const fdir=process.env.FONT_DIR||path.join(root,'node_modules/@fontsource/ibm-plex-sans-arabic/files');
const face=['arabic','latin'].flatMap(s=>[400,700].map(w=>`@font-face{font-family:Plex;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(fdir,`ibm-plex-sans-arabic-${s}-${w}-normal.woff2`)).toString('base64')});${s==='arabic'?'unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC':''}}`)).join('');
const esc=s=>s.replace(/\([^()]{1,12}\)/g,m=>m.replace(/ /g,'\u00a0')).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
// Arabic maths runs right to left, so the root sign is mirrored.
const root2=s=>s.replace(/∛/g,'<sup>3</sup>√').replace(/√/g,'<i class="rt">√</i>');
const lines=(q,a,sub)=>/أربعة أبيات/.test(q)?4:/\(أ\)/.test(q)?(q.match(/\([أبجد]\)/g)||[]).length:/^(Write a|اكتب (في|فقرتين|ستة أسطر|ثلاث فقرات))/.test(q)?9:/passage/.test(q)?1:sub==='math'?4:a.length>110?4:a.length>45?3:sub==='arabic'||sub==='english'||a.length>25?2:1;
const opts=o=>`<div class="o${o.some(x=>x[1].length>34)?' o1':''}">${o.map(x=>`<span><b>${x[0]})</b> ${root2(esc(x[1]))}</span>`).join('')}</div>`;
function html(g,sub,solved){
  const src=FINALS[g+sub],pr=PRACTICE[g+sub]||{},used=new Set();
  const d={n:src.n,q:src.q.map(x=>{const y=(pr.q||[]).find(y=>x[0].startsWith(y[0]));if(!y)return x;used.add(y);return[y[1],y[2],x[2]]})};
  for(const y of pr.q||[])if(!used.has(y))throw Error('No question starts with: '+y[0]+' ('+g+sub+')');
  if(pr.p)d.q.sort((a,b)=>/passage/.test(b[0])-/passage/.test(a[0]));
  d.q.push(...EXTRA[g+sub]);
  const dir=sub==='english'?'ltr':'rtl';
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>مذكرة ${SUB[sub]} - الصف ${GRADE[g]}</title><style>${face}
*{box-sizing:border-box}body{margin:0;font:400 12.5pt/1.65 Plex,sans-serif;color:#14213d}
header{background:#5b4bdb;color:#fff;border-radius:14px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center}h1{font-size:19pt;margin:0;line-height:1.4}header p{margin:0;font-size:11pt}
.me{display:flex;gap:22px;margin:16px 0 8px}.me span{flex:1;border-bottom:1px solid #9aa8bf;padding-bottom:3px}.me span:last-child{flex:.7}
.tip{background:#eeecff;border-radius:10px;padding:8px 14px;font-size:10.5pt;margin-bottom:6px}
.pas{border:1px solid #cfd6e4;border-radius:10px;padding:10px 14px;margin:10px 0 4px}.q{break-inside:avoid;padding:11px 0 4px}.h{display:flex;gap:10px;align-items:flex-start}.n{flex:none;background:#5b4bdb;color:#fff;width:27px;height:27px;border-radius:50%;text-align:center;line-height:27px;font-weight:700;font-size:11pt}.t{flex:1;font-weight:700}.c{flex:none;font-size:9pt;color:#5b6780;padding-top:4px}
.l{border-bottom:1px dotted #8a97ad;height:28px}
.a{margin:7px 37px 2px 0;background:#e9f8f2;border-inline-start:4px solid #1f9d76;border-radius:8px;padding:6px 12px}h2{font-size:14pt;color:#5b4bdb;margin:16px 0 0;break-after:avoid}
.o{display:grid;grid-template-columns:1fr 1fr;gap:3px 24px;margin:5px 37px 3px;font-weight:400}.o1{grid-template-columns:1fr}.o b{color:#5b4bdb}.rt{display:inline-block;transform:scaleX(-1);font-style:normal}sup{font-size:.6em}.note{font-size:9.5pt;color:#5b6780;margin:6px 0 0;break-inside:avoid}</style>
<header><div><h1>مذكرة الفاينل: ${SUB[sub]}</h1><p>الصف ${GRADE[g]} · الفصل الدراسي الأول · بدون الوحدة الأولى · ${solved?'نسخة محلولة':'نسخة غير محلولة'}</p></div><h1>هدفي</h1></header>
${solved?'<div class="tip" style="margin-top:14px">كل سؤال تحته إجابته. جرّب تحل النسخة غير المحلولة أول، وبعدها صحّح لنفسك من هنا.</div>':`<div class="me"><span>الاسم:</span><span>التاريخ:</span><span>النتيجة: &emsp;&emsp; من ${d.q.length}</span></div>
<div class="tip">حل الأسئلة لحالك، وحط دائرة على الخيار الصحيح في أسئلة الاختيار، وبعدها صحّح من النسخة المحلولة وحط درجة لكل سؤال صحيح.</div>`}
<p class="note">التكرار محسوب من ${d.n} اختبارات رسمية على المنهج الجديد (2025 و2026)، ويشمل السؤال نفسه أو فكرته بصيغة أو أرقام ثانية، وبعض الجمل والقطع كُتبت للتدريب. الأسئلة الإضافية كُتبت للتدريب على دروس الوحدات نفسها ولم يُحسب تكرارها.${sub==='arabic'?' الدروس حسب كتاب 2026/2027، وأغلب الاختبارات المحسوبة من الكتاب السابق.':''} هذه المذكرة للمراجعة وليست توقعًا للاختبار، ولا تغني عن الكتاب المدرسي.</p>
<h2>أكثر الأسئلة تكرارًا</h2>${pr.p?`<p class="pas" dir="ltr">${esc(pr.p)}</p>`:''}
${d.q.map((x,i)=>{const m=mcq(x[0],x[1]);if(m&&m.o.length!==4&&m.o[0][1]!=='صح')throw Error('Not four options: '+x[0]);if(!m&&/ \/ |\(صح أم|\([^()]+ – [^()]+\)$/.test(x[0])&&!/^(صل|صن)/.test(x[0]))throw Error('Options do not match the answer: '+x[0]);const q=m?m.q:x[0],a=m?m.a:x[1];return `${i===src.q.length?'<h2>أسئلة إضافية للتدريب</h2>':''}<div class="q"><div class="h"><span class="n">${i+1}</span><span class="t" dir="${dir}">${root2(esc(q))}</span>${x[2]?`<span class="c">تكرر في ${x[2]} من ${d.n}</span>`:''}</div>${m?opts(m.o).replace('<div','<div dir="'+dir+'"'):''}${solved?`<div class="a" dir="${dir}">${root2(esc(a))}</div>`:'<div class="l"></div>'.repeat(m?(/لماذا|السبب/.test(q)?2:0):lines(x[0],x[1],sub))}</div>`}).join('')}</html>`}
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(),p=await b.newPage();
  for(const g of [6,7,8,9])for(const sub in SUB)for(const solved of [false,true]){await p.setContent(html(g,sub,solved));await p.evaluate(()=>document.fonts.ready);
    await p.pdf({path:path.join(out,`finals-${g}-${sub}${solved?'-solved':''}.pdf`),format:'A4',printBackground:true,margin:{top:'12mm',bottom:'13mm',left:'14mm',right:'14mm'},displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="width:100%;text-align:center;font-size:9px;color:#5b6780"><span class="pageNumber"></span> / <span class="totalPages"></span></div>'})}
  await b.close()})();

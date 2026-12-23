// Builds quiz.js (the electronic quiz in the finals tab) from the choice questions in finals.js,
// booklet-practice.js, booklet-extra.txt and quiz-extra.txt. Run: node tools/make-quiz.js
// Each item is [question, options with the right one first, note or 0, 1 if the passage is needed].
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {FINALS,mcq}=new Function(read('finals.js')+';return{FINALS,mcq}')(),PRACTICE=require('./booklet-practice.js');
const out={};
const sets=f=>{const o={};let c;for(const l of read(f).split('\n')){if(!l||l[0]==='#')continue;if(l[0]==='@'){o[c=l.slice(1)]=[];continue}const x=l.split(' || ');if(x.length!==2)throw Error('Bad line: '+l);o[c].push(x)}return o};
const extra=sets('tools/booklet-extra.txt'),quiz=sets('tools/quiz-extra.txt');
for(const k in FINALS){
  const items=[],seen=new Set(),pr=PRACTICE[k]||{};
  const add=(q,o,note,p)=>{q=q.replace(/ مع السبب(?=:)/,'').replace(/ ?ولماذا؟/,m=>'').replace(/أجمل$/,'أجمل؟');if(seen.has(q)&&!/^الجملة/.test(q))return;seen.add(q);
    if(!(o.length===4||o[0]==='صح'||o[0]==='خطأ')||new Set(o).size!==o.length)throw Error('Bad options: '+q);
    items.push(p?[q,o,note||0,1]:note?[q,o,note]:[q,o])};
  for(const [q,a] of quiz[k]||[]){
    if(/^(صح|خطأ)/.test(a)){const r=a.startsWith('صح')?'صح':'خطأ';add(q,[r,r==='صح'?'خطأ':'صح'],a.includes(': ')?a.slice(a.indexOf(': ')+2):0)}
    else add(q,a.split(' | '),0)}
  for(const [q,a] of [...FINALS[k].q,...(pr.q||[]).map(x=>[x[1],x[2]]),...(extra[k]||[])]){
    const m=mcq(q,a);if(!m)continue;
    const L=(m.a.match(/^\(?([أ-يa-d])\)/)||[])[1],i=m.o.findIndex(x=>x[0]===L);if(i<0)throw Error('No answer: '+q);
    const right=m.o[i][1],o=[right,...m.o.filter((_,j)=>j!==i).map(x=>x[1])];
    let note=m.a.replace(/^\(?[أ-يa-d]\)،? ?/,'');if(note.startsWith(right))note=note.slice(right.length).replace(/^[.،] */,'').trim();
    note=note.replace(/^\((.*)\)$/,'$1');if(note.length<9)note='';
    add(m.q,o,note,/passage/i.test(q))}
  if(items.length<20)throw Error(k+' has only '+items.length);
  out[k]={...(pr.p?{p:pr.p}:{}),q:items}}
fs.writeFileSync(path.join(root,'quiz.js'),'// Built by tools/make-quiz.js. Do not edit by hand.\nconst QUIZ={\n'+Object.keys(out).map(k=>JSON.stringify(k)+':'+JSON.stringify(out[k])).join(',\n')+'\n};\n');
console.log(Object.keys(out).map(k=>k+' '+out[k].q.length).join(', '));

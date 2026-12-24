// Read-aloud (device voices, nothing is sent anywhere) and the poem of the day.
// Loaded before the main script and uses its helpers (T, esc, dayN, dayStr).

/* Read aloud */
let SAY=[],sayOn=null;
const SAY_ENABLED=false; // read-aloud is paused for now: set to true to bring the buttons back
const canSay=()=>SAY_ENABLED&&'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined';
// parts: strings to read one after another. Returns the button; the text is kept aside until the next screen is drawn.
function sayBtn(parts,label,cls=''){if(!canSay())return '';SAY.push(parts.filter(Boolean));return `<button type="button" class="say ${cls}" data-say="${SAY.length-1}" data-label="${esc(label||T('اقرأ','Read'))}">🔊 ${esc(label||T('اقرأ','Read'))}</button>`}
function sayText(s,ar){
  const W=ar?{times:' ضرب ',div:' قسمة ',eq:' يساوي ',plus:' زائد ',minus:' ناقص ',sq:' تربيع ',cube:' تكعيب ',root:' الجذر التربيعي لـ ',pc:' بالمئة ',blank:' فراغ ',deg:' درجة ',pos:' موجب ',neg:' سالب ',to:' يعطي '}:{times:' times ',div:' divided by ',eq:' equals ',plus:' plus ',minus:' minus ',sq:' squared ',cube:' cubed ',root:' the square root of ',pc:' percent ',blank:' blank ',deg:' degrees ',pos:' plus ',neg:' minus ',to:' gives '};
  return String(s)
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])/g,(m,n,c)=>' '+[...n].map(d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)).join('')+(c==='⁺'?W.pos:W.neg))
    .replace(/[₀-₉]/g,d=>' '+(d.charCodeAt(0)-0x2080)+' ').replace(/²/g,W.sq).replace(/³/g,W.cube).replace(/√/g,W.root).replace(/×/g,W.times).replace(/÷/g,W.div).replace(/=/g,W.eq).replace(/\+/g,W.plus).replace(/−/g,W.minus).replace(/[→←]/g,W.to).replace(/%|٪/g,W.pc).replace(/°/g,W.deg).replace(/_{2,}|\.{4,}|…{2,}/g,W.blank).replace(/[«»"✓✕✔⚠️💡📌]/gu,' ').replace(/\s+/g,' ').trim()}
// Splits a text into pieces by language, so English words inside Arabic get an English voice, and keeps pieces short (long ones stop half way on some phones).
function sayPieces(text){
  const ar=/[ء-ي]/.test(text),out=[];
  const add=(s,isAr)=>{s=sayText(s,isAr);if(!/[0-9A-Za-zء-ي٠-٩]/.test(s))return;for(const c of s.match(/[^.!?؟؛:\n]{1,180}(?:[.!?؟؛:\n]+|\s|$)|\S{1,180}/g)||[s])if(c.trim())out.push({t:c.trim(),lang:isAr?'ar-SA':'en-US'})};
  if(!ar){add(text,false);return out}
  let last=0;for(const m of text.matchAll(/[A-Za-z][A-Za-z0-9'’₀-₉⁰-⁹⁺⁻ ,\-]*[A-Za-z0-9'’₀-₉⁺⁻]|[A-Za-z][₀-₉⁺⁻]*/g)){add(text.slice(last,m.index),true);add(m[0],false);last=m.index+m[0].length}
  add(text.slice(last),true);return out}
function sayStop(){if(!canSay())return;const b=sayOn;sayOn=null;speechSynthesis.cancel();if(b){b.classList.remove('on');b.textContent='🔊 '+b.dataset.label}}
function sayStart(btn){
  if(sayOn===btn){sayStop();return}
  sayStop();const list=(SAY[+btn.dataset.say]||[]).flatMap(sayPieces);if(!list.length)return;
  sayOn=btn;btn.classList.add('on');btn.textContent='⏹ '+T('إيقاف','Stop');
  const voices=speechSynthesis.getVoices();
  list.forEach((p,i)=>{const u=new SpeechSynthesisUtterance(p.t),v=voices.find(v=>v.lang.replace('_','-')===p.lang)||voices.find(v=>v.lang.slice(0,2)===p.lang.slice(0,2));u.lang=p.lang;if(v)u.voice=v;u.rate=.9;
    if(i===list.length-1)u.onend=()=>{if(sayOn===btn)sayStop()};speechSynthesis.speak(u)})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-say]');if(b){e.preventDefault();sayStart(b)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)sayStop()});
window.addEventListener('pagehide',sayStop);

/* Poem of the day: [lines (each [first half, second half]), poet]. "منسوب" marks an attribution that is not certain. */
const POEMS=[
[[['تعلَّمْ فليس المرءُ يُولَدُ عالمًا','وليس أخو علمٍ كمن هو جاهلُ'],['وإنَّ كبيرَ القومِ لا علمَ عندَهُ','صغيرٌ إذا التفَّتْ عليهِ الجحافلُ'],['وإنَّ صغيرَ القومِ إن كان عالمًا','كبيرٌ إذا رُدَّتْ إليهِ المحافلُ']],'يُنسب للإمام الشافعي'],
[[['أخي لن تنالَ العلمَ إلا بستةٍ','سأنبيكَ عن تفصيلِها ببيانِ'],['ذكاءٌ وحرصٌ واجتهادٌ وبُلغةٌ','وصحبةُ أستاذٍ وطولُ زمانِ']],'يُنسب للإمام الشافعي'],
[[['قُمْ للمعلّمِ وَفِّهِ التبجيلا','كادَ المعلّمُ أن يكونَ رسولا'],['أعلِمتَ أشرفَ أو أجلَّ من الذي','يبني ويُنشئُ أنفسًا وعقولا']],'أحمد شوقي'],
[[['اصبرْ على مُرِّ الجفا من معلّمٍ','فإنَّ رسوبَ العلمِ في نَفَراتِهِ'],['ومَن لم يذُقْ مُرَّ التعلّمِ ساعةً','تجرَّعَ ذلَّ الجهلِ طولَ حياتِهِ']],'الإمام الشافعي'],
[[['بقدرِ الكدِّ تُكتسَبُ المعالي','ومَن طلبَ العُلا سهِرَ الليالي'],['ومَن رامَ العُلا من غيرِ كدٍّ','أضاعَ العمرَ في طلبِ المُحالِ']],'يُنسب للإمام الشافعي'],
[[['شكوتُ إلى وكيعٍ سوءَ حفظي','فأرشدَني إلى تركِ المعاصي'],['وأخبرَني بأنَّ العلمَ نورٌ','ونورُ اللهِ لا يُهدى لعاصي']],'يُنسب للإمام الشافعي'],
[[['بالعلمِ والمالِ يبني الناسُ مُلكَهمُ','لم يُبنَ مُلكٌ على جهلٍ وإقلالِ']],'أحمد شوقي'],
[[['ما الفخرُ إلا لأهلِ العلمِ إنَّهمُ','على الهُدى لمَن استهدى أدلّاءُ'],['وقَدْرُ كلِّ امرئٍ ما كانَ يُحسنُهُ','والجاهلونَ لأهلِ العلمِ أعداءُ'],['ففُزْ بعلمٍ تعِشْ حيًّا بهِ أبدًا','الناسُ موتى وأهلُ العلمِ أحياءُ']],'يُنسب للإمام علي بن أبي طالب'],
[[['لا تحسبَنَّ العلمَ ينفعُ وحدَهُ','ما لم يُتوَّجْ ربُّهُ بخَلاقِ']],'حافظ إبراهيم'],
[[['العلمُ يجلو العمى عن قلبِ صاحبِهِ','كما يُجلّي سوادَ الظلمةِ القمرُ']],'يُنسب لسابق البربري'],
[[['أعزُّ مكانٍ في الدُّنى سرجُ سابحٍ','وخيرُ جليسٍ في الزمانِ كتابُ']],'المتنبي'],
[[['تغرَّبْ عن الأوطانِ في طلبِ العُلا','وسافرْ ففي الأسفارِ خمسُ فوائدِ'],['تفرُّجُ همٍّ واكتسابُ معيشةٍ','وعلمٌ وآدابٌ وصحبةُ ماجدِ']],'يُنسب للإمام الشافعي'],
[[['علمي معي حيثما يمَّمتُ ينفعُني','قلبي وعاءٌ لهُ لا بطنُ صندوقِ'],['إن كنتُ في البيتِ كانَ العلمُ فيهِ معي','أو كنتُ في السوقِ كانَ العلمُ في السوقِ']],'يُنسب للإمام الشافعي'],
[[['كلَّما أدَّبني الدهـ','ـرُ أراني نقصَ عقلي'],['وإذا ما ازددتُ علمًا','زادني علمًا بجهلي']],'يُنسب للإمام الشافعي'],
[[['العلمُ يرفعُ بيتًا لا عمادَ لهُ','والجهلُ يهدمُ بيتَ العزِّ والشرفِ']],'من الشعر المأثور'],
[[['الأمُّ مدرسةٌ إذا أعددتَها','أعددتَ شعبًا طيّبَ الأعراقِ']],'حافظ إبراهيم']];
function poemCard(){
  const [lines,by]=POEMS[((dayN(dayStr())%POEMS.length)+POEMS.length)%POEMS.length],plain=lines.map(l=>l.join(' ، ').replace(/ـ ، ـ/,''));
  return `<section class="panel section poem" dir="rtl" lang="ar"><h2>📜 ${T('قصيدة اليوم','Poem of the day')}</h2>${lines.map(l=>`<p><span>${l[0]}</span><span>${l[1]}</span></p>`).join('')}<div class="by">— ${by}</div>${sayBtn([...plain,by],T('اسمع القصيدة','Listen'),'secondary wide')}</section>`}

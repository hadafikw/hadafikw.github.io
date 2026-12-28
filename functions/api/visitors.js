// Visitor counter for the owner panel (Cloudflare Pages Function + D1 database "hadafikw-visitors").
// Stored per device: a random id, first and last visit, number of visits, and the name and grade once the student was told they are shared.
// The id is also kept in a cookie, so a cleared page storage does not make a new person or lift a block. Grades are never sent. Reading and deleting need the owner's token; only its hash is kept, in the OWNER_VIEW secret, not in this public code.
const DAY=864e5,KW=3*36e5,MAX_NEW_A_DAY=3000,LIST=500;
const json=(x,status=200,more={})=>new Response(JSON.stringify(x),{status,headers:{...more,'content-type':'application/json','cache-control':'no-store','x-robots-tag':'noindex'}});
const text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g,'').trim().slice(0,n):'';
const midnight=now=>Math.floor((now+KW)/DAY)*DAY-KW; // start of today in Kuwait
async function owner(request,env){
  const t=request.headers.get('x-owner')||'';if(!env.OWNER_VIEW||!/^[0-9a-f]{64}$/.test(t))return false;
  const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('');
  return h===env.OWNER_VIEW}
export async function onRequestPost({request,env}){
  if(request.headers.get('origin')!==new URL(request.url).origin)return json({ok:false},403);
  const raw=await request.text();if(raw.length>600)return json({ok:false},413);
  let x;try{x=JSON.parse(raw)}catch(e){return json({ok:false},400)}
  if(!x||typeof x.id!=='string'||!/^[0-9a-f]{32}$/.test(x.id))return json({ok:false},400);
  const now=Date.now(),name=text(x.name,40),grade=text(x.grade,40),add=x.again?0:1,find=id=>env.DB.prepare('SELECT id,banned FROM visitors WHERE id=?').bind(id).first();
  const c=/(?:^|;\s*)hv=([0-9a-f]{32})(?:;|$)/.exec(request.headers.get('cookie')||''),known=c&&c[1]!==x.id?await find(c[1]):null,mine=await find(x.id),old=known&&(known.banned||!mine)?known:mine,id=old?old.id:x.id;
  const keep={'set-cookie':`hv=${id}; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax`};
  if(old&&old.banned)return json({ok:true,id,banned:true},200,keep);
  if(x.check===true)return json({ok:true,id,banned:false},200,keep);
  if(!old){const n=await env.DB.prepare('SELECT COUNT(*) AS n FROM visitors WHERE first>=?').bind(midnight(now)).first();if(n.n>=MAX_NEW_A_DAY)return json({ok:false},429)}
  await env.DB.prepare("INSERT INTO visitors(id,name,grade,first,last,visits) VALUES(?1,?2,?3,?4,?4,1) ON CONFLICT(id) DO UPDATE SET last=?4,visits=visits+?5,name=CASE WHEN ?2='' THEN name ELSE ?2 END,grade=CASE WHEN ?2='' THEN grade ELSE ?3 END").bind(id,name,name?grade:'',now,add).run();
  return json({ok:true,id,banned:false},200,keep)}
export async function onRequestGet({request,env}){
  if(!await owner(request,env))return json({ok:false},401);
  const m=midnight(Date.now());
  const s=await env.DB.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(last>=?1),0) AS today,COALESCE(SUM(first>=?1),0) AS fresh,COALESCE(SUM(visits),0) AS visits,COALESCE(SUM(name<>'' AND banned=0),0) AS named,COALESCE(SUM(banned>0),0) AS blocked,MIN(first) AS since FROM visitors").bind(m).first();
  const l=await env.DB.prepare("SELECT id,name,grade,first,last,visits FROM visitors WHERE name<>'' AND banned=0 ORDER BY last DESC LIMIT ?").bind(LIST).all();
  const k=await env.DB.prepare('SELECT id,name,grade,banned FROM visitors WHERE banned>0 ORDER BY banned DESC LIMIT ?').bind(LIST).all();
  return json({ok:true,...s,list:l.results,banned:k.results})}
// Blocks a person, or lets them back in.
export async function onRequestPut({request,env}){
  if(!await owner(request,env))return json({ok:false},401);
  let x;try{x=JSON.parse((await request.text()).slice(0,300))}catch(e){return json({ok:false},400)}
  if(!x||typeof x.id!=='string'||!/^[0-9a-f]{32}$/.test(x.id)||typeof x.banned!=='boolean')return json({ok:false},400);
  const r=await env.DB.prepare('UPDATE visitors SET banned=? WHERE id=?').bind(x.banned?Date.now():0,x.id).run();return r.meta.changes?json({ok:true}):json({ok:false},404)}
// Takes the name off the list. The visit stays counted.
export async function onRequestDelete({request,env}){
  if(!await owner(request,env))return json({ok:false},401);
  const id=new URL(request.url).searchParams.get('id')||'';if(!/^[0-9a-f]{32}$/.test(id))return json({ok:false},400);
  await env.DB.prepare("UPDATE visitors SET name='',grade='' WHERE id=? AND banned=0").bind(id).run();return json({ok:true})}

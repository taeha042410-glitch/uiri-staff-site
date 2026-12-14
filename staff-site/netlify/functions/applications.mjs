import { getStore } from '@netlify/blobs';
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';

const STORE = 'uiri-staff-applications';
const KEY = 'applications.json';
const json = (data, status=200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' } });
const secret = () => process.env.SESSION_SECRET;
function sign(value){ return createHmac('sha256', secret()).update(value).digest('base64url'); }
function makeToken(){ const payload=Buffer.from(JSON.stringify({exp:Date.now()+8*60*60*1000,nonce:randomUUID()})).toString('base64url');return payload+'.'+sign(payload); }
function validToken(req){try{const raw=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');const [payload,sig]=raw.split('.');if(!payload||!sig)return false;const expected=sign(payload);const a=Buffer.from(sig),b=Buffer.from(expected);if(a.length!==b.length||!timingSafeEqual(a,b))return false;return JSON.parse(Buffer.from(payload,'base64url').toString()).exp>Date.now()}catch{return false}}
async function readAll(){const store=getStore(STORE);return await store.get(KEY,{type:'json'})||[]}
async function writeAll(rows){const store=getStore(STORE);await store.setJSON(KEY,rows)}
export default async (req) => {
  if(req.method!=='POST') return json({error:'허용되지 않은 요청입니다.'},405);
  if(!secret()||!process.env.ADMIN_PASSCODE) return json({error:'서버 환경변수 설정이 필요합니다. Netlify 설정을 확인해 주세요.'},503);
  let body;try{body=await req.json()}catch{return json({error:'요청 형식이 올바르지 않습니다.'},400)}
  const action=body.action;
  try{
    if(action==='submit'){
      const a=body.application||{};const required=['nickname','age','gender','joinedAt','activity','hasExp'];
      if(required.some(k=>!String(a[k]||'').trim())||!Array.isArray(a.roles)||!a.roles.length)return json({error:'필수 항목과 지원 분야를 모두 입력해 주세요.'},400);
      const allowed=['디자이너','행정','보안','안내','뉴관','홍보','내전'];if(a.roles.some(r=>!allowed.includes(r)))return json({error:'지원 분야 값이 올바르지 않습니다.'},400);
      const row={id:randomUUID(),nickname:String(a.nickname).slice(0,60),age:String(a.age).slice(0,3),gender:String(a.gender).slice(0,30),joinedAt:String(a.joinedAt).slice(0,120),activity:String(a.activity).slice(0,160),hasExp:String(a.hasExp).slice(0,50),expPeriod:String(a.expPeriod||'').slice(0,120),expDetail:String(a.expDetail||'').slice(0,200),roles:a.roles,motive:String(a.motive||'').slice(0,2000),status:'검토중',createdAt:new Date().toISOString()};
      const rows=await readAll();rows.push(row);await writeAll(rows);
      if(process.env.DISCORD_WEBHOOK_URL){try{await fetch(process.env.DISCORD_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({embeds:[{title:'새 관리자 지원서 접수',color:5793266,description:`**${row.nickname}** 님이 지원서를 제출했습니다.`,fields:[{name:'나이 / 성별',value:`${row.age}세 / ${row.gender}`,inline:true},{name:'지원 분야',value:row.roles.join(', ')},{name:'활동 시간',value:row.activity}],timestamp:row.createdAt}]})})}catch(e){console.error('Discord webhook failed',e)}}
      return json({ok:true,id:row.id},201);
    }
    if(action==='login'){
      if(typeof body.passcode!=='string'||body.passcode!==process.env.ADMIN_PASSCODE)return json({error:'비밀번호가 올바르지 않습니다.'},401);
      return json({ok:true,token:makeToken()});
    }
    if(!validToken(req))return json({error:'관리자 인증이 만료되었거나 유효하지 않습니다. 다시 로그인해 주세요.'},401);
    if(action==='list')return json({ok:true,applications:await readAll()});
    if(action==='status'){
      const allowed=['검토중','합격','보류','불합격'];if(!allowed.includes(body.status))return json({error:'상태 값이 올바르지 않습니다.'},400);
      const rows=await readAll();const row=rows.find(x=>x.id===body.id);if(!row)return json({error:'지원서를 찾을 수 없습니다.'},404);row.status=body.status;await writeAll(rows);return json({ok:true});
    }
    if(action==='delete'){
      const rows=await readAll();const next=rows.filter(x=>x.id!==body.id);if(next.length===rows.length)return json({error:'지원서를 찾을 수 없습니다.'},404);await writeAll(next);return json({ok:true});
    }
    return json({error:'알 수 없는 요청입니다.'},400);
  }catch(error){console.error(error);return json({error:'서버 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'},500)}
};

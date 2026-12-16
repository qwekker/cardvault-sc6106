import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { applyAction, seedState, type Action, type State } from '@/lib/domain';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){
 const user=await getChatGPTUser();if(!user)return json({error:'请先登录'},401);
 try{
  const db=env.DB!;await db.prepare('INSERT OR IGNORE INTO workspaces (id,data,revision) VALUES (?,?,0)').bind(user.userId,JSON.stringify(seedState())).run();
  const row=await db.prepare('SELECT data,revision FROM workspaces WHERE id=?').bind(user.userId).first<{data:string;revision:number}>();
  return json({state:JSON.parse(row!.data),revision:row!.revision});
 }catch{return json({error:'暂时无法读取演示数据，请重试'},503);}
}
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'请先登录'},401);
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'请求来源无效'},403);
 try{
  const bodyText=await request.text();if(bodyText.length>100000)return json({error:'请求内容过大'},413);
  const body=JSON.parse(bodyText) as {action:Action;revision:number};if(!Number.isInteger(body.revision)||!body.action)return json({error:'请求格式无效'},400);
  const row=await env.DB!.prepare('SELECT data,revision FROM workspaces WHERE id=?').bind(user.userId).first<{data:string;revision:number}>();
  if(!row)return json({error:'请先加载工作区'},404);if(row.revision!==body.revision)return json({error:'数据已更新，请刷新后重试'},409);
  if(body.action.type==='deposit') {const c=body.action.card as Record<string,unknown>;for(const key of ['front','back'])if(c?.[key]&&!String(c[key]).startsWith(`/api/media/${user.userId}/`))return json({error:'图片不属于当前工作区'},403);}
  const state=applyAction(JSON.parse(row.data) as State,body.action);const data=JSON.stringify(state);if(data.length>1500000)return json({error:'演示工作区容量已满，请导出数据'},413);
  const result=await env.DB!.prepare('UPDATE workspaces SET data=?,revision=revision+1 WHERE id=? AND revision=?').bind(data,user.userId,body.revision).run();
  if(result.meta.changes!==1)return json({error:'另一项操作已更新数据，请刷新后重试'},409);
  return json({state,revision:body.revision+1});
 }catch(error){return json({error:error instanceof Error?error.message:'操作失败，请重试'},400);}
}

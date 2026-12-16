import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../../../chatgpt-auth';
export async function GET(_:Request,{params}:{params:Promise<{owner:string;file:string}>}){
 const user=await getChatGPTUser();const {owner,file}=await params;if(!user||user.userId!==owner||!/^[-a-zA-Z0-9.]+$/.test(file))return new Response('Not found',{status:404});
 const object=await env.BUCKET!.get(`${owner}/${file}`);if(!object)return new Response('Not found',{status:404});
 return new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=3600'}});
}

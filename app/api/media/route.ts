import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'请先登录'},{status:401});
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return Response.json({error:'请求来源无效'},{status:403});
 if(Number(request.headers.get('content-length')||0)>4500000)return Response.json({error:'图片不能超过 4 MB'},{status:413});
 try{const data=await request.formData(),file=data.get('file');if(!(file instanceof File)||file.size>4*1024*1024||file.size<12)return Response.json({error:'请选择 4 MB 以内的 JPG、PNG 或 WebP 图片'},{status:400});
 const bytes=new Uint8Array(await file.arrayBuffer());let ext='';
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)ext='jpg';else if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)ext='png';else if(String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')ext='webp';
 if(!ext)return Response.json({error:'图片格式无效'},{status:400});const name=`${crypto.randomUUID()}.${ext}`;await env.BUCKET!.put(`${user.userId}/${name}`,bytes,{httpMetadata:{contentType:ext==='jpg'?'image/jpeg':`image/${ext}`}});return Response.json({url:`/api/media/${user.userId}/${name}`});
 }catch{return Response.json({error:'图片上传失败，请重试'},{status:500});}
}

export type CardMetadata = {name:string; grader:string; grade:string; certificate:string; category:'pokemon'|'sports'|'other'; year:string};
export type ChainConfig = {registry:string; marketplace:string};
export const isTestChain = (id:number) => [11155111,31337,1337].includes(id);
export const networkLabel = (id:number) => id===11155111?'Sepolia':id?`Local ${id}`:'未连接';
export const shortAddress = (s:string) => s?`${s.slice(0,6)}…${s.slice(-4)}`:'—';
export const stateLabels = ['未登记','寄存中','在售','申请提卡','已出库','待交付'];
export function encodeMetadata(meta:CardMetadata){
 if(!meta.name.trim()||!meta.grade.trim())throw new Error('请填写卡片名称和评级');
 const uri='data:application/json,'+encodeURIComponent(JSON.stringify(meta));
 if(new TextEncoder().encode(uri).length>512)throw new Error('卡片信息过长，请缩短名称；链上元数据限制为 512 字节');
 return uri;
}
export function decodeMetadata(uri:string,id:number):CardMetadata{
 const fallback:CardMetadata={name:`寄存凭证 #${id}`,grader:'—',grade:'—',certificate:'—',category:'pokemon',year:''};
 if(!uri.startsWith('data:application/json,')||uri.length>2048)return fallback;
 try{const v=JSON.parse(decodeURIComponent(uri.slice(22)));for(const k of ['name','grader','grade','certificate','year'] as const)if(typeof v[k]==='string')fallback[k]=v[k].slice(0,100);if(v.category==='sports'||v.category==='other')fallback.category=v.category;}catch{/* Untrusted metadata falls back to token identity. */}
 return fallback;
}

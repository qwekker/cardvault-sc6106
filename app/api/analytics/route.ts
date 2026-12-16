import {env} from 'cloudflare:workers';
import {JsonRpcProvider} from 'ethers';
import manifest from '../../../public/deployments/v3.json';
import registry from '../../../public/contracts/CardRegistryV3.json';
import marketplace from '../../../public/contracts/CardMarketplaceV3.json';
import {scopeOf,syncIndex,type Manifest} from '../../../lib/indexer';
import {d1IndexStore} from '../../../lib/analytics-store';
export const dynamic='force-dynamic';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){
 if(manifest.status!=='deployed')return json({status:'awaiting-v3-deployment'});
 try{const snapshot=await d1IndexStore(env.DB!).read(scopeOf(manifest));return json(snapshot||{status:'awaiting-index-sync'});}catch{return json({error:'Analytics store unavailable'},503);}
}
export async function POST(request:Request){
 // Only server-pinned Sepolia contracts are indexed; callers cannot inject prices, RPC URLs or addresses.
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
 if(manifest.status!=='deployed'||manifest.chainId!==11155111)return json({status:'awaiting-v3-deployment'});
 const p=new JsonRpcProvider('https://ethereum-sepolia-rpc.publicnode.com',11155111,{cacheTimeout:-1});
 try{const store=d1IndexStore(env.DB!),last=await store.read(scopeOf(manifest));if(last&&Date.now()-Date.parse(last.updatedAt)<15000)return json(last);return json(await syncIndex(p,manifest as Manifest,{registry:registry.abi,marketplace:marketplace.abi},store));}catch{return json({error:'Sync unavailable; no new data committed'},503);}finally{p.destroy();}
}

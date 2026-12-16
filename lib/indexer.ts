import {Contract,JsonRpcProvider,Interface,type InterfaceAbi} from 'ethers';
import {decodeV3} from './v3.ts';
import type {IndexSnapshot,Sale} from './analytics.ts';
export type Manifest={version:number;chainId:number;registry:string;marketplace:string;deploymentBlock:number;status:string};
export interface IndexStore {read(scope:string):Promise<IndexSnapshot|null>;write(scope:string,snapshot:IndexSnapshot,events:Sale[]):Promise<void>;}
export const scopeOf=(m:Manifest)=>`${m.chainId}:${m.registry.toLowerCase()}:${m.marketplace.toLowerCase()}`;
/** One bounded, replayable chunk. Rebuild on checkpoint mismatch; never accept client-supplied sales. */
export async function syncIndex(provider:JsonRpcProvider,manifest:Manifest,abis:{registry:InterfaceAbi;marketplace:InterfaceAbi},store:IndexStore,confirmations=12,chunk=1000){
 if(manifest.version!==3||manifest.status!=='deployed'||manifest.chainId!==Number((await provider.getNetwork()).chainId))throw new Error('No verified V3 deployment configured');
 if(!Number.isInteger(manifest.deploymentBlock)||manifest.deploymentBlock<0)throw new Error('Invalid deployment block');
 const scope=scopeOf(manifest),head=await provider.getBlockNumber(),safe=Math.max(0,head-confirmations);let previous=await store.read(scope);
 if(previous){const checkpoint=await provider.getBlock(previous.indexedBlock);if(!checkpoint||checkpoint.hash!==previous.blockHash)previous=null;}
 const from=previous?previous.indexedBlock+1:manifest.deploymentBlock;
 if(safe<manifest.deploymentBlock)throw new Error('Waiting for confirmations');
 if(from>safe&&previous)return previous;
 const end=Math.min(safe,from+chunk-1),block=await provider.getBlock(end);if(!block?.hash)throw new Error('Block unavailable');
 const r=new Contract(manifest.registry,abis.registry,provider),m=new Contract(manifest.marketplace,abis.marketplace,provider),opts={blockTag:end};
 if(Number(await r.VERSION(opts))!==3||Number(await m.VERSION(opts))!==3||(await r.marketplace(opts)).toLowerCase()!==manifest.marketplace.toLowerCase()||(await m.registry(opts)).toLowerCase()!==manifest.registry.toLowerCase())throw new Error('Incorrect contract linkage');
 const iface=new Interface(abis.marketplace),event=iface.getEvent('Purchased')!;
 const logs=await provider.getLogs({address:manifest.marketplace,topics:[event.topicHash],fromBlock:from,toBlock:end});
 const times=new Map<number,{timestamp:number;hash:string}>();
 for(const number of new Set(logs.map(l=>l.blockNumber))){const b=await provider.getBlock(number);if(!b?.hash)throw new Error('Event block unavailable');times.set(number,{timestamp:b.timestamp,hash:b.hash});}
 const events:Sale[]=logs.map(l=>{const v=iface.parseLog(l)!.args,b=times.get(l.blockNumber)!;if(b.hash!==l.blockHash)throw new Error('Reorg during indexing');return {id:`${l.transactionHash}:${l.index}`,tokenId:Number(v.tokenId),marketKey:v.marketKey,price:String(v.price),seller:v.seller,buyer:v.buyer,custodian:v.custodian,timestamp:b.timestamp,block:l.blockNumber,hash:l.transactionHash,blockHash:l.blockHash,sellerAmount:String(v.sellerAmount),platformAmount:String(v.platformAmount),custodianAmount:String(v.custodianAmount)};});
 const sales=[...new Map([...(previous?.sales||[]),...events].map(s=>[s.id,s])).values()];if(sales.length>10000)throw new Error('Course index limit reached');
 const count=Number(await r.nextId(opts));if(count>101)throw new Error('Course inventory limit reached');
 const cards=await Promise.all(Array.from({length:count-1},async(_,i)=>{const id=i+1,rec=await r.records(id,opts);return {id,marketKey:rec.marketKey,custodian:rec.custodian,state:Number(rec.state),name:decodeV3(rec.metadataURI,id).name};}));
 const last=await provider.getBlock(end);if(last?.hash!==block.hash)throw new Error('Reorg during snapshot');
 const snapshot:IndexSnapshot={version:3,chainId:manifest.chainId,registry:manifest.registry,marketplace:manifest.marketplace,deploymentBlock:manifest.deploymentBlock,indexedBlock:end,blockHash:block.hash,blockTime:block.timestamp,head,confirmations,updatedAt:new Date().toISOString(),cards,sales,complete:end===safe};
 await store.write(scope,snapshot,events);return snapshot;
}

import type {IndexSnapshot} from './analytics.ts';

export type AnalyticsTrigger='open'|'refresh';
const freshnessMs=15_000;

// One loader per application instance. Only successful reads start the reuse window.
export function createAnalyticsLoader(assetBase:string,staticMode:boolean){
 const url=staticMode?`${assetBase}analytics/v3.json`:'/api/analytics';
 let active:AbortController|null=null;
 let freshUntil=0;

 async function read(controller:AbortController,sync:boolean):Promise<IndexSnapshot|null>{
  try{
   const response=await fetch(url,{method:sync?'POST':'GET',signal:controller.signal});
   if(!response.ok)throw new Error('Analytics unavailable');
   const data=await response.json() as IndexSnapshot|{status:string};
   controller.signal.throwIfAborted();
   const snapshot='version' in data&&data.version===3?data:null;
   freshUntil=performance.now()+freshnessMs;
   return snapshot;
  }finally{
   if(active===controller)active=null;
  }
 }

 function start(reason:AnalyticsTrigger){
  if(active||(reason==='open'&&performance.now()<freshUntil))return null;
  const controller=new AbortController();
  active=controller;
  freshUntil=0;
  // Only an explicit refresh in the live app may update the local index.
  const sync=reason==='refresh'&&!staticMode;
  return {signal:controller.signal,sync,result:read(controller,sync)};
 }

 function cancel(){
  active?.abort();
  active=null;
 }
 return {start,cancel};
}

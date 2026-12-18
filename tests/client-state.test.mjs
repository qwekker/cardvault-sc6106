import test from 'node:test';
import assert from 'node:assert/strict';
import {createAnalyticsLoader} from '../lib/analytics-client.ts';
import {waitForV3Receipt} from '../lib/v3.ts';

// These tests use only in-memory responses. No wallet, RPC or local index is needed.
test('V3 receipts accept confirmed originals and non-cancelled replacements',async()=>{
 const receipt={status:1,hash:'original'};
 assert.equal(await waitForV3Receipt({wait:async()=>receipt}),receipt);
 const replacement={status:1,hash:'repriced'};
 const replaced={code:'TRANSACTION_REPLACED',cancelled:false,receipt:replacement};
 assert.equal(await waitForV3Receipt({wait:async()=>{throw replaced;}}),replacement);
});

test('V3 receipts reject cancellations, missing receipts, reverts and unrelated errors',async()=>{
 for(const error of [
  {code:'TRANSACTION_REPLACED',cancelled:true,receipt:{status:1}},
  {code:'TRANSACTION_REPLACED',cancelled:false},
  new Error('Disconnected'),
 ]){
  await assert.rejects(waitForV3Receipt({wait:async()=>{throw error;}}),e=>e===error);
 }
 await assert.rejects(waitForV3Receipt({wait:async()=>null}),/Missing transaction receipt/);
 await assert.rejects(waitForV3Receipt({wait:async()=>({status:0})}),/reverted/);
 const reverted={code:'TRANSACTION_REPLACED',cancelled:false,receipt:{status:0}};
 await assert.rejects(waitForV3Receipt({wait:async()=>{throw reverted;}}),/reverted/);
});

test('Analytics coalesces rapid visits and refreshes stale reads only on re-entry',async t=>{
 let now=100;
 t.mock.method(performance,'now',()=>now);
 const snapshot={version:3,cards:[],sales:[]};
 const requests=t.mock.method(globalThis,'fetch',async()=>Response.json(snapshot));
 const loader=createAnalyticsLoader('/',false);
 const initial=loader.start('open');
 assert.equal(loader.start('open'),null);
 assert.equal(loader.start('refresh'),null);
 assert.deepEqual(await initial.result,snapshot);
 now+=14999;
 assert.equal(loader.start('open'),null);
 now+=1;
 await loader.start('open').result;
 await loader.start('refresh').result;
 assert.deepEqual(requests.mock.calls.map(({arguments:[url,options]})=>[url,options.method]),[
  ['/api/analytics','GET'],['/api/analytics','GET'],['/api/analytics','POST'],
 ]);
});

test('Failed reads allow an immediate retry and static snapshots always use GET',async t=>{
 const requests=t.mock.method(globalThis,'fetch',async()=>Response.json({status:'awaiting-index-sync'}));
 requests.mock.mockImplementationOnce(async()=>new Response(null,{status:503}));
 const loader=createAnalyticsLoader('/demo/',true);
 await assert.rejects(loader.start('open').result,/unavailable/);
 assert.equal(await loader.start('open').result,null);
 assert.equal(await loader.start('refresh').result,null);
 assert.equal(requests.mock.callCount(),3);
 for(const {arguments:[url,options]} of requests.mock.calls){
  assert.equal(url,'/demo/analytics/v3.json');
  assert.equal(options.method,'GET');
 }
});

test('A cancelled read cannot finish or clear a newer request',async t=>{
 const replies=[];
 t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>replies.push(resolve)));
 const loader=createAnalyticsLoader('/',false);
 const first=loader.start('open');
 loader.cancel();
 const second=loader.start('open');
 replies[0](Response.json({version:3,indexedBlock:1}));
 await assert.rejects(first.result,{name:'AbortError'});
 assert.equal(loader.start('refresh'),null);
 replies[1](Response.json({version:3,indexedBlock:2}));
 assert.equal((await second.result).indexedBlock,2);
});

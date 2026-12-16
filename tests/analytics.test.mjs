import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import ganache from 'ganache';
import {BrowserProvider,ContractFactory,id,parseEther,keccak256,toUtf8Bytes} from 'ethers';
import {syncIndex} from '../lib/indexer.ts';
import {aggregate} from '../lib/analytics.ts';
import {d1IndexStore} from '../lib/analytics-store.ts';
import {marketKey,encodeV3,decodeV3,commitment,explainV3,statuses} from '../lib/v3.ts';
const meta={name:'Pikachu',grader:'PSA',grade:'10',certificate:'TEST-0001',category:'pokemon',year:'2024',set:'Demo set',number:'025',variant:'Base'};
function localD1(){const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync('drizzle/0001_hot_starhawk.sql','utf8'));return {close:()=>db.close(),db,prepare(sql){return {bind(...args){return {async first(){return db.prepare(sql).get(...args)||null;},execute(){return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}};}};}};},async batch(statements){db.exec('BEGIN');try{const results=statements.map(s=>s.execute());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}}};}
test('V3 metadata: exact comparable grouping, safe round-trip and salted commitments',()=>{
 assert.equal(marketKey(meta),marketKey({...meta,name:'Another label',certificate:'TEST-0002',set:'  demo   SET '}));
 for(const field of ['set','number','variant','grader','grade','year','category'])assert.notEqual(marketKey(meta),marketKey({...meta,[field]:'different'}));
 assert.deepEqual(decodeV3(encodeV3(meta),1),meta);assert.throws(()=>encodeV3({...meta,set:''}));assert.throws(()=>encodeV3({...meta,certificate:'lowercase'}));
 const a=commitment('DEMO-1001'),b=commitment('DEMO-1001');assert.notEqual(a.hash,b.hash);assert.equal(a.hash,keccak256(toUtf8Bytes(JSON.stringify([a.salt,a.reference]))));
 assert.match(explainV3(new Error('WrongVersion'),'en'),/V3/);assert.match(explainV3({code:4001},'zh'),/取消/);assert.equal(statuses.en.length,statuses.zh.length);
});
test('V3 analytics: bounded window, exact wei means, medians, missing estimates and zero denominator',()=>{
 const now=2000000000,sale=(n,price,timestamp=now)=>({id:String(n),tokenId:n,marketKey:'A',price:String(price),timestamp});
 const snapshot={blockTime:now,sales:[sale(1,100),sale(2,300),sale(3,900,now-31*86400)],cards:[{id:1,marketKey:'A',state:1,custodian:'C',name:'Card'},{id:2,marketKey:'A',state:6,custodian:'C',name:'Card'},{id:3,marketKey:'B',state:1,custodian:'D',name:'Other'},{id:4,marketKey:'A',state:4,custodian:'C'}]};
 const a=aggregate(snapshot);assert.equal(a.trades,2);assert.equal(a.volume,'400');assert.equal(a.markets[0].mean,'200');assert.equal(a.markets[0].median,'200');assert.equal(a.estimated,'400');assert.equal(a.priced,2);assert.equal(a.unpriced,1);assert.equal(a.turnoverProxy,2/3);assert.equal(aggregate({...snapshot,cards:[]}).turnoverProxy,null);
});
test('V3 index: actual events persist once, confirmed inventory is read, reorg rebuild removes orphan sales',async t=>{
 const rpc=ganache.provider({logging:{quiet:true},chain:{chainId:1337,hardfork:'shanghai'}}),p=new BrowserProvider(rpc,undefined,{cacheTimeout:-1});p.pollingInterval=10;
 const d1=localD1();t.after(async()=>{d1.close();p.destroy();await rpc.disconnect();});const store=d1IndexStore(d1);
 const [admin,seller,buyer]=await Promise.all([0,1,2].map(i=>p.getSigner(i))),a=n=>JSON.parse(fs.readFileSync(`public/contracts/${n}V3.json`,'utf8'));
 const ra=a('CardRegistry'),ma=a('CardMarketplace'),r=await new ContractFactory(ra.abi,ra.bytecode,admin).deploy(60,60);const receipt=await r.deploymentTransaction().wait();const m=await new ContractFactory(ma.abi,ma.bytecode,admin).deploy(await r.getAddress(),admin.address);await m.waitForDeployment();await(await r.setMarketplace(await m.getAddress())).wait();await(await r.depositBond({value:parseEther('0.01')})).wait();await(await r.register(seller.address,'PSA','INDEX-1001',encodeV3({...meta,certificate:'INDEX-1001'}),marketKey(meta),parseEther('0.002'))).wait();
 const manifest={version:3,status:'deployed',chainId:1337,registry:await r.getAddress(),marketplace:await m.getAddress(),deploymentBlock:receipt.blockNumber},abis={registry:ra.abi,marketplace:ma.abi};
 const fork=await rpc.request({method:'evm_snapshot',params:[]});const price=parseEther('0.001');await(await m.connect(seller).list(1,price)).wait();await(await m.connect(buyer).buy(1,price,{value:price})).wait();
 let s=await syncIndex(p,manifest,abis,store,0,100);assert.equal(s.sales.length,1);assert.equal(s.sales[0].price,String(price));assert.equal(s.cards[0].name,'Pikachu');assert.equal(aggregate(s).estimated,String(price));assert.equal(d1.db.prepare('SELECT COUNT(*) AS n FROM chain_sales').get().n,1);
 s=await syncIndex(p,manifest,abis,store,0,100);assert.equal(s.sales.length,1);
 const conservative=d1IndexStore(localD1());const older=await syncIndex(p,manifest,abis,conservative,1,100);assert.equal(older.sales.length,0);
 await rpc.request({method:'evm_revert',params:[fork]});await rpc.request({method:'evm_mine',params:[]});await rpc.request({method:'evm_mine',params:[]});
 s=await syncIndex(p,manifest,abis,store,0,100);assert.equal(s.sales.length,0);assert.equal(d1.db.prepare('SELECT COUNT(*) AS n FROM chain_sales').get().n,0);
 await assert.rejects(syncIndex(p,{...manifest,chainId:11155111},abis,store,0),/deployment/);
 const staleStore=d1IndexStore(d1),newStore=d1IndexStore(d1),scope=`1337:${manifest.registry.toLowerCase()}:${manifest.marketplace.toLowerCase()}`;await staleStore.read(scope);await newStore.read(scope);await newStore.write(scope,{...s,updatedAt:'new'},[]);await assert.rejects(staleStore.write(scope,{...s,updatedAt:'stale'},[]),/Concurrent/);assert.equal((await newStore.read(scope)).updatedAt,'new');
});

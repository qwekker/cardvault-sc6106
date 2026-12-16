import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {JsonRpcProvider} from 'ethers';
import {syncIndex} from '../lib/indexer.ts';
const manifest=JSON.parse(fs.readFileSync('public/deployments/v3.json','utf8'));
if(manifest.status!=='deployed')throw new Error('Configure the independently verified V3 deployment first');
if(![11155111,1337,31337].includes(manifest.chainId))throw new Error('Testnet only');
const rpc=process.env.CARDVAULT_INDEX_RPC||(manifest.chainId===11155111?'https://ethereum-sepolia-rpc.publicnode.com':'http://127.0.0.1:8545');
fs.mkdirSync('.local',{recursive:true});const db=new DatabaseSync('.local/analytics-v3.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS snapshots(scope TEXT PRIMARY KEY,payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS sales(id TEXT PRIMARY KEY,scope TEXT NOT NULL,payload TEXT NOT NULL);');
const store={async read(scope){const r=db.prepare('SELECT payload FROM snapshots WHERE scope=?').get(scope);return r?JSON.parse(r.payload):null;},async write(scope,snapshot){db.exec('BEGIN IMMEDIATE');try{db.prepare('INSERT INTO snapshots VALUES(?,?) ON CONFLICT(scope) DO UPDATE SET payload=excluded.payload').run(scope,JSON.stringify(snapshot));db.prepare('DELETE FROM sales WHERE scope=?').run(scope);const insert=db.prepare('INSERT INTO sales VALUES(?,?,?)');for(const s of snapshot.sales)insert.run(`${scope}:${s.id}`,scope,JSON.stringify(s));db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}};
const provider=new JsonRpcProvider(rpc,undefined,{cacheTimeout:-1});
try{const artifact=n=>JSON.parse(fs.readFileSync(`public/contracts/${n}V3.json`,'utf8'));let snapshot;for(let i=0;i<20;i++){snapshot=await syncIndex(provider,manifest,{registry:artifact('CardRegistry').abi,marketplace:artifact('CardMarketplace').abi},store,manifest.chainId===11155111?12:0);if(snapshot.complete)break;}fs.mkdirSync('public/analytics',{recursive:true});fs.writeFileSync('public/analytics/v3.json',JSON.stringify(snapshot,null,2));console.log(JSON.stringify({indexedBlock:snapshot.indexedBlock,complete:snapshot.complete,sales:snapshot.sales.length,output:'public/analytics/v3.json'}));}finally{provider.destroy();db.close();}

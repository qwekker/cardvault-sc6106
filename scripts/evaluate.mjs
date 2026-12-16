import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import ganache from 'ganache';
import {BrowserProvider,ContractFactory,parseEther,keccak256,toUtf8Bytes} from 'ethers';
const rpc=ganache.provider({logging:{quiet:true},wallet:{totalAccounts:4,defaultBalance:100},chain:{chainId:1337,hardfork:'shanghai'}});
const provider=new BrowserProvider(rpc,undefined,{cacheTimeout:-1});provider.pollingInterval=10;
const [admin,seller,buyer,other]=await Promise.all([0,1,2,3].map(i=>provider.getSigner(i)));
const artifact=n=>JSON.parse(fs.readFileSync(`public/contracts/${n}.json`,'utf8'));
const transactions=[],checks=[];
async function record(type,tx){const receipt=await tx.wait();transactions.push({type,hash:tx.hash,gasUsed:String(receipt.gasUsed),block:receipt.blockNumber,status:receipt.status});return receipt;}
async function rejects(name,fn){await assert.rejects(async()=>{const r=await fn();if(r.wait)await r.wait();});checks.push({name,passed:true});}
try{
 const r=artifact('CardRegistry'),m=artifact('CardMarketplace');
 const registry=await new ContractFactory(r.abi,r.bytecode,admin).deploy();await record('deployRegistry',registry.deploymentTransaction());
 const market=await new ContractFactory(m.abi,m.bytecode,admin).deploy(await registry.getAddress());await record('deployMarketplace',market.deploymentTransaction());
 await record('setMarketplace',await registry.setMarketplace(await market.getAddress()));
 const metadata='data:application/json,'+encodeURIComponent(JSON.stringify({name:'Pikachu demo',grader:'PSA',grade:'10',certificate:'EVAL-1001',category:'pokemon',year:'2024'}));
 await record('register',await registry.register(await seller.getAddress(),'PSA','EVAL-1001',metadata));
 await rejects('duplicate certificate',()=>registry.register(seller.address,'PSA','EVAL-1001',metadata));
 await rejects('unauthorized listing',()=>market.connect(other).list(1,100));
 const price=parseEther('0.01');
 await record('list',await market.connect(seller).list(1,price));
 await rejects('underpayment',()=>market.connect(buyer).buy(1,price,{value:price-1n}));
 await rejects('overpayment',()=>market.connect(buyer).buy(1,price,{value:price+1n}));
 await rejects('self purchase',()=>market.connect(seller).buy(1,price,{value:price}));
 await record('buy',await market.connect(buyer).buy(1,price,{value:price}));
 assert.equal(await registry.ownerOf(1),buyer.address);
 assert.equal(await market.proceeds(seller.address),price);
 await rejects('second buyer cannot buy sold listing',()=>market.connect(other).buy(1,price,{value:price}));
 await record('withdrawProceeds',await market.connect(seller).withdrawProceeds(seller.address));
 const commitment=keccak256(toUtf8Bytes('CV-EVAL-8F1A'));
 await record('requestWithdrawal',await registry.connect(buyer).requestWithdrawal(1,commitment));
 await rejects('trading while withdrawal requested',()=>market.connect(buyer).list(1,price));
 await rejects('release without preparation',()=>registry.completeWithdrawal(1,commitment));
 await record('prepareWithdrawal',await registry.prepareWithdrawal(1));
 await rejects('cancel after custody acceptance',()=>registry.connect(buyer).cancelWithdrawal(1));
 await record('completeWithdrawal',await registry.completeWithdrawal(1,commitment));
 await rejects('burned receipt cannot be owned',()=>registry.ownerOf(1));
 checks.push({name:'sale transfers ownership and credits exact seller proceeds',passed:true},{name:'seller credit zero after withdrawal',passed:(await market.proceeds(seller.address))===0n},{name:'final record Released',passed:(await registry.records(1)).state===4n});
 const report={generatedAt:new Date().toISOString(),environment:{node:process.version,platform:process.platform,chainId:1337,network:'ephemeral local Ganache (not Sepolia)',hardfork:'shanghai',compiler:'solc 0.8.30',optimizerRuns:200},deployment:{registry:await registry.getAddress(),marketplace:await market.getAddress(),custodian:admin.address},artifactSha256:Object.fromEntries(['CardRegistry','CardMarketplace'].map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(`public/contracts/${n}.json`)).digest('hex')])),transactions,checks,summary:{confirmedTransactions:transactions.length,assertionsPassed:checks.filter(x=>x.passed).length,assertionsTotal:checks.length,businessGas:transactions.slice(3).reduce((n,t)=>n+Number(t.gasUsed),0)},impactScenario:{assumption:'Three secondary sales after the same initial custody intake; owners choose continued storage until one final redemption.',baselineOutboundShipments:3,vaultOutboundShipments:1,reductionPercent:66.7,evidenceType:'modeled workflow count, not a measured user or logistics study'},limitations:['Local deterministic EVM execution is not public-network or MetaMask end-to-end verification.','Ephemeral addresses and hashes cannot be queried after the process closes.','No participant usability study or logistics outcome has been measured.']};
 fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/local-evaluation.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report.summary));
}finally{await provider.destroy();await rpc.disconnect();}

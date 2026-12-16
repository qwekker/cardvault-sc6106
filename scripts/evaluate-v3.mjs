import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import ganache from 'ganache';
import {BrowserProvider,ContractFactory,parseEther,id} from 'ethers';
import {verifyChainExport} from './verify-chain-export.mjs';
const rpc=ganache.provider({logging:{quiet:true},wallet:{totalAccounts:4,defaultBalance:100},chain:{chainId:1337,hardfork:'shanghai'}}),p=new BrowserProvider(rpc,undefined,{cacheTimeout:-1});p.pollingInterval=10;
const [custodian,seller,buyer,treasury]=await Promise.all([0,1,2,3].map(i=>p.getSigner(i))),artifact=n=>JSON.parse(fs.readFileSync(`public/contracts/${n}V3.json`,'utf8')),transactions=[],checks=[];
const record=async(type,promise,target)=>{const tx=await promise,r=await tx.wait();transactions.push({type,hash:tx.hash,contract:target,chainId:1337,block:r.blockNumber,gasUsed:String(r.gasUsed),status:'confirmed'});return r;};
const check=(name,actual,expected)=>{assert.equal(actual,expected);checks.push({name,passed:true});};
try{
 const a=artifact('CardRegistry'),b=artifact('CardMarketplace'),r=await new ContractFactory(a.abi,a.bytecode,custodian).deploy(60,60),ra=await r.getAddress();await record('deployRegistry',r.deploymentTransaction(),ra);
 const m=await new ContractFactory(b.abi,b.bytecode,custodian).deploy(ra,treasury.address),ma=await m.getAddress();await record('deployMarketplace',m.deploymentTransaction(),ma);await record('setMarketplace',r.setMarketplace(ma),ra);
 const price=parseEther('0.001'),bond=parseEther('0.002'),key=id('demo|PSA|10'),proof=id('public-demo-random-salt-and-reference');
 await record('depositBond',r.depositBond({value:bond*3n}),ra);
 for(let i=1;i<=3;i++)await record('register',r.register(seller.address,'PSA',`V3-EVAL-100${i}`,'data:application/json,{}',key,bond),ra);
 await record('list',m.connect(seller).list(1,price),ma);await record('buy',m.connect(buyer).buy(1,price,{value:price}),ma);
 check('buyer owns purchased receipt',await r.ownerOf(1),buyer.address);check('seller receives 95 percent',await m.proceeds(seller.address),price*95n/100n);check('platform receives 3 percent',await m.proceeds(treasury.address),price*3n/100n);check('custodian receives 2 percent',await m.proceeds(custodian.address),price*2n/100n);
 for(const who of [seller,treasury,custodian])await record('withdrawProceeds',m.connect(who).withdrawProceeds(who.address),ma);
 await record('requestWithdrawal',r.connect(buyer).requestWithdrawal(1,proof),ra);await record('prepareWithdrawal',r.prepareWithdrawal(1),ra);await record('markShipped',r.markShipped(1,proof),ra);await record('confirmReceipt',r.connect(buyer).confirmReceipt(1),ra);check('buyer confirmation burns receipt',Number((await r.records(1)).state),4);
 for(const token of [2,3]){await record('requestWithdrawal',r.connect(seller).requestWithdrawal(token,proof),ra);await record('prepareWithdrawal',r.prepareWithdrawal(token),ra);await record('markShipped',r.markShipped(token,proof),ra);}
 await record('openDispute',r.connect(seller).openDispute(2,proof),ra);await rpc.request({method:'evm_increaseTime',params:[70]});await rpc.request({method:'evm_mine',params:[]});
 await assert.rejects(async()=>{await(await r.finalizeAfterTimeout(2)).wait();});checks.push({name:'dispute blocks timeout finalization',passed:true});
 await record('resolveDispute',r.resolveDispute(2,2,proof),ra);check('reserved collateral funds compensation',await r.compensation(seller.address),bond);await record('withdrawCompensation',r.connect(seller).withdrawCompensation(seller.address),ra);
 await record('finalizeAfterTimeout',r.finalizeAfterTimeout(3),ra);await record('withdrawBond',r.withdrawBond(bond*2n,custodian.address),ra);
 check('all collateral released or paid',await r.totalBondDeposits(),0n);check('all compensation withdrawn',await r.totalCompensation(),0n);check('all sale proceeds withdrawn',await m.totalProceeds(),0n);check('registry balance reconciles',await p.getBalance(ra),0n);check('marketplace balance reconciles',await p.getBalance(ma),0n);
 const verification=await verifyChainExport(p,{version:3,chainId:1337,registry:ra,marketplace:ma,transactions},{CardRegistry:a,CardMarketplace:b});check('all receipts independently verified',verification.transactions.length,transactions.length);
 const output={version:3,generatedAt:new Date().toISOString(),environment:{node:process.version,network:'ephemeral local Ganache; not Sepolia',chainId:1337,shippingWindow:60,challengeWindow:60},deployment:{registry:ra,marketplace:ma},transactions,checks,summary:{confirmedTransactions:transactions.length,assertions:checks.length,passed:checks.length,businessGas:transactions.slice(3).reduce((n,t)=>n+Number(t.gasUsed),0)},artifactSha256:Object.fromEntries(['CardRegistry','CardMarketplace'].map(n=>[n+'V3',crypto.createHash('sha256').update(fs.readFileSync(`public/contracts/${n}V3.json`)).digest('hex')])),limitations:['Local EVM only; not MetaMask or Sepolia evidence.','Physical delivery is simulated. Arbiter and intake assertions are trusted.','No usability study, audit, load test or financial price validation.']};
 fs.writeFileSync('evidence/v3-local-evaluation.json',JSON.stringify(output,null,2));fs.writeFileSync('evidence/v3-local-verification.json',JSON.stringify(verification,null,2));console.log(JSON.stringify(output.summary));
}finally{p.destroy();await rpc.disconnect();}

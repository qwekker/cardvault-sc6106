import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ganache from 'ganache';
import solc from 'solc';
import {BrowserProvider, ContractFactory, parseEther, id, ZeroHash, ZeroAddress} from 'ethers';
const art=n=>JSON.parse(fs.readFileSync(`public/contracts/${n}V3.json`,'utf8'));
const P=parseEther('0.001'),B=parseEther('0.002'),proof=id('random salt + demo evidence'),key=id('pokemon|2024|demo-set|025|base|PSA|10');
async function fixture(t){
 const rpc=ganache.provider({logging:{quiet:true},wallet:{totalAccounts:7,defaultBalance:100},chain:{chainId:1337,hardfork:'shanghai'}});
 const p=new BrowserProvider(rpc,undefined,{cacheTimeout:-1});p.pollingInterval=10;
 t.after(async()=>{await p.destroy();await rpc.disconnect();});
 const [admin,seller,buyer,custodian,treasury,other,arbiter]=await Promise.all(Array.from({length:7},(_,i)=>p.getSigner(i)));
 const a=art('CardRegistry'),b=art('CardMarketplace'),r=await new ContractFactory(a.abi,a.bytecode,admin).deploy(60,60);await r.waitForDeployment();
 const m=await new ContractFactory(b.abi,b.bytecode,admin).deploy(await r.getAddress(),treasury.address);await m.waitForDeployment();await send(r.setMarketplace(await m.getAddress()));
 await send(r.grantRole(await r.CUSTODIAN_ROLE(),custodian.address));await send(r.grantRole(await r.ARBITER_ROLE(),arbiter.address));
 const mint=async(cert='V3-0001',amount=B,holder=seller.address)=>{await send(r.connect(custodian).depositBond({value:amount}));const token=await r.nextId();await send(r.connect(custodian).register(holder,'PSA',cert,'data:application/json,{}',key,amount));return token;};
 const ship=async(token)=>{await send(r.connect(seller).requestWithdrawal(token,proof));await send(r.connect(custodian).prepareWithdrawal(token));await send(r.connect(custodian).markShipped(token,proof));};
 const jump=async(seconds)=>{await rpc.request({method:'evm_increaseTime',params:[seconds]});await rpc.request({method:'evm_mine',params:[]});};
 return {rpc,p,r,m,admin,seller,buyer,custodian,treasury,other,arbiter,mint,ship,jump};
}
async function send(p){return(await p).wait();}
async function reject(p){await assert.rejects(async()=>send(p));}
async function solvent(f){assert.equal(await f.p.getBalance(await f.r.getAddress()),await f.r.totalBondDeposits()+await f.r.totalCompensation());assert.equal(await f.p.getBalance(await f.m.getAddress()),await f.m.totalProceeds());}

test('V3: roles, canonical certificates and per-card bond reservations',async t=>{
 const f=await fixture(t),{r,other,seller,custodian,mint}=f;
 await reject(r.connect(other).register(seller.address,'PSA','V3-0001','',key,B));
 await reject(r.connect(custodian).register(seller.address,'PSA','V3-0001','',key,B));
 const n=await mint();assert.equal(await r.reservedBond(custodian.address),B);assert.equal(await r.availableBond(custodian.address),0n);
 await reject(r.connect(custodian).withdrawBond(1,custodian.address));
 await reject(r.connect(custodian).register(seller.address,'PSA','V3-0002','',key,B));
 await send(r.connect(custodian).depositBond({value:B}));
 await reject(r.connect(custodian).register(seller.address,'PSA','V3-0001','',key,B));
 await reject(r.connect(custodian).register(seller.address,'PSA','v3-0002','',key,B));
 await reject(r.connect(custodian).register(seller.address,'PSA','V3-0002','',ZeroHash,B));
 await reject(r.connect(other).grantRole(await r.CUSTODIAN_ROLE(),other.address));
 await reject(r.connect(other).increaseCardBond(n,1));await send(r.connect(custodian).increaseCardBond(n,B));
 assert.equal((await r.records(n)).bond,2n*B);await solvent(f);
});
test('V3: exact-price atomic sale splits 95/3/2 into independent pull balances',async t=>{
 const f=await fixture(t),{r,m,seller,buyer,custodian,treasury,other,mint}=f,n=await mint();
 await reject(m.connect(other).list(n,P));await reject(m.connect(seller).list(n,B+1n));await send(m.connect(seller).list(n,P));
 for(const v of [P-1n,P+1n])await reject(m.connect(buyer).buy(n,P,{value:v}));
 await reject(m.connect(buyer).buy(n,P-1n,{value:P}));await reject(m.connect(seller).buy(n,P,{value:P}));
 await send(m.connect(buyer).buy(n,P,{value:P}));assert.equal(await r.ownerOf(n),buyer.address);
 assert.equal(await m.proceeds(seller.address),P*95n/100n);assert.equal(await m.proceeds(treasury.address),P*3n/100n);assert.equal(await m.proceeds(custodian.address),P*2n/100n);
 await reject(m.connect(other).buy(n,P,{value:P}));
 for(const who of [seller,treasury,custodian]){await send(m.connect(who).withdrawProceeds(who.address));await reject(m.connect(who).withdrawProceeds(who.address));}
 assert.equal(await m.totalProceeds(),0n);await solvent(f);
});
test('V3: integer rounding conserves every wei and overlapping beneficiaries accumulate',async t=>{
 const f=await fixture(t),{r,admin,seller,custodian,mint,buyer}=f;
 for(const price of [1n,19n,33n,99n,101n,P,(1n<<255n)]){const parts=await f.m.split(price);assert.equal(parts.reduce((a,b)=>a+b,0n),price);assert.equal(parts[1],price*300n/10000n);assert.equal(parts[2],price*200n/10000n);}
 const a=art('CardRegistry'),b=art('CardMarketplace'),x=await new ContractFactory(a.abi,a.bytecode,admin).deploy(60,60);await x.waitForDeployment();
 const m=await new ContractFactory(b.abi,b.bytecode,admin).deploy(await x.getAddress(),admin.address);await m.waitForDeployment();await send(x.setMarketplace(await m.getAddress()));await send(x.depositBond({value:B}));await send(x.register(admin.address,'PSA','SAME-0001','',key,B));await send(m.list(1,101));await send(m.connect(buyer).buy(1,101,{value:101}));assert.equal(await m.proceeds(admin.address),101n);await send(m.withdrawProceeds(admin.address));assert.equal(await m.totalProceeds(),0n);
});
test('V3: receipt transfer and assigned-custodian checks cannot be bypassed',async t=>{
 const f=await fixture(t),{r,m,admin,seller,buyer,custodian,other,mint}=f,n=await mint();
 await reject(r.connect(seller).transferFrom(seller.address,buyer.address,n));await send(r.connect(seller).approve(other.address,n));await reject(r.connect(other).transferFrom(seller.address,buyer.address,n));
 await send(r.connect(seller).requestWithdrawal(n,proof));await reject(m.connect(seller).list(n,P));
 await reject(r.connect(admin).prepareWithdrawal(n));await reject(r.connect(custodian).markShipped(n,proof));await reject(r.connect(seller).confirmReceipt(n));await reject(r.finalizeAfterTimeout(n));
 await reject(r.connect(other).cancelWithdrawal(n));await send(r.connect(seller).cancelWithdrawal(n));await send(r.connect(seller).requestWithdrawal(n,proof));await send(r.connect(custodian).prepareWithdrawal(n));await reject(r.connect(seller).cancelWithdrawal(n));await reject(r.connect(custodian).markShipped(n,ZeroHash));
});
test('V3: buyer confirmation burns receipt once and unlocks its bond',async t=>{
 const f=await fixture(t),{r,custodian,seller,other,mint,ship}=f,n=await mint();await ship(n);
 await reject(r.connect(custodian).confirmReceipt(n));await reject(r.connect(other).confirmReceipt(n));
 await send(r.connect(seller).confirmReceipt(n));assert.equal((await r.records(n)).state,4n);await assert.rejects(r.ownerOf(n));
 assert.equal(await r.reservedBond(custodian.address),0n);await send(r.connect(custodian).withdrawBond(B,custodian.address));await reject(r.connect(seller).confirmReceipt(n));await reject(r.finalizeAfterTimeout(n));
 await send(r.connect(custodian).depositBond({value:B}));await reject(r.connect(custodian).register(seller.address,'PSA','V3-0001','',key,B));await solvent(f);
});
test('V3: challenge deadline is inclusive for disputes, finalization requires a later block',async t=>{
 const f=await fixture(t),{r,seller,mint,ship,rpc}=f,n=await mint();await ship(n);const end=Number((await r.withdrawals(n)).challengeEnds);
 await rpc.request({method:'evm_setTime',params:[end*1000]});await rpc.request({method:'evm_mine',params:[]});
 await assert.rejects(r.finalizeAfterTimeout.staticCall(n));await r.connect(seller).openDispute.staticCall(n,proof);
 await rpc.request({method:'evm_setTime',params:[(end+1)*1000]});await rpc.request({method:'evm_mine',params:[]});
 await assert.rejects(r.connect(seller).openDispute.staticCall(n,proof));await send(r.finalizeAfterTimeout(n));assert.equal((await r.records(n)).state,4n);await solvent(f);
});
test('V3: dispute freezes finalization and reserves; authorized compensation is single-use',async t=>{
 const f=await fixture(t),{r,m,seller,custodian,other,arbiter,mint,ship,jump}=f,n=await mint();await ship(n);await send(r.connect(seller).openDispute(n,proof));await jump(70);
 await reject(r.finalizeAfterTimeout(n));await reject(r.connect(seller).confirmReceipt(n));await reject(m.connect(seller).list(n,P));await reject(r.connect(custodian).withdrawBond(B,custodian.address));
 await reject(r.connect(other).resolveDispute(n,2,proof));await reject(r.connect(arbiter).resolveDispute(n,2,ZeroHash));await send(r.connect(arbiter).resolveDispute(n,2,proof));
 assert.equal((await r.records(n)).state,8n);assert.equal(await r.compensation(seller.address),B);assert.equal(await r.bondDeposits(custodian.address),0n);await solvent(f);
 await reject(r.connect(arbiter).resolveDispute(n,2,proof));await send(r.connect(seller).withdrawCompensation(seller.address));await reject(r.connect(seller).withdrawCompensation(seller.address));await solvent(f);
});
test('V3: missed shipping deadline cannot be reset or bypassed by a late shipment',async t=>{
 const f=await fixture(t),{r,seller,custodian,arbiter,mint,jump}=f,n=await mint();await send(r.connect(seller).requestWithdrawal(n,proof));await reject(r.connect(seller).openDispute(n,proof));await send(r.connect(custodian).prepareWithdrawal(n));await jump(70);
 await reject(r.connect(custodian).markShipped(n,proof));await send(r.connect(seller).openDispute(n,proof));await reject(r.connect(arbiter).resolveDispute(n,0,proof));await send(r.connect(arbiter).resolveDispute(n,2,proof));assert.equal(await r.compensation(seller.address),B);await solvent(f);
});
test('V3: arbitration can restore verified custody or uphold delivered shipment',async t=>{
 const f=await fixture(t),{r,seller,arbiter,custodian,mint,ship}=f,n=await mint();await ship(n);await send(r.connect(seller).openDispute(n,proof));await send(r.connect(arbiter).resolveDispute(n,1,proof));assert.equal((await r.records(n)).state,1n);assert.equal((await r.withdrawals(n)).challengeEnds,0n);assert.equal(await r.reservedBond(custodian.address),B);
 await ship(n);await send(r.connect(seller).openDispute(n,proof));await send(r.connect(arbiter).resolveDispute(n,0,proof));assert.equal((await r.records(n)).state,4n);await solvent(f);
});
test('V3: emergency pause blocks new risk while preserving exits and disputes',async t=>{
 const f=await fixture(t),{r,m,seller,buyer,custodian,mint}=f,n=await mint();await send(m.connect(seller).list(n,P));await send(r.setPaused(true));await reject(m.connect(buyer).buy(n,P,{value:P}));await send(m.connect(seller).cancel(n));await reject(m.connect(seller).list(n,P));await reject(r.connect(custodian).register(seller.address,'PSA','V3-0002','',key,B));
 await send(m.setPaused(true));await send(r.connect(seller).requestWithdrawal(n,proof));await send(r.connect(custodian).prepareWithdrawal(n));await send(r.connect(custodian).markShipped(n,proof));await send(r.connect(seller).openDispute(n,proof));await send(r.resolveDispute(n,2,proof));await send(r.connect(seller).withdrawCompensation(seller.address));await solvent(f);
});
test('V3: revoked custodian cannot sell or ship but bond and holder remedies remain',async t=>{
 const f=await fixture(t),{r,m,seller,buyer,custodian,mint,jump}=f,n=await mint();await send(m.connect(seller).list(n,P));await send(r.revokeRole(await r.CUSTODIAN_ROLE(),custodian.address));await reject(m.connect(buyer).buy(n,P,{value:P}));await send(m.connect(seller).cancel(n));await send(r.connect(seller).requestWithdrawal(n,proof));await reject(r.connect(custodian).prepareWithdrawal(n));await jump(70);await send(r.connect(seller).openDispute(n,proof));await send(r.resolveDispute(n,2,proof));await solvent(f);
});
test('V3: failing and reentrant recipients cannot steal proceeds or collateral',async t=>{
 const f=await fixture(t),{r,m,admin,buyer,mint,jump}=f;
 const source=`pragma solidity ^0.8.24;
 interface R {function withdrawBond(uint256,address payable) external;function withdrawCompensation(address payable) external;function depositBond() external payable;function requestWithdrawal(uint256,bytes32) external;function openDispute(uint256,bytes32) external;}
 interface M {function list(uint256,uint256) external;function withdrawProceeds(address payable) external;}
 contract Receiver {R r;M m;bool public rejectFunds;bool public reentered;uint mode;constructor(address a,address b){r=R(a);m=M(b);}function onERC721Received(address,address,uint256,bytes calldata)external pure returns(bytes4){return 0x150b7a02;}function list(uint256 n,uint256 p)external{m.list(n,p);}function deposit()external payable{r.depositBond{value:msg.value}();}function request(uint n,bytes32 p)external{r.requestWithdrawal(n,p);}function dispute(uint n,bytes32 p)external{r.openDispute(n,p);}function withdraw(uint k,bool fail)external{mode=k;rejectFunds=fail;_withdraw();}function _withdraw()private{if(mode==0)m.withdrawProceeds(payable(address(this)));else if(mode==1)r.withdrawBond(1000,payable(address(this)));else r.withdrawCompensation(payable(address(this)));}receive()external payable{require(!rejectFunds);bytes memory data=mode==0?abi.encodeCall(M.withdrawProceeds,(payable(address(this)))):mode==1?abi.encodeCall(R.withdrawBond,(1000,payable(address(this)))):abi.encodeCall(R.withdrawCompensation,(payable(address(this))));(reentered,)=address(mode==0?address(m):address(r)).call(data);}}
 `;
 const compiled=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'Receiver.sol':{content:source}},settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})));assert.ok(!compiled.errors?.some(x=>x.severity==='error'),JSON.stringify(compiled.errors));
 const a=compiled.contracts['Receiver.sol'].Receiver,z=await new ContractFactory(a.abi,'0x'+a.evm.bytecode.object,admin).deploy(await r.getAddress(),await m.getAddress());await z.waitForDeployment();const address=await z.getAddress();
 const n=await mint('REENTER-0001',B,address);await send(z.list(n,P));await send(m.connect(buyer).buy(n,P,{value:P}));await reject(z.withdraw(0,true));assert.equal(await m.proceeds(address),P*95n/100n);await send(z.withdraw(0,false));assert.equal(await z.reentered(),false);
 await send(z.deposit({value:2000}));await reject(z.withdraw(1,true));assert.equal(await r.bondDeposits(address),2000n);await send(z.withdraw(1,false));assert.equal(await r.bondDeposits(address),1000n);assert.equal(await z.reentered(),false);
 const n2=await mint('REENTER-0002',B,address);await send(z.request(n2,proof));await jump(70);await send(z.dispute(n2,proof));await send(r.resolveDispute(n2,2,proof));await reject(z.withdraw(2,true));assert.equal(await r.compensation(address),B);await send(z.withdraw(2,false));assert.equal(await z.reentered(),false);await solvent(f);
});

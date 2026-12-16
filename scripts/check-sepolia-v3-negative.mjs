import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Contract,JsonRpcProvider,parseEther,id} from 'ethers';
// Read-only eth_call checks at the canonical post-request block. No signing.
const manifest=JSON.parse(fs.readFileSync('public/deployments/v3.json','utf8'));
const p=new JsonRpcProvider(process.env.RPC_URL||'https://ethereum-sepolia-rpc.publicnode.com',undefined,{cacheTimeout:-1});
const requestHash='0x72ac485e951f47cbc202db483f4ab1cae300c357b950169c26fab9e0a0c80424';
const buyer='0xF72d3B36594dA7b06E3994112C8B1516e57cB3aA',custodian='0x0258E85f725F2d17f87f0f25984A7FD503448169';
try {
 assert.equal(Number((await p.getNetwork()).chainId),11155111);
 const receipt=await p.getTransactionReceipt(requestHash);assert.equal(receipt?.status,1);
 const block=await p.getBlock(receipt.blockNumber);assert.equal(block.hash,receipt.blockHash);
 const r=new Contract(manifest.registry,JSON.parse(fs.readFileSync('public/contracts/CardRegistryV3.json')).abi,p);
 const m=new Contract(manifest.marketplace,JSON.parse(fs.readFileSync('public/contracts/CardMarketplaceV3.json')).abi,p);
 const blockTag=receipt.blockNumber;assert.equal(Number((await r.records(1,{blockTag})).state),3);
 const cases=[
  ['Unauthorized receipt registration',()=>r.register.staticCall(buyer,'PSA','NEGATIVE-1002','data:,test',id('negative-group'),parseEther('0.001'),{from:buyer,blockTag}),'AccessControlUnauthorizedAccount'],
  ['Relisting a redemption-locked receipt',()=>m.list.staticCall(1,parseEther('0.001'),{from:buyer,blockTag}),'Not available'],
  ['Shipping before custodian preparation',()=>r.markShipped.staticCall(1,id('DEMO-NEGATIVE-TRACK'),{from:custodian,blockTag}),'Cannot ship']
 ];
 const results=[];
 for(const [name,call,expected] of cases){let failure;try{await call();}catch(e){failure=e;}assert.equal(failure?.code,'CALL_EXCEPTION',name);const actual=failure.revert?.name==='Error'?failure.revert.args[0]:failure.revert?.name||failure.reason;assert.equal(actual,expected,name);results.push({name,expected:'Revert: '+expected,observed:'Revert: '+actual,result:'PASS'});}
 assert.equal((await p.getBlock(blockTag)).hash,block.hash);
 const out={version:3,language:'en',verifiedAt:new Date().toISOString(),chainId:11155111,registry:manifest.registry,marketplace:manifest.marketplace,block:blockTag,blockHash:block.hash,requestHash,mode:'Historical read-only eth_call; no transaction broadcast and no gas charged',results};
 fs.writeFileSync('evidence/sepolia-v3-negative-checks.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
}finally{p.destroy();}

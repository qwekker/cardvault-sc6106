import {JsonRpcProvider,Wallet,NonceManager,ContractFactory} from 'ethers';
import fs from 'node:fs';
import crypto from 'node:crypto';
if(!process.env.RPC_URL||!process.env.DEPLOYER_PRIVATE_KEY)throw new Error('Set RPC_URL and DEPLOYER_PRIVATE_KEY locally. Never send or commit a key. Prefer the MetaMask UI.');
const provider=new JsonRpcProvider(process.env.RPC_URL,undefined,{cacheTimeout:-1});
const network=await provider.getNetwork();
if(![11155111n,31337n,1337n].includes(network.chainId))throw new Error('Only Sepolia and local test chains are permitted');
const signer=new NonceManager(new Wallet(process.env.DEPLOYER_PRIVATE_KEY,provider));
const artifact=n=>JSON.parse(fs.readFileSync(`public/contracts/${n}.json`,'utf8'));
const transactions=[];
const filename=`deployments/${network.chainId}-${Date.now()}.json`;
const result={version:2,status:'deploying',chainId:Number(network.chainId),deployedAt:new Date().toISOString(),deployer:await signer.getAddress(),registry:'',marketplace:'',transactions,compiler:'solc 0.8.30',evmVersion:'shanghai',optimizerRuns:200,artifactSha256:Object.fromEntries(['CardRegistry','CardMarketplace'].map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(`public/contracts/${n}.json`)).digest('hex')]))};
fs.mkdirSync('deployments',{recursive:true});const save=()=>fs.writeFileSync(filename,JSON.stringify(result,null,2));save();
async function record(type,tx){transactions.push({type,hash:tx.hash,status:'pending'});save();const receipt=await tx.wait();Object.assign(transactions.at(-1),{status:'confirmed',block:receipt.blockNumber,gasUsed:String(receipt.gasUsed)});save();}
try{
 const r=artifact('CardRegistry'),m=artifact('CardMarketplace');
 const registry=await new ContractFactory(r.abi,r.bytecode,signer).deploy();result.registry=await registry.getAddress();await record('deployRegistry',registry.deploymentTransaction());
 const market=await new ContractFactory(m.abi,m.bytecode,signer).deploy(result.registry);result.marketplace=await market.getAddress();await record('deployMarketplace',market.deploymentTransaction());
 await record('setMarketplace',await registry.setMarketplace(result.marketplace));result.status='deployed';save();
 console.log(`Deployment evidence written to ${filename}. Review it, then copy to public/deployments/current.json and redeploy the frontend.`);
}catch(error){result.status='incomplete';save();throw error;}finally{await provider.destroy();}

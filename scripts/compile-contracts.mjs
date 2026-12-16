import solc from 'solc';
import fs from 'node:fs';
import path from 'node:path';
const names=['CardRegistry','CardMarketplace','CardRegistryV3','CardMarketplaceV3'];
const sources=Object.fromEntries(names.map(n=>[`${n}.sol`,{content:fs.readFileSync(`contracts/${n}.sol`,'utf8')}]));
const input={language:'Solidity',sources,settings:{optimizer:{enabled:true,runs:200},evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
const output=JSON.parse(solc.compile(JSON.stringify(input),{import:p=>{try{return {contents:fs.readFileSync(path.resolve(p.startsWith('@')?'node_modules':'contracts',p),'utf8')}}catch{return {error:`Missing ${p}`}}}}));
for(const e of output.errors||[])console.error(e.formattedMessage);
if(output.errors?.some(e=>e.severity==='error'))process.exit(1);
fs.mkdirSync('public/contracts',{recursive:true});
for(const n of names){const c=output.contracts[`${n}.sol`][n];fs.writeFileSync(`public/contracts/${n}.json`,JSON.stringify({contractName:n,compiler:solc.version(),abi:c.abi,bytecode:`0x${c.evm.bytecode.object}`},null,2));console.log(`${n}: ${c.evm.bytecode.object.length/2} bytes`);}

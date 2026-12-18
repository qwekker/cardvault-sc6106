import {keccak256,toUtf8Bytes,hexlify,randomBytes,isError,type TransactionReceipt,type TransactionResponse} from 'ethers';
import {decodeMetadata,type CardMetadata} from './chain.ts';
export type Language='zh'|'en';

export async function waitForV3Receipt(tx:Pick<TransactionResponse,'wait'>):Promise<TransactionReceipt>{
 let receipt:TransactionReceipt|null;
 try{
  receipt=await tx.wait();
 }catch(error){
  // A repriced transaction may confirm under a new hash. Never accept a cancellation.
  if(!isError(error,'TRANSACTION_REPLACED')||error.cancelled||!error.receipt)throw error;
  receipt=error.receipt;
 }
 if(!receipt)throw new Error('Missing transaction receipt');
 if(receipt.status!==1)throw new Error('Transaction reverted');
 return receipt;
}
export type MetadataV3=CardMetadata&{set:string;number:string;variant:string};
export const statuses={zh:['未登记','在库','在售','申请提卡','已交付','备货锁定','已发货','争议中','已赔付'],en:['Unregistered','Stored','Listed','Requested','Released','Preparing','Shipped','Disputed','Compensated']};
export const same=(a:string,b:string)=>!!a&&a.toLowerCase()===b.toLowerCase();
export const canonical=(s:string)=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toUpperCase();
export function marketKey(meta:MetadataV3){return keccak256(toUtf8Bytes(JSON.stringify([meta.category,meta.year,meta.set,meta.number,meta.variant,meta.grader,meta.grade].map(canonical))));}
export function encodeV3(meta:MetadataV3){
 if(!meta.name.trim()||![meta.set,meta.number,meta.variant,meta.grade].every(s=>s.trim()))throw new Error('MetadataRequired');
 if(!/^[A-Z0-9-]{4,50}$/.test(meta.certificate))throw new Error('InvalidCertificate');
 const uri='data:application/json,'+encodeURIComponent(JSON.stringify(meta));if(new TextEncoder().encode(uri).length>2048)throw new Error('MetadataTooLong');return uri;
}
export function decodeV3(uri:string,id:number):MetadataV3{
 const base=decodeMetadata(uri,id),extra={set:'',number:'',variant:''};
 try{if(uri.startsWith('data:application/json,')&&uri.length<=2048){const o=JSON.parse(decodeURIComponent(uri.slice(22)));for(const k of ['set','number','variant'] as const)if(typeof o[k]==='string')extra[k]=o[k].slice(0,100);}}catch{}
 return {...base,...extra};
}
export function commitment(reference:string){if(reference.trim().length<8)throw new Error('ReferenceRequired');const salt=hexlify(randomBytes(32));return {salt,reference:reference.trim(),hash:keccak256(toUtf8Bytes(JSON.stringify([salt,reference.trim()])))};}
export const errorMessages:Record<string,[string,string]>={
 NoWallet:['请在安装 MetaMask 的浏览器中打开。','Open this page in a browser with MetaMask.'],TestnetOnly:['仅支持 Sepolia 或本地测试链。','Only Sepolia and local test chains are supported.'],SessionChanged:['钱包账户或网络已变化，请重新连接。','Wallet account or network changed. Reconnect.'],InvalidContracts:['请连接有效的 V3 合约地址。','Connect valid V3 contract addresses.'],WrongVersion:['需要正确关联的 V3 合约；V2 地址无法用于此版本。','Linked V3 contracts are required; V2 addresses are incompatible.'],MetadataRequired:['请填写卡名、系列、卡号、版本和评级分数。','Enter name, set, card number, variant and grade.'],InvalidCertificate:['证书编号须为 4–50 位大写字母、数字或连字符。','Certificate must be 4–50 uppercase letters, digits or hyphens.'],MetadataTooLong:['卡片资料超过链上长度限制。','Card metadata exceeds the on-chain size limit.'],ReferenceRequired:['请填写至少 8 位的演示资料编号。','Enter a demo evidence reference of at least 8 characters.'],InvalidAddress:['地址无效。','Invalid address.'],TooManyCards:['此课程界面最多读取 100 张凭证。','This course interface supports up to 100 receipts.'],ArtifactsMissing:['无法读取合约构建文件。','Contract artifacts are unavailable.'],PositiveAmount:['请输入大于零的测试币金额。','Enter a positive test ETH amount.'],InvalidWindows:['时间窗口须为 60 秒至 30 天。','Windows must be between 60 seconds and 30 days.']};
export function explainV3(e:unknown,lang:Language){const x=e as {code?:string|number;reason?:string;shortMessage?:string;message?:string};if(x.code===4001||x.code==='ACTION_REJECTED')return lang==='zh'?'已取消钱包操作。':'Wallet request cancelled.';const raw=x.reason||x.shortMessage||x.message||'Unknown error';const pair=errorMessages[raw];if(pair)return pair[lang==='zh'?0:1];return (lang==='zh'?'交易未完成，请检查权限、状态和余额。详情：':'Operation failed. Check permissions, state and balance. Details: ')+raw;}

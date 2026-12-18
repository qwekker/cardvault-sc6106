'use client';
import {useEffect,useId,useMemo,useRef,useState,useSyncExternalStore,type ReactNode} from 'react';
import {BrowserProvider,Contract,ContractFactory,formatEther,parseEther,isAddress,ZeroAddress,type ContractTransactionResponse,type TransactionReceipt,type Eip1193Provider,type InterfaceAbi} from 'ethers';
import {Wallet,Layers3,ShieldCheck,RefreshCw,Download,BarChart3,PackageCheck,Store,ExternalLink,ArrowLeftRight,ChevronDown} from 'lucide-react';
import {isTestChain,shortAddress,type ChainConfig} from '../lib/chain';
import {statuses,same,encodeV3,decodeV3,marketKey,commitment,explainV3,waitForV3Receipt,type MetadataV3,type Language} from '../lib/v3';
import {aggregate,type IndexSnapshot} from '../lib/analytics';
import {createAnalyticsLoader,type AnalyticsTrigger} from '../lib/analytics-client';
import CardGallery,{CardPhotos,CatalogImage} from './card-gallery';
import {cardCatalog,catalogName,matchCatalogCard} from '../lib/card-catalog';

type Asset={id:number;holder:string;state:number;price:string;custodian:string;bond:string;meta:MetadataV3;shipBy:number;challengeEnds:number;tracking:string;delivery:string;dispute:string};
type Art={abi:InterfaceAbi;bytecode:string};
type Evidence={type:string;hash:string;chainId:number;contract:string;status:string;block?:number;gasUsed?:string};
type Injected=Eip1193Provider&{on?:(event:string,fn:()=>void)=>void;removeListener?:(event:string,fn:()=>void)=>void};
const empty={registry:'',marketplace:''},storageKey=(chain:number)=>`cardvault-v3-contracts-${chain}`;
function hasSavedConnection(chain:number){
 if(!isTestChain(chain))return false;
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey(chain))??'null');
  // A partial deployment can have just the registry. An explicitly cleared entry has neither address.
  return [saved?.registry,saved?.marketplace].some(address=>typeof address==='string'&&address.trim().length>0);
 }catch{return false;}
}
function subscribeToStorage(notify:()=>void){
 window.addEventListener('storage',notify);
 return ()=>window.removeEventListener('storage',notify);
}
const languageKey='cardvault-language';
function browserLanguage(fallback:Language):Language{
 try{
  const saved=localStorage.getItem(languageKey);
  if(saved==='zh'||saved==='en')return saved;
 }catch{/* Browser storage can be disabled. */}
 return navigator.language.toLowerCase().startsWith('zh')?'zh':fallback;
}
const ethereum=()=>(window as unknown as {ethereum?:Injected}).ethereum;
const defaultMeta:MetadataV3={...cardCatalog[0].meta};
const fee=(value:string,bps:bigint)=>{try{const p=parseEther(value);return formatEther(bps===BigInt(9500)?p-p*BigInt(300)/BigInt(10000)-p*BigInt(200)/BigInt(10000):p*bps/BigInt(10000));}catch{return '—';}};
function Field({label,children}:{label:string;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>;}

type TransactionButtonProps = {
 label:string;
 disabled:boolean;
 blocked?:boolean;
 onClick:()=>Promise<void>;
};

function TransactionButton({label,disabled,blocked=false,onClick}:TransactionButtonProps){
 return <button type="button" className="btn secondary" disabled={disabled||blocked} onClick={onClick}>
  {label}
 </button>;
}

function CatalogPicker({meta,lang,onPick}:{meta:MetadataV3;lang:Language;onPick:(meta:MetadataV3)=>void}){
 const selected=cardCatalog.find(c=>c.meta.certificate===meta.certificate&&c.meta.grader===meta.grader);
 const manual=lang==='zh'?'自行填写卡片资料':'Enter card details manually';
 return <Field label={lang==='zh'?'选择照片库中的卡片':'Choose a photographed card'}>
  <span className="catalog-picker">
   <span className="catalog-picker-display" aria-hidden="true">
    {selected?<><strong>{catalogName(selected,lang)}</strong>
     <span>{selected.meta.grader} {selected.meta.grade}</span>
     <span>#{selected.meta.certificate}</span></>:manual}
    <ChevronDown size={17}/>
   </span>
   <select value={selected?`${meta.grader}-${meta.certificate}`:''} onChange={e=>{
    const card=cardCatalog.find(c=>`${c.meta.grader}-${c.meta.certificate}`===e.target.value);
    if(card)onPick({...card.meta});
   }}>
    <option value="">{manual}</option>
    {cardCatalog.map(c=><option key={c.meta.certificate} value={`${c.meta.grader}-${c.meta.certificate}`}>
     {c.meta.certificate} · {catalogName(c,lang)} · {c.meta.grader} {c.meta.grade}
    </option>)}
   </select>
  </span>
 </Field>;
}

function AnalyticsTable({title,lang,children}:{title:string;lang:Language;children:ReactNode}){
 const wrap=useRef<HTMLDivElement>(null),table=useRef<HTMLTableElement>(null);
 const [scrollable,setScrollable]=useState(false);
 const heading=useId(),hint=useId();
 useEffect(()=>{
  const box=wrap.current,content=table.current;
  if(!box||!content)return;
  // Language and data can change the table width without resizing its container.
  const observer=new ResizeObserver(()=>setScrollable(box.scrollWidth>box.clientWidth));
  observer.observe(box);
  observer.observe(content);
  return ()=>observer.disconnect();
 },[]);
 return <>
  <div className="analytics-table-heading">
   <h3 id={heading}>{title}</h3>
   {scrollable&&<small className="table-scroll-hint" id={hint}><ArrowLeftRight size={16} aria-hidden="true"/>
    {lang==='zh'?'左右滑动查看全部列':'Scroll horizontally to see all columns'}
   </small>}
  </div>
  <div ref={wrap} className="table-wrap" role="region" aria-labelledby={heading}
   aria-describedby={scrollable?hint:undefined} tabIndex={scrollable?0:undefined}>
   <table ref={table}>{children}</table>
  </div>
 </>;
}

export default function ChainLabV3({assetBase='/',staticMode=false,initialLanguage='en'}:{assetBase?:string;staticMode?:boolean;initialLanguage?:Language}){
 // The server cannot see localStorage. Keep the initial markup stable for hydration.
 const preference=useSyncExternalStore<Language|null>(subscribeToStorage,()=>browserLanguage(initialLanguage),()=>null);
 const [chosenLanguage,setChosenLanguage]=useState<Language|null>(null);
 const languagePending=preference===null&&chosenLanguage===null;
 const lang=chosenLanguage??preference??initialLanguage,t=(zh:string,en:string)=>lang==='zh'?zh:en;
 const [account,setAccount]=useState(''),[chain,setChain]=useState(0),[config,setConfig]=useState<ChainConfig>(empty),[inputs,setInputs]=useState<ChainConfig>(empty);
 const [assets,setAssets]=useState<Asset[]>([]),[ready,setReady]=useState(false),[roles,setRoles]=useState({admin:false,custodian:false,arbiter:false,marketAdmin:false});
 const [finance,setFinance]=useState({proceeds:'0',deposit:'0',reserved:'0',available:'0',compensation:'0',totalProceeds:'0',totalBonds:'0'}),[paused,setPaused]=useState({registry:false,market:false});
 const [windows,setWindows]=useState({shipping:0,challenge:0}),[blockTime,setBlockTime]=useState(0),[treasury,setTreasury]=useState('');
 const [busy,setBusy]=useState(''),[error,setError]=useState<unknown>(null),[notice,setNotice]=useState<'connected'|'updated'|'confirmed'|'changed'|'submitted'|'indexed'|''>(''),[history,setHistory]=useState<Evidence[]>([]);
 const [view,setView]=useState<'catalog'|'market'|'collection'|'custody'|'analytics'|'setup'>('catalog'),[search,setSearch]=useState(''),[selected,setSelected]=useState<number|null>(null);
 const [price,setPrice]=useState('0.001'),[bond,setBond]=useState('0.001'),[funding,setFunding]=useState('0.003'),[beneficiary,setBeneficiary]=useState(''),[reference,setReference]=useState(''),[meta,setMeta]=useState(defaultMeta);
 const [intakeOpen,setIntakeOpen]=useState(false);
 const useCatalogCard=(preset:MetadataV3)=>{setMeta({...preset});setIntakeOpen(true);setSelected(null);setView('custody');};
 const [newCustodian,setNewCustodian]=useState(''),[roleName,setRoleName]=useState('CUSTODIAN_ROLE'),[resolution,setResolution]=useState('2'),[deploymentWindow,setDeploymentWindow]=useState('300'),[platform,setPlatform]=useState('');
 const analyticsLoader=useMemo(()=>createAnalyticsLoader(assetBase,staticMode),[assetBase,staticMode]);
 const [snapshot,setSnapshot]=useState<IndexSnapshot|null>(null);
 const [analyticsStatus,setAnalyticsStatus]=useState<'idle'|'loading'|'error'>('idle');
 const analyticsBusy=analyticsStatus==='loading',analyticsError=analyticsStatus==='error';
 const arts=useRef<Record<string,Art>>({}),generation=useRef(0),inFlight=useRef(false);
 const [proofs,setProofs]=useState<ReturnType<typeof commitment>[]>([]);
 const hasLocalConnection=useSyncExternalStore(subscribeToStorage,()=>hasSavedConnection(chain),()=>false);
 useEffect(()=>{
  if(!languagePending)document.documentElement.lang=lang==='zh'?'zh-CN':'en';
 },[lang,languagePending]);
 const changeLanguage=()=>{
  const next=lang==='zh'?'en':'zh';
  setChosenLanguage(next);
  try{localStorage.setItem(languageKey,next);}catch{/* Keep the selection for this session. */}
 };
 const artifact=async(name:string)=>{if(!arts.current[name]){const res=await fetch(`${assetBase}contracts/${name}V3.json`);if(!res.ok)throw new Error('ArtifactsMissing');arts.current[name]=await res.json();}return arts.current[name];};
 const provider=()=>{const e=ethereum();if(!e)throw new Error('NoWallet');return new BrowserProvider(e,undefined,{cacheTimeout:-1});};
 const save=(c:ChainConfig,n:number)=>{setConfig(c);setInputs(c);try{localStorage.setItem(storageKey(n),JSON.stringify(c));}catch{}};
 const clearState=()=>{setReady(false);setAssets([]);setRoles({admin:false,custodian:false,arbiter:false,marketAdmin:false});setFinance({proceeds:'0',deposit:'0',reserved:'0',available:'0',compensation:'0',totalProceeds:'0',totalBonds:'0'});setSelected(null);};
 async function assertSession(p:BrowserProvider,expected=generation.current){if(expected!==generation.current||Number((await p.getNetwork()).chainId)!==chain||!same(await(await p.getSigner()).getAddress(),account))throw new Error('SessionChanged');}
 async function read(c:ChainConfig,p:BrowserProvider,a:string,expected=generation.current){
  if(!isTestChain(Number((await p.getNetwork()).chainId)))throw new Error('TestnetOnly');
  if(!isAddress(c.registry)||!isAddress(c.marketplace))throw new Error('InvalidContracts');
  const r=new Contract(c.registry,(await artifact('CardRegistry')).abi,p),m=new Contract(c.marketplace,(await artifact('CardMarketplace')).abi,p),blockTag=await p.getBlockNumber(),opts={blockTag};
  if(Number(await r.VERSION(opts))!==3||Number(await m.VERSION(opts))!==3||!same(await r.marketplace(opts),c.marketplace)||!same(await m.registry(opts),c.registry))throw new Error('WrongVersion');
  const [adminRole,custRole,arbRole,marketRole]=await Promise.all([r.ADMIN_ROLE(opts),r.CUSTODIAN_ROLE(opts),r.ARBITER_ROLE(opts),m.ADMIN_ROLE(opts)]);
  const [admin,custodian,arbiter,marketAdmin,count,credit,deposited,reserved,claim,rp,mp,shipWindow,challengeWindow,platformAddress,totalCredit,totalBond,block]=await Promise.all([r.hasRole(adminRole,a,opts),r.hasRole(custRole,a,opts),r.hasRole(arbRole,a,opts),m.hasRole(marketRole,a,opts),r.nextId(opts),m.proceeds(a,opts),r.bondDeposits(a,opts),r.reservedBond(a,opts),r.compensation(a,opts),r.paused(opts),m.paused(opts),r.shippingWindow(opts),r.challengeWindow(opts),m.treasury(opts),m.totalProceeds(opts),r.totalBondDeposits(opts),p.getBlock(blockTag)]);
  if(Number(count)>101)throw new Error('TooManyCards');
  const list=await Promise.all(Array.from({length:Number(count)-1},async(_,i)=>{const id=i+1,[rec,offer,w]=await Promise.all([r.records(id,opts),m.listings(id,opts),r.withdrawals(id,opts)]),state=Number(rec.state);return {id,holder:state===4||state===8?'':await r.ownerOf(id,opts),state,price:formatEther(offer.price),custodian:rec.custodian,bond:formatEther(rec.bond),meta:decodeV3(rec.metadataURI,id),shipBy:Number(w.shipBy),challengeEnds:Number(w.challengeEnds),tracking:w.trackingCommitment,delivery:rec.deliveryCommitment,dispute:w.disputeCommitment};}));
  if(expected!==generation.current)throw new Error('SessionChanged');
  setAssets(list);setRoles({admin,custodian,arbiter,marketAdmin});setFinance({proceeds:formatEther(credit),deposit:formatEther(deposited),reserved:formatEther(reserved),available:formatEther(deposited-reserved),compensation:formatEther(claim),totalProceeds:formatEther(totalCredit),totalBonds:formatEther(totalBond)});setPaused({registry:rp,market:mp});setTreasury(platformAddress);setWindows({shipping:Number(shipWindow),challenge:Number(challengeWindow)});setBlockTime(block?.timestamp||0);setReady(true);
 }
 async function run(label:string,fn:(p:BrowserProvider,expected:number)=>Promise<void>){
  if(inFlight.current)return;inFlight.current=true;setBusy(label);setError(null);setNotice('');const expected=generation.current;
  try{const p=provider();try{if(!isTestChain(Number((await p.getNetwork()).chainId)))throw new Error('TestnetOnly');await assertSession(p,expected);await fn(p,expected);}finally{p.destroy();}}catch(e){setError(e);}finally{inFlight.current=false;setBusy('');}
 }
 async function connect(){
  if(inFlight.current)return;inFlight.current=true;setBusy(t('连接钱包','Connecting wallet'));setError(null);setNotice('');clearState();
  const expected=++generation.current;
  try{const p=provider();try{await p.send('eth_requestAccounts',[]);const a=await(await p.getSigner()).getAddress(),n=Number((await p.getNetwork()).chainId);if(expected!==generation.current)throw new Error('SessionChanged');if(!isTestChain(n))throw new Error('TestnetOnly');setAccount(a);setChain(n);setBeneficiary(a);setPlatform(a);
   let c=empty;try{const local=localStorage.getItem(storageKey(n));if(local)c=JSON.parse(local);else{const res=await fetch(`${assetBase}deployments/v3.json`);if(res.ok){const published=await res.json() as ChainConfig & {version:number;chainId:number;status:string};if(published.version===3&&published.chainId===n&&published.status==='deployed')c=published;}}}catch{}
   if(expected!==generation.current)throw new Error('SessionChanged');setConfig(c);setInputs(c);if(c.registry&&c.marketplace)await read(c,p,a,expected);else setView('setup');setNotice('connected');
  }finally{p.destroy();}}catch(e){setError(e);}finally{inFlight.current=false;setBusy('');}
 }
 useEffect(()=>{const e=ethereum();const invalidate=()=>{generation.current++;setAccount('');setChain(0);clearState();setNotice('changed');};e?.on?.('accountsChanged',invalidate);e?.on?.('chainChanged',invalidate);e?.on?.('disconnect',invalidate);return()=>{e?.removeListener?.('accountsChanged',invalidate);e?.removeListener?.('chainChanged',invalidate);e?.removeListener?.('disconnect',invalidate);};},[]);
 async function recordTx(label:string,tx:ContractTransactionResponse|null,target:string):Promise<TransactionReceipt>{
  if(!tx)throw new Error(t('未收到交易响应。','Missing transaction response.'));
  const item:Evidence={type:label,hash:tx.hash,chainId:chain,contract:target,status:'pending'};setHistory(h=>[item,...h]);setNotice('submitted');
  try{
   const receipt=await waitForV3Receipt(tx);
   setHistory(h=>h.map(x=>x.hash===tx.hash?{...x,hash:receipt.hash,status:'confirmed',block:receipt.blockNumber,gasUsed:String(receipt.gasUsed)}:x));
   return receipt;
  }catch(e){
   setHistory(h=>h.map(x=>x.hash===tx.hash?{...x,status:'failed'}:x));
   throw e;
  }
 }
 const transact=(label:string,target:'registry'|'marketplace',token:number|null,value:string,fn:(r:Contract,m:Contract)=>Promise<ContractTransactionResponse>)=>run(label,async(p,expected)=>{
  await read(config,p,account,expected);await assertSession(p,expected);
  if(!window.confirm(`${label}\n${t('网络','Network')}: ${chain===11155111?'Sepolia':chain}\n${t('账户','Account')}: ${account}\n${t('合约','Contract')}: ${config[target]}\n${token?`#${token}\n`:''}${value} ${t('测试 ETH，另需 Gas','test ETH + gas')}\n${t('请在 MetaMask 核对并签名。','Review and sign in MetaMask.')}`))return;
  const signer=await p.getSigner(),r=new Contract(config.registry,(await artifact('CardRegistry')).abi,signer),m=new Contract(config.marketplace,(await artifact('CardMarketplace')).abi,signer);await assertSession(p,expected);
  const tx=await fn(r,m);await recordTx(label,tx,config[target]);await read(config,p,account,expected);setNotice('confirmed');
 });
 const deploy=()=>run(t('部署 V3','Deploy V3'),async(p,expected)=>{
  const seconds=Number(deploymentWindow);if(!Number.isInteger(seconds)||seconds<60||seconds>2592000)throw new Error('InvalidWindows');if(!isAddress(platform)||platform===ZeroAddress)throw new Error('InvalidAddress');
  if(!window.confirm(t(`部署并关联两份 V3 合约，最多 3 次钱包确认。发货期限和挑战期各 ${seconds} 秒。平台收款地址：${platform}`,`Deploy and link two V3 contracts, up to 3 wallet confirmations. Shipping and challenge windows: ${seconds} seconds each. Platform treasury: ${platform}`)))return;
  const signer=await p.getSigner();const c={...config};
  if(c.registry){const existing=new Contract(c.registry,(await artifact('CardRegistry')).abi,signer);if(Number(await existing.VERSION())!==3)throw new Error('WrongVersion');}
  if(!c.registry){await assertSession(p,expected);const a=await artifact('CardRegistry'),r=await new ContractFactory(a.abi,a.bytecode,signer).deploy(seconds,seconds);await recordTx('Deploy CardRegistryV3',r.deploymentTransaction(),await r.getAddress());c.registry=await r.getAddress();save(c,chain);}
  if(!c.marketplace){await assertSession(p,expected);const a=await artifact('CardMarketplace'),m=await new ContractFactory(a.abi,a.bytecode,signer).deploy(c.registry,platform);await recordTx('Deploy CardMarketplaceV3',m.deploymentTransaction(),await m.getAddress());c.marketplace=await m.getAddress();save(c,chain);}
  await assertSession(p,expected);const r=new Contract(c.registry,(await artifact('CardRegistry')).abi,signer);if(await r.marketplace()===ZeroAddress)await recordTx('Link V3 contracts',await r.setMarketplace(c.marketplace),c.registry);
  await read(c,p,account,expected);setNotice('confirmed');setView('custody');
 });
 const positive=(s:string)=>{const v=parseEther(s);if(v<=BigInt(0))throw new Error('PositiveAmount');return v;};
 const commit=()=>{const value=commitment(reference);setProofs(previous=>[...previous,value]);return value.hash;};
 function download(name:string,data:unknown){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
 const exportEvidence=()=>download(`CardVault-V3-${chain}.json`,{version:3,exportedAt:new Date().toISOString(),chainId:chain,...config,account,windows,transactions:history,assets,limitations:'Browser-session observations. Independently verify receipts. No real physical shipment is proven.'});
 useEffect(()=>analyticsLoader.cancel,[analyticsLoader]);
 async function loadAnalytics(reason:AnalyticsTrigger){
  const request=analyticsLoader.start(reason);
  if(!request)return;
  setAnalyticsStatus('loading');
  try{
   const result=await request.result;
   if(request.signal.aborted)return;
   setSnapshot(result);
   setAnalyticsStatus('idle');
   if(request.sync)setNotice('indexed');
  }catch{
   if(!request.signal.aborted)setAnalyticsStatus('error');
  }
 }
 function openWorkspace(next:typeof view){
  setView(next);
  setSelected(null);
  if(next==='analytics'&&(view!==next||analyticsError))void loadAnalytics('open');
 }
 const selectedAsset=assets.find(a=>a.id===selected),disabled=!!busy||!ready||!account;
 const searchTerm=search.trim().toLowerCase();
 const filtered=assets.filter(a=>view==='market'?a.state===2:view==='collection'?same(a.holder,account):roles.admin||roles.arbiter||same(a.custodian,account)).filter(a=>`${a.meta.name} ${a.meta.certificate} ${a.id}`.toLowerCase().includes(searchTerm));
 const stats=snapshot?aggregate(snapshot):null;
 const formatDate=(seconds:number)=>seconds?new Date(seconds*1000).toLocaleString(lang==='zh'?'zh-CN':'en-GB'):'—';
 const notices={connected:t('钱包已连接。','Wallet connected.'),updated:t('链上状态已更新。','On-chain state refreshed.'),confirmed:t('交易已确认，状态已刷新。','Transaction confirmed and state refreshed.'),changed:t('账户或网络已变化，请重新连接。','Account or network changed. Reconnect your wallet.'),submitted:t('交易已提交，等待确认。','Transaction submitted. Waiting for confirmation.'),indexed:t('已读取行情索引进度。','Analytics index progress loaded.')};
 const evidenceField=<Field label={t('演示资料编号（不少于 8 位，不含个人信息）','Demo evidence reference (8+ characters, no personal data)')}><input value={reference} onChange={e=>setReference(e.target.value)} placeholder="DEMO-TRACK-1001"/></Field>;
 return <main className="onchain-shell" aria-busy={languagePending}>
 <nav className="onchain-nav"><a className="wordmark" href={assetBase}>▣ CardVault <span>{t('卡藏','V3')}</span></a><div><span className="badge">SC6106 · {t('测试网','TESTNET')}</span><button className="btn secondary language-toggle" onClick={changeLanguage} disabled={!!busy} aria-label={t('切换为英文','Switch to Chinese')}>{lang==='zh'?'English':'中文'}</button></div></nav>
 <header className="onchain-hero"><div><span className="eyebrow">{t('真实世界资产托管与结算','REAL-WORLD ASSET CUSTODY & SETTLEMENT')}</span><h1>{t('凭证流转，','Trade the receipt.')}<br/>{t('实物留库。','Keep the asset in custody.')}</h1><p>{t('以第三方评级卡为试点。买家付款时，链上凭证同步转移。托管方预留保证金，持有人可申请提货或发起争议。','Graded collectibles are the pilot assets. Payment and receipt transfer settle together on-chain. The custodian posts collateral and the holder can request delivery or raise a dispute.')}</p><div className="action-row"><button className="btn primary" disabled={!!busy} onClick={connect}><Wallet size={18}/>{account?shortAddress(account):t('连接 MetaMask','Connect MetaMask')}</button><span className="outlined-tag">{chain===11155111?'Sepolia':chain?`Local ${chain}`:t('未连接','Not connected')}</span></div></div><div className="hero-card-photos" aria-label={t('PSA 主演示卡片','PSA main demonstration cards')}>{[cardCatalog[0],cardCatalog[2]].map(c=><CatalogImage key={c.meta.certificate} card={c} assetBase={assetBase} variant="hero" alt={`${catalogName(c,lang)} · PSA ${c.meta.grade}`}/>)}<span>PSA · {t('主流程演示','MAIN DEMONSTRATION')}</span></div></header>
 <div className="onchain-stats"><div><Store/><span>{t('当前挂牌','Active listings')}<strong>{assets.filter(a=>a.state===2).length}</strong></span></div><div><Layers3/><span>{t('我的寄存','My receipts')}<strong>{assets.filter(a=>same(a.holder,account)).length}</strong></span></div><div><PackageCheck/><span>{t('待完成提卡','Open redemptions')}<strong>{assets.filter(a=>[3,5,6,7].includes(a.state)).length}</strong></span></div><div><Wallet/><span>{t('我的待领款','My proceeds')}<strong>{finance.proceeds} <small>{t('测试 ETH','test ETH')}</small></strong></span></div></div>
 <div className="note"><ShieldCheck size={20}/><span>{t('课程测试网演示。所有金额为测试 ETH，卡片资料为演示输入；链上记录不能证明实物真伪或实际物流。','Course testnet demonstration. All amounts are test ETH and card details are demo inputs. On-chain records do not prove authenticity or physical delivery.')}</span></div>
 {!!error&&<div className="error-banner" role="alert">{explainV3(error,lang)}</div>}{notice&&<div className="notice" role="status">{notices[notice]}</div>}
 <div className="onchain-toolbar"><div className="chain-tabs" role="tablist" aria-label={t('工作区','Workspace')}>{(['catalog','market','collection','custody','analytics','setup'] as const).map((v,i)=><button role="tab" aria-selected={view===v} className={view===v?'active':''} key={v} onClick={()=>openWorkspace(v)}>{[t('卡片图鉴','Card gallery'),t('交易市场','Marketplace'),t('我的资产','My assets'),t('托管工作台','Custody'),t('市场行情','Analytics'),t('连接与部署','Setup')][i]}</button>)}</div><button className="btn secondary" disabled={disabled} onClick={()=>run(t('刷新','Refresh'),async(p,g)=>{await read(config,p,account,g);setNotice('updated');})}><RefreshCw size={16}/>{t('刷新状态','Refresh state')}</button></div>
 {(paused.registry||paused.market)&&<div className="error-banner">{t('新增入库或交易已暂停；提现、申诉和交付善后仍可进行。','New intake or trading is paused. Withdrawals, disputes and delivery resolution remain available.')}</div>}
 {view==='catalog'&&<CardGallery lang={lang} assetBase={assetBase} onIntake={useCatalogCard}/>}
 {view==='setup'&&<section className="panel"><h2>{t('连接 CardVault V3','Connect CardVault V3')}</h2><p>{t('V3 使用独立合约，V2 地址和历史证据保留在项目中。','V3 uses new contracts. V2 addresses and evidence remain archived in the project.')}</p><div className="form-grid"><Field label="CardRegistryV3"><input value={inputs.registry} onChange={e=>setInputs({...inputs,registry:e.target.value})} placeholder="0x…"/></Field><Field label="CardMarketplaceV3"><input value={inputs.marketplace} onChange={e=>setInputs({...inputs,marketplace:e.target.value})} placeholder="0x…"/></Field></div><div className="action-row"><button className="btn primary" disabled={!!busy||!account} onClick={()=>run(t('连接合约','Connect contracts'),async(p,g)=>{clearState();await read(inputs,p,account,g);save(inputs,chain);setView('market');setNotice('connected');})}>{t('连接已有合约','Connect contracts')}</button><button className="btn secondary" disabled={!!busy||!hasLocalConnection} onClick={()=>{save(empty,chain);clearState();}}>{t('清除本机连接','Clear local connection')}</button></div>
 <details className="v3-details"><summary>{t('部署新的测试网合约','Deploy testnet contracts')}</summary><div className="form-grid"><Field label={t('平台收款地址（部署后固定）','Platform treasury (immutable)')}><input value={platform} onChange={e=>setPlatform(e.target.value)}/></Field><Field label={t('发货期限与挑战期（各自）','Shipping and challenge windows (each)')}><select value={deploymentWindow} onChange={e=>setDeploymentWindow(e.target.value)}><option value="300">{t('课堂演示：5 分钟','Classroom demo: 5 minutes')}</option><option value="604800">{t('完整窗口：7 天','Full window: 7 days')}</option></select></Field></div><p>{t('五分钟仅用于课堂演示。部署者初始拥有管理员、托管方及仲裁员权限。已部署合约的时间窗口不会随本页选择改变。','Five minutes is for classroom demonstrations only. The deployer initially receives administrator, custodian and arbiter roles. This selection does not change deployed contracts.')}</p><button className="btn primary" disabled={!!busy||!account} onClick={deploy}>{config.registry?t('继续部署 / 校验','Resume deployment / verify'):t('部署 V3','Deploy V3')}</button></details>
 {ready&&<p className="address-note">{t('平台地址','Treasury')}: {treasury}<br/>{t('发货期限 / 挑战期','Shipping / challenge window')}: {windows.shipping}s / {windows.challenge}s</p>}</section>}
 {view==='analytics'&&<section className="v3-analytics"><div className="section-heading compact"><div><h2><BarChart3 size={24}/> {t('市场行情','Market analytics')}</h2><p>{t('链上成交历史 · 30 天统计窗口 · 测试 ETH','On-chain sales · 30-day window · test ETH')}</p></div><button className="btn secondary" disabled={analyticsBusy} onClick={()=>void loadAnalytics('refresh')}>{analyticsBusy?t('读取中…','Loading…'):staticMode?t('刷新快照','Refresh snapshot'):t('同步链上事件','Sync on-chain events')}</button></div>
 {analyticsError&&<div className="notice">{t('行情暂不可用，请稍后重试。交易功能仍可独立使用。','Analytics is unavailable. Retry later; wallet trading remains independent.')}</div>}
 {analyticsBusy&&!snapshot?<p role="status" className="chain-empty">{t('正在读取行情…','Loading market data…')}</p>:!stats||!snapshot?<div className="chain-empty"><BarChart3 size={38}/><h3>{t('等待 V3 成交数据','Waiting for V3 trade data')}</h3><p>{t('完成 V3 部署并配置索引后，这里将展示经链上事件核验的统计。不会使用虚构价格填充图表。','After V3 deployment and index configuration, this view will show statistics from verified events. No fabricated prices are shown.')}</p></div>:<><div className="v3-metric-grid"><div><span>{t('成交额','Trading volume')}</span><strong>{formatEther(stats.volume)}</strong><small>{t('测试 ETH','test ETH')} · {stats.trades} {t('笔','trades')}</small></div><div><span>{t('托管库存参考估值','Estimated custody inventory')}</span><strong>{formatEther(stats.estimated)}</strong><small>{t('参考值，不是 TVL','Reference estimate, not TVL')}</small></div><div><span>{t('有价格参考的库存','Inventory price coverage')}</span><strong>{stats.priced} / {stats.active}</strong><small>{stats.unpriced} {t('张暂无估值','cards unpriced')}</small></div><div><span>{t('换手率代理指标','Turnover proxy')}</span><strong>{stats.turnoverProxy===null?'—':stats.turnoverProxy.toFixed(2)+'×'}</strong><small>{t('30 天成交笔数 ÷ 当前在库数','30-day trades ÷ current inventory')}</small></div></div>
 <div className="note"><span>{t('行情来自本项目测试交易，不是市场价格预言机。均价可能受到样本不足或刷量影响；库存按同组成交中位数估算，包含已锁定待交付的卡片。','These are project test trades, not a market-price oracle. Sparse samples and wash trades can distort prices. Inventory uses each comparable group’s median, including locked cards awaiting delivery.')}</span></div>
 <section className="panel"><AnalyticsTable title={t('同款同评级成交','Comparable-card sales')} lang={lang}><thead><tr>{[t('卡片分组','Card group'),t('样本数','Samples'),t('均价','Mean'),t('中位数','Median'),t('最近成交','Last sale')].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{stats.markets.map(g=><tr key={g.key}><td>{g.name}<small className="v3-group-key">{shortAddress(g.key)}</small></td><td>{g.samples}</td><td>{formatEther(g.mean)}</td><td>{formatEther(g.median)}</td><td>{formatDate(g.lastTrade)}</td></tr>)}</tbody></AnalyticsTable>{!stats.markets.length&&<p>{t('统计窗口内没有成交。','No sales in the selected window.')}</p>}</section>
 <section className="panel"><AnalyticsTable title={t('托管方库存','Custodian inventory')} lang={lang}><thead><tr>{[t('托管方','Custodian'),t('在库','Inventory'),t('有估值','Priced'),t('参考估值','Estimated value')].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{stats.custodians.map(c=><tr key={c.custodian}><td title={c.custodian}>{shortAddress(c.custodian)}</td><td>{c.cards}</td><td>{c.priced}</td><td>{formatEther(c.estimated)} test ETH</td></tr>)}</tbody></AnalyticsTable></section>
 <p className="address-note">{t('索引区块','Indexed block')} {snapshot.indexedBlock} · {snapshot.confirmations} {t('确认深度','confirmations')} · {snapshot.complete?t('已追上确认区块','Caught up to confirmed head'):t('同步中，请再次同步','Catching up; sync again')}<br/>{t('统计截止','Statistics as of')}: {formatDate(snapshot.blockTime)} · {t('数据链','Data chain')}: {snapshot.chainId}{staticMode?' · '+t('静态导出快照','Static exported snapshot'):''}</p></>}
 </section>}
 {['market','collection','custody'].includes(view)&&<>
 <div className="section-heading compact"><div><h2>{view==='market'?t('发现下一张收藏','Find your next collectible'):view==='collection'?t('卡片与可提现余额','Receipts and balances'):t('核验入库与实物交付','Intake and physical delivery')}</h2><p>{view==='market'?t('价格透明，95/3/2 分账，担保额度可见。','Transparent prices, 95/3/2 settlement and visible collateral.'):t('每次操作均由当前钱包权限及合约状态校验。','Every action is checked against wallet permissions and contract state.')}</p></div><Field label={t('搜索卡片','Search cards')}><input value={search} placeholder={t('名称、证书、凭证编号','Name, certificate, receipt ID')} onChange={e=>setSearch(e.target.value)}/></Field></div>
 {view==='custody'&&<details className="panel" open={roles.custodian||intakeOpen}><summary>{t('登记已评级单卡','Register a graded card')}</summary><CatalogPicker meta={meta} lang={lang} onPick={setMeta}/><div className="form-grid"><Field label={t('卡片名称','Card name')}><input value={meta.name} maxLength={60} onChange={e=>setMeta({...meta,name:e.target.value})}/></Field><Field label={t('初始持有人','Initial holder')}><input value={beneficiary} onChange={e=>setBeneficiary(e.target.value)}/></Field><Field label={t('类别','Category')}><select value={meta.category} onChange={e=>setMeta({...meta,category:e.target.value as MetadataV3['category']})}><option value="pokemon">Pokémon</option><option value="sports">{t('球星卡','Sports')}</option><option value="other">{t('其他收藏卡','Other collectibles')}</option></select></Field>{(['year','set','number','variant','grade','certificate'] as const).map((k,i)=><Field key={k} label={[t('年份','Year'),t('系列','Set'),t('卡号','Card number'),t('版本 / 平行卡','Variant / parallel'),t('评级分数','Grade'),t('证书编号','Certificate')][i]}><input maxLength={50} value={meta[k]} onChange={e=>setMeta({...meta,[k]:k==='certificate'?e.target.value.toUpperCase():e.target.value})}/></Field>)}<Field label={t('评级机构','Grading company')}><select value={meta.grader} onChange={e=>setMeta({...meta,grader:e.target.value})}>{['PSA','BGS','CGC','SGC'].map(x=><option key={x}>{x}</option>)}</select></Field><Field label={t('本卡保证金额度（测试 ETH）','Card collateral (test ETH)')}><input value={bond} onChange={e=>setBond(e.target.value)}/></Field></div><p>{t('先缴纳保证金，再登记卡片。登记会占用该额度直到交付或赔付完成；挂牌价不得超过担保额度。资料由托管方核验，分组依据类别、年份、系列、卡号、版本、评级机构和分数。','Deposit collateral before intake. Registration reserves the amount until delivery or compensation; listing price cannot exceed it. The custodian verifies metadata. Comparable groups use category, year, set, number, variant, grader and grade.')}</p><TransactionButton disabled={disabled} blocked={!roles.custodian||paused.registry}
   label={t('登记并创建凭证','Register and mint receipt')}
   onClick={()=>transact(t('核验入库','Register card'),'registry',null,'0',r=>{if(!isAddress(beneficiary))throw new Error('InvalidAddress');return r.register(beneficiary,meta.grader,meta.certificate,encodeV3(meta),marketKey(meta),positive(bond));})} /></details>}
 <div className="chain-card-grid">{filtered.map(a=><button className={`chain-card ${selected===a.id?'selected':''}`} key={a.id} onClick={()=>setSelected(a.id)}>{matchCatalogCard(a.meta)?<div className="chain-photo-preview"><CatalogImage card={matchCatalogCard(a.meta)!} assetBase={assetBase} variant="preview" alt={`${a.meta.name} · ${a.meta.grader} ${a.meta.grade} · ${a.meta.certificate}`}/></div>:<div className={`slab-illustration ${a.meta.category}`}><div className="slab-label"><span>{a.meta.grader} · {a.meta.year}<strong>{a.meta.name}</strong></span><b>{a.meta.grade}</b></div><div className="slab-art"><span>{a.meta.category==='sports'?'★':'✦'}</span><small>{t('演示凭证插图','ILLUSTRATIVE RECEIPT')}</small></div><div className="slab-cert">{a.meta.certificate}</div></div>}<div className="chain-card-copy"><div><span className="badge">{statuses[lang][a.state]}</span><small>#{a.id}</small></div><h3>{a.meta.name}</h3><p>{a.meta.set} · #{a.meta.number} · {a.meta.variant}</p><strong>{a.state===2?`${a.price} test ETH`:t('查看凭证','View receipt')}</strong><p>{t('担保额度','Collateral')}: {a.bond} test ETH</p></div></button>)}</div>
 {!filtered.length&&<div className="chain-empty"><Layers3 size={40}/><h3>{ready?t('此视图暂无卡片','No cards in this view'):t('连接钱包，查看寄存卡片','Connect a wallet to view receipts')}</h3><p>{ready?t('托管方登记后，持有人可以挂牌或申请提卡。','After custodian intake, the holder can list or redeem a card.'):t('需要 MetaMask、Sepolia 测试币和两份关联的 V3 合约。','You need MetaMask, Sepolia test ETH and two linked V3 contracts.')}</p><button className="btn secondary" onClick={()=>setView(ready?'custody':'setup')}>{ready?t('前往托管工作台','Open custody workspace'):t('连接与部署','Open setup')}</button></div>}
 {selectedAsset&&<section className="panel selected-asset"><div className="section-heading compact"><div><span className="eyebrow dark">{t('寄存凭证','RECEIPT')} #{selectedAsset.id}</span><h2>{selectedAsset.meta.name}</h2><p>{statuses[lang][selectedAsset.state]} · {selectedAsset.meta.grader} {selectedAsset.meta.grade}</p></div><button className="btn secondary" onClick={()=>setSelected(null)}>{t('收起','Close')}</button></div>{matchCatalogCard(selectedAsset.meta)&&<div className="receipt-photo"><CardPhotos key={selectedAsset.id} card={matchCatalogCard(selectedAsset.meta)!} lang={lang} assetBase={assetBase}/></div>}<p className="address-note">{t('持有人','Holder')}: {selectedAsset.holder||t('凭证已销毁','Receipt burned')}<br/>{t('托管方','Custodian')}: {selectedAsset.custodian}<br/>{t('锁定担保额度 / 赔付上限','Reserved collateral / compensation cap')}: {selectedAsset.bond} test ETH</p>
 {same(selectedAsset.holder,account)&&selectedAsset.state===1&&<><div className="chain-actions"><Field label={t('挂牌价（测试 ETH）','Listing price (test ETH)')}><input value={price} onChange={e=>setPrice(e.target.value)}/></Field><TransactionButton disabled={disabled} blocked={paused.registry||paused.market}
   label={t('固定价格挂牌','List at fixed price')}
   onClick={()=>transact(t('挂牌','List'),'marketplace',selectedAsset.id,'0',(_,m)=>m.list(selectedAsset.id,positive(price)))} /></div><div className="v3-fee-split"><span>{t('卖家','Seller')}: {fee(price,BigInt(9500))}</span><span>{t('平台','Platform')}: {fee(price,BigInt(300))}</span><span>{t('托管方','Custodian')}: {fee(price,BigInt(200))}</span><small>{t('测试 ETH；整数舍入余数归卖家','test ETH; integer rounding remainder goes to seller')}</small></div><div className="chain-actions">{evidenceField}<TransactionButton disabled={disabled}
   label={t('申请实物提卡','Request redemption')}
   onClick={()=>transact(t('申请提卡','Request redemption'),'registry',selectedAsset.id,'0',r=>r.requestWithdrawal(selectedAsset.id,commit()))} /></div></>}
 {selectedAsset.state===2&&<><p>{t('成交分账','Settlement')}: 95% {t('卖家','seller')} · 3% {t('平台','platform')} · 2% {t('托管方','custodian')}</p><div className="action-row">{same(selectedAsset.holder,account)?<TransactionButton disabled={disabled}
   label={t('取消挂牌','Cancel listing')}
   onClick={()=>transact(t('取消挂牌','Cancel listing'),'marketplace',selectedAsset.id,'0',(_,m)=>m.cancel(selectedAsset.id))} />:<TransactionButton disabled={disabled} blocked={paused.registry||paused.market}
   label={`${t('购买','Buy')} · ${selectedAsset.price} test ETH`}
   onClick={()=>transact(t('购买卡片','Buy card'),'marketplace',selectedAsset.id,selectedAsset.price,(_,m)=>m.buy(selectedAsset.id,parseEther(selectedAsset.price),{value:parseEther(selectedAsset.price)}))} />}</div></>}
 {[3,5,6,7].includes(selectedAsset.state)&&<div className="v3-deadlines"><span>{t('最迟发货','Ship by')}: {formatDate(selectedAsset.shipBy)}</span><span>{t('挑战期结束','Challenge ends')}: {formatDate(selectedAsset.challengeEnds)}</span><small>{t('按最近读取的链上时间判断；到期后需刷新并发送结算交易。','Eligibility uses the last-read block time. Refresh and submit a transaction after a deadline.')}</small></div>}
 {selectedAsset.state===3&&<div className="action-row">{same(selectedAsset.holder,account)&&<TransactionButton disabled={disabled}
   label={t('取消申请','Cancel request')}
   onClick={()=>transact(t('取消提卡','Cancel redemption'),'registry',selectedAsset.id,'0',r=>r.cancelWithdrawal(selectedAsset.id))} />}{same(selectedAsset.custodian,account)&&roles.custodian&&<TransactionButton disabled={disabled} blocked={blockTime>selectedAsset.shipBy}
   label={t('受理并锁定备货','Accept and prepare')}
   onClick={()=>transact(t('受理提卡','Prepare redemption'),'registry',selectedAsset.id,'0',r=>r.prepareWithdrawal(selectedAsset.id))} />}</div>}
 {selectedAsset.state===5&&same(selectedAsset.custodian,account)&&roles.custodian&&<div className="chain-actions">{evidenceField}<TransactionButton disabled={disabled} blocked={blockTime>selectedAsset.shipBy}
   label={t('登记发货','Mark shipped')}
   onClick={()=>transact(t('登记发货','Mark shipped'),'registry',selectedAsset.id,'0',r=>r.markShipped(selectedAsset.id,commit()))} /></div>}
 {selectedAsset.state===6&&<div className="action-row">{same(selectedAsset.holder,account)&&<TransactionButton disabled={disabled}
   label={t('确认收到实物并核销','Confirm receipt and burn')}
   onClick={()=>transact(t('确认收货并核销（不可撤销）','Confirm receipt and burn (irreversible)'),'registry',selectedAsset.id,'0',r=>r.confirmReceipt(selectedAsset.id))} />}<TransactionButton disabled={disabled} blocked={blockTime<=selectedAsset.challengeEnds}
   label={t('挑战期结束后结算','Finalize after challenge')}
   onClick={()=>transact(t('超时核销','Finalize after timeout'),'registry',selectedAsset.id,'0',r=>r.finalizeAfterTimeout(selectedAsset.id))} /></div>}
 {same(selectedAsset.holder,account)&&((selectedAsset.state===6&&blockTime<=selectedAsset.challengeEnds)||([3,5].includes(selectedAsset.state)&&blockTime>selectedAsset.shipBy))&&<div className="chain-actions">{evidenceField}<TransactionButton disabled={disabled}
   label={t('提出争议并冻结结算','Dispute and freeze settlement')}
   onClick={()=>transact(t('提出争议','Open dispute'),'registry',selectedAsset.id,'0',r=>r.openDispute(selectedAsset.id,commit()))} /></div>}
 {selectedAsset.state===7&&<><p>{t('凭证与该卡保证金额度已冻结。仲裁员需要核验链下证据；赔付由托管方预存保证金承担，不会撤回已经支付给卖家的成交款。','The receipt and its collateral are frozen. An arbiter must review off-chain evidence. Compensation uses custodian collateral; completed seller proceeds are not clawed back.')}</p>{roles.arbiter&&<div className="form-grid"><Field label={t('仲裁结果','Resolution')}><select value={resolution} onChange={e=>setResolution(e.target.value)}><option value="2">{t('赔付持有人并销毁凭证','Compensate holder and burn')}</option><option value="1">{t('核验实物已返回库中','Verified return to vault')}</option><option value="0">{t('核验已交付买家','Verified delivery to holder')}</option></select></Field>{evidenceField}<TransactionButton disabled={disabled}
   label={t('提交仲裁结果','Resolve dispute')}
   onClick={()=>transact(t('仲裁（需已核验证据）','Resolve dispute (evidence reviewed)'),'registry',selectedAsset.id,'0',r=>r.resolveDispute(selectedAsset.id,Number(resolution),commit()))} /></div>}</>}
 {selectedAsset.state===1&&same(selectedAsset.custodian,account)&&roles.custodian&&<div className="chain-actions"><Field label={t('增加本卡担保额度（测试 ETH）','Increase card collateral (test ETH)')}><input value={bond} onChange={e=>setBond(e.target.value)}/></Field><TransactionButton disabled={disabled}
   label={t('占用更多已存保证金','Reserve additional collateral')}
   onClick={()=>transact(t('增加担保额度','Increase collateral'),'registry',selectedAsset.id,'0',r=>r.increaseCardBond(selectedAsset.id,positive(bond)))} /></div>}
 {[3,5,6,7].includes(selectedAsset.state)&&<details className="v3-details"><summary>{t('链上资料承诺','On-chain evidence commitments')}</summary><p className="address-note">{t('提卡资料','Delivery')}: {selectedAsset.delivery}<br/>{t('物流资料','Tracking')}: {selectedAsset.tracking}<br/>{t('争议资料','Dispute')}: {selectedAsset.dispute}</p><p>{t('承诺哈希不能证明资料真实。随机盐与演示编号可在页面底部单独导出，供课堂核验。','A commitment does not prove evidence is true. Export salts and demo references separately below for classroom verification.')}</p></details>}
 </section>}
 {(view==='collection'||view==='custody')&&<section className="panel"><h2>{t('资金与保证金','Funds and collateral')}</h2><div className="v3-metric-grid v3-funds-grid"><div><span>{t('可提现分账','Claimable proceeds')}</span><strong>{finance.proceeds}</strong><TransactionButton disabled={disabled} blocked={finance.proceeds==='0.0'||Number(finance.proceeds)===0}
   label={t('领取分账款','Withdraw proceeds')}
   onClick={()=>transact(t('领取分账款','Withdraw proceeds'),'marketplace',null,'0',(_,m)=>m.withdrawProceeds(account))} /></div><div><span>{t('可领取赔付','Claimable compensation')}</span><strong>{finance.compensation}</strong><TransactionButton disabled={disabled} blocked={Number(finance.compensation)===0}
   label={t('领取赔付','Claim compensation')}
   onClick={()=>transact(t('领取赔付','Claim compensation'),'registry',null,'0',r=>r.withdrawCompensation(account))} /></div><div><span>{t('已占用保证金','Reserved collateral')}</span><strong>{finance.reserved}</strong><small>{t('覆盖仍在托管中的卡片','Reserved for active custody obligations')}</small></div><div><span>{t('可提保证金','Available collateral')}</span><strong>{finance.available}</strong><small>{t('所有数值为测试 ETH','All values in test ETH')}</small></div></div>
 <div className="chain-actions"><Field label={t('保证金金额（测试 ETH）','Collateral amount (test ETH)')}><input value={funding} onChange={e=>setFunding(e.target.value)}/></Field><TransactionButton disabled={disabled}
   label={t('缴纳保证金','Deposit collateral')}
   onClick={()=>transact(t('缴纳保证金','Deposit collateral'),'registry',null,funding,r=>r.depositBond({value:positive(funding)}))} /><TransactionButton disabled={disabled}
   label={t('提取未占用保证金','Withdraw available collateral')}
   onClick={()=>transact(t('提取保证金','Withdraw collateral'),'registry',null,'0',r=>r.withdrawBond(positive(funding),account))} /></div></section>}
 {view==='custody'&&(roles.admin||roles.marketAdmin)&&<section className="panel"><h2>{t('权限与紧急控制','Roles and emergency controls')}</h2>{roles.admin&&<><div className="form-grid"><Field label={t('目标钱包地址','Target wallet')}><input value={newCustodian} onChange={e=>setNewCustodian(e.target.value)}/></Field><Field label={t('角色','Role')}><select value={roleName} onChange={e=>setRoleName(e.target.value)}><option value="CUSTODIAN_ROLE">{t('托管方','Custodian')}</option><option value="ARBITER_ROLE">{t('仲裁员','Arbiter')}</option></select></Field></div><div className="action-row"><TransactionButton disabled={disabled}
   label={t('授予角色','Grant role')}
   onClick={()=>transact(t('授予角色','Grant role'),'registry',null,'0',async r=>{if(!isAddress(newCustodian)||newCustodian===ZeroAddress)throw new Error('InvalidAddress');return r.grantRole(await r[roleName](),newCustodian);})} /><TransactionButton disabled={disabled}
   label={t('撤销角色','Revoke role')}
   onClick={()=>transact(t('撤销角色','Revoke role'),'registry',null,'0',async r=>{if(!isAddress(newCustodian))throw new Error('InvalidAddress');return r.revokeRole(await r[roleName](),newCustodian);})} /><TransactionButton disabled={disabled}
   label={paused.registry?t('恢复入库','Resume intake'):t('暂停入库及凭证交易','Pause intake and receipt trading')}
   onClick={()=>transact(t('切换登记合约暂停状态','Toggle registry pause'),'registry',null,'0',r=>r.setPaused(!paused.registry))} /></div></>}{roles.marketAdmin&&<TransactionButton disabled={disabled}
   label={paused.market?t('恢复市场交易','Resume trading'):t('暂停新增挂牌与购买','Pause new listings and purchases')}
   onClick={()=>transact(t('切换市场暂停状态','Toggle marketplace pause'),'marketplace',null,'0',(_,m)=>m.setPaused(!paused.market))} />}<p>{t('管理员和仲裁员仍是受信任角色。撤销卡店角色不会释放其已占用保证金。','Administrators and arbiters remain trusted roles. Revoking a custodian does not release its reserved collateral.')}</p></section>}
 </>}
 <section className="panel chain-evidence"><div className="section-heading compact"><div><h2>{t('交易证据','Transaction evidence')}</h2><p>{t('当前会话的交易哈希与链上回执，不生成模拟交易哈希。','Transaction hashes and receipts from this session. No fabricated transaction hashes.')}</p></div><button className="btn secondary" disabled={!config.registry} onClick={exportEvidence}><Download size={16}/>{t('导出交易证据','Export evidence')}</button></div>{history.length?<div className="table-wrap"><table><thead><tr>{[t('操作','Operation'),t('状态','Status'),t('交易','Transaction'),'Gas'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{history.map(h=><tr key={h.hash}><td>{h.type}</td><td>{h.status==='confirmed'?t('已确认','Confirmed'):h.status==='pending'?t('待确认','Pending'):t('失败','Failed')}</td><td>{h.chainId===11155111?<a href={`https://sepolia.etherscan.io/tx/${h.hash}`} target="_blank" rel="noreferrer">{shortAddress(h.hash)} <ExternalLink size={12}/></a>:<code title={h.hash}>{shortAddress(h.hash)}</code>}</td><td>{h.gasUsed||'—'}</td></tr>)}</tbody></table></div>:<p>{t('尚未提交交易。','No transactions submitted yet.')}</p>}<details className="v3-details"><summary>{t('演示资料承诺的核验文件','Demo commitment verification file')}</summary><p>{t('单独导出本会话的演示编号、随机盐及哈希。该文件不应包含真实物流或个人信息。','Export this session’s demo references, random salts and hashes separately. This file must not contain real shipping or personal information.')}</p><button className="btn secondary" disabled={proofs.length===0} onClick={()=>download('CardVault-V3-demo-commitments.json',proofs)}>{t('导出承诺核验文件','Export commitment preimages')}</button></details></section>
 {busy&&<div className="chain-busy" role="status">{busy} · {t('请查看 MetaMask','Check MetaMask')}</div>}
 <footer className="onchain-footer">{t('CardVault V3 · 课程测试原型 · 分账与担保不构成实物真实性保证。抵押借贷与碎片化属于后续研究。','CardVault V3 · Course testnet prototype · Settlement and collateral do not guarantee physical authenticity. Lending and fractionalization are future research.')}</footer>
 </main>;
}

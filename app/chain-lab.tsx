'use client';
import {useEffect,useRef,useState} from 'react';
import {Wallet,ExternalLink,LoaderCircle,RefreshCw,CheckCircle2,ShieldCheck,AlertCircle,Download,Search,PackageCheck,Layers3,Store,Settings2} from 'lucide-react';
import {BrowserProvider,Contract,ContractFactory,formatEther,parseEther,keccak256,toUtf8Bytes,isAddress,type ContractTransactionResponse,type ContractTransactionReceipt,type Eip1193Provider,type InterfaceAbi} from 'ethers';
import {decodeMetadata,encodeMetadata,isTestChain,networkLabel,shortAddress,stateLabels,type CardMetadata,type ChainConfig} from '../lib/chain';
type Asset={id:number;holder:string;status:number;price:string;seller:string;meta:CardMetadata;commitment:string};
type Art={abi:InterfaceAbi;bytecode:string};
type Evidence={type:string;hash:string;chainId:number;contract:string;status:'pending'|'confirmed'|'failed';block?:number;gasUsed?:string};
type Injected=Eip1193Provider&{on?:(event:string,fn:()=>void)=>void;removeListener?:(event:string,fn:()=>void)=>void};
const emptyConfig={registry:'',marketplace:''};
const ethereum=()=>(window as unknown as {ethereum?:Injected}).ethereum;
const same=(a:string,b:string)=>!!a&&a.toLowerCase()===b.toLowerCase();
const storageKey=(chain:number)=>`cardvault-v2-contracts-${chain}`;
function explain(e:unknown){const err=e as {shortMessage?:string;reason?:string;message?:string;code?:string|number};return err.code==='ACTION_REJECTED'||err.code===4001?'已取消钱包操作。':err.reason||err.shortMessage||err.message||'操作失败，请刷新后重试';}
export default function ChainLab({assetBase='/'}:{assetBase?:string}){
 const [account,setAccount]=useState(''),[chain,setChain]=useState(0),[config,setConfig]=useState<ChainConfig>(emptyConfig),[inputs,setInputs]=useState<ChainConfig>(emptyConfig);
 const [assets,setAssets]=useState<Asset[]>([]),[credit,setCredit]=useState('0'),[admin,setAdmin]=useState(''),[marketAdmin,setMarketAdmin]=useState(''),[paused,setPaused]=useState(false);
 const [busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[history,setHistory]=useState<Evidence[]>([]);
 const [view,setView]=useState<'market'|'collection'|'custody'|'setup'>('market'),[search,setSearch]=useState(''),[selected,setSelected]=useState<number|null>(null);
 const [price,setPrice]=useState('0.001'),[beneficiary,setBeneficiary]=useState(''),[reference,setReference]=useState(''),[deliveryProof,setDeliveryProof]=useState('');
 const [meta,setMeta]=useState<CardMetadata>({name:'Pikachu demo',grader:'PSA',grade:'10',certificate:'DEMO-1001',category:'pokemon',year:'2024'});
 const arts=useRef<Record<string,Art>>({}),session=useRef(0),inFlight=useRef(false);
 const artifact=async(name:string)=>{if(!arts.current[name]){const res=await fetch(`${assetBase}contracts/${name}.json`);if(!res.ok)throw new Error('合约构建产物不可用');arts.current[name]=await res.json();}return arts.current[name];};
 const provider=()=>{const e=ethereum();if(!e)throw new Error('请在安装了 MetaMask 的浏览器中打开此网站。');return new BrowserProvider(e,undefined,{cacheTimeout:-1});};
 const save=(c:ChainConfig,n:number)=>{setConfig(c);setInputs(c);localStorage.setItem(storageKey(n),JSON.stringify(c));};
 async function read(c:ChainConfig,p:BrowserProvider,a:string,generation=session.current){
  const n=Number((await p.getNetwork()).chainId);if(!isTestChain(n))throw new Error('请切换到 Sepolia 或本地测试链');
  if(!isAddress(c.registry)||!isAddress(c.marketplace))throw new Error('请先部署或连接有效的合约地址');
  const r=new Contract(c.registry,(await artifact('CardRegistry')).abi,p),m=new Contract(c.marketplace,(await artifact('CardMarketplace')).abi,p);
  const blockTag=await p.getBlockNumber(),opts={blockTag};
  if(Number(await r.VERSION(opts))!==2||(await r.marketplace(opts)).toLowerCase()!==c.marketplace.toLowerCase()||(await m.registry(opts)).toLowerCase()!==c.registry.toLowerCase())throw new Error('需要正确关联的 CardVault V2 合约；旧版本请重新部署');
  const [owner,manager,balance,isPaused,count]=await Promise.all([r.owner(opts),m.owner(opts),m.proceeds(a,opts),m.paused(opts),r.nextId(opts)]);
  if(Number(count)>101)throw new Error('课程版本最多展示 100 张凭证，请使用独立演示部署');
  const list:Asset[]=await Promise.all(Array.from({length:Number(count)-1},async(_,index)=>{const id=index+1;const [rec,offer]=await Promise.all([r.records(id,opts),m.listings(id,opts)]);const status=Number(rec.state),holder=status===4?'':await r.ownerOf(id,opts);return{id,holder,status,price:formatEther(offer.price),seller:offer.seller,meta:decodeMetadata(rec.metadataURI,id),commitment:String(rec.deliveryCommitment)};}));
  if(generation!==session.current)return;
  setAssets(list);setAdmin(owner);setMarketAdmin(manager);setCredit(formatEther(balance));setPaused(isPaused);
 }
 async function run(label:string,fn:(p:BrowserProvider)=>Promise<void>){
  if(inFlight.current)return;inFlight.current=true;setBusy(label);setError('');setNotice('');
  try{const p=provider(),n=Number((await p.getNetwork()).chainId);if(!isTestChain(n))throw new Error('只允许测试链，主网交易已禁用');if(!account||n!==chain||!same(await(await p.getSigner()).getAddress(),account))throw new Error('钱包账户或网络已变化，请重新连接');await fn(p);}catch(e){setError(explain(e));}finally{inFlight.current=false;setBusy('');}
 }
 async function connect(){
  if(inFlight.current)return;inFlight.current=true;setBusy('连接钱包');setError('');setNotice('');
  try{const p=provider();await p.send('eth_requestAccounts',[]);const generation=++session.current;const a=await(await p.getSigner()).getAddress(),n=Number((await p.getNetwork()).chainId);if(generation!==session.current)return;setAccount(a);setChain(n);setBeneficiary(a);setAssets([]);setAdmin('');setCredit('0');
   let c=emptyConfig;try{const local=localStorage.getItem(storageKey(n));if(local)c=JSON.parse(local);else{const published=await(await fetch(`${assetBase}deployments/current.json`)).json() as ChainConfig & {chainId:number};if(published.chainId===n&&published.registry&&published.marketplace)c=published;}}catch{/* Missing optional saved deployment leaves setup available. */}
   setConfig(c);setInputs(c);if(!isTestChain(n))throw new Error('请在 MetaMask 切换到 Sepolia；本站不会发送主网交易');
   if(c.registry&&c.marketplace)await read(c,p,a,generation);else setView('setup');
   if(generation===session.current)setNotice('钱包已连接。');
  }catch(e){setError(explain(e));}finally{inFlight.current=false;setBusy('');}
 }
 useEffect(()=>{const e=ethereum();const invalidate=()=>{session.current++;setAccount('');setAssets([]);setAdmin('');setMarketAdmin('');setCredit('0');setSelected(null);setNotice('账户或网络已变化，请重新连接钱包。');};e?.on?.('accountsChanged',invalidate);e?.on?.('chainChanged',invalidate);e?.on?.('disconnect',invalidate);return()=>{e?.removeListener?.('accountsChanged',invalidate);e?.removeListener?.('chainChanged',invalidate);e?.removeListener?.('disconnect',invalidate);};},[]);
 async function recordTx(label:string,tx:ContractTransactionResponse|null,target:string):Promise<ContractTransactionReceipt>{
  if(!tx)throw new Error('未收到交易响应。');
  const item:Evidence={type:label,hash:tx.hash,chainId:chain,contract:target,status:'pending'};setHistory(h=>[item,...h].slice(0,30));setNotice('交易已提交，等待链上确认…');
  try{
   const receipt=await tx.wait();
   if(!receipt)throw new Error('未收到交易回执。');
   if(receipt.status!==1)throw new Error('交易执行失败。');
   setHistory(h=>h.map(e=>e.hash===tx.hash?{...e,status:'confirmed',block:receipt.blockNumber,gasUsed:String(receipt.gasUsed)}:e));
   return receipt;
  }catch(e){
   setHistory(h=>h.map(t=>t.hash===tx.hash?{...t,status:'failed'}:t));
   throw e;
  }
 }
 const transact=(label:string,target:'registry'|'marketplace',token:number|null,value:string,fn:(r:Contract,m:Contract)=>Promise<ContractTransactionResponse>)=>run(label,async p=>{
  await read(config,p,account);const destination=config[target];
  if(!window.confirm(`${label}\n网络：${networkLabel(chain)}\n发送人：${account}\n合约：${destination}\n${token?`凭证：#${token}\n`:''}金额：${value} 测试 ETH（另需 Gas）\n请在 MetaMask 核对并签名。`))return;
  const signer=await p.getSigner();if(!same(await signer.getAddress(),account))throw new Error('账户已变化，请重新连接');
  const r=new Contract(config.registry,(await artifact('CardRegistry')).abi,signer),m=new Contract(config.marketplace,(await artifact('CardMarketplace')).abi,signer);
  const tx=await fn(r,m);await recordTx(label,tx,destination);await read(config,p,account);setNotice(`${label}已确认，页面已从链上刷新。`);
 });
 const deploy=()=>run('部署合约',async p=>{
  if(!window.confirm('将在当前测试链部署 CardRegistry、CardMarketplace 并关联，共需最多 3 次 MetaMask 确认。当前账户将成为保管方。'))return;
  const signer=await p.getSigner();const c={...config};
  if(!c.registry){const a=await artifact('CardRegistry'),r=await new ContractFactory(a.abi,a.bytecode,signer).deploy();await recordTx('部署 CardRegistry',r.deploymentTransaction(),await r.getAddress());c.registry=await r.getAddress();save(c,chain);}
  if(!c.marketplace){const a=await artifact('CardMarketplace'),m=await new ContractFactory(a.abi,a.bytecode,signer).deploy(c.registry);await recordTx('部署 CardMarketplace',m.deploymentTransaction(),await m.getAddress());c.marketplace=await m.getAddress();save(c,chain);}
  const r=new Contract(c.registry,(await artifact('CardRegistry')).abi,signer);if(await r.marketplace()==='0x0000000000000000000000000000000000000000')await recordTx('关联合约',await r.setMarketplace(c.marketplace),c.registry);
  await read(c,p,account);setNotice('部署和关联完成。可由保管方登记演示卡片，再由持有人挂牌。');setView('custody');
 });
 const selectedAsset=assets.find(a=>a.id===selected),isAdmin=same(account,admin),isMarketAdmin=same(account,marketAdmin);
 const filtered=assets.filter(a=>view==='market'?a.status===2:view==='collection'?same(a.holder,account):true).filter(a=>`${a.meta.name} ${a.meta.certificate} ${a.id}`.toLowerCase().includes(search.toLowerCase()));
 const disabled=!!busy||!account||!admin;
 function exportEvidence(){const data={exportedAt:new Date().toISOString(),chainId:chain,version:2,...config,account,transactions:history,assets,limitations:'Browser session evidence only. Verify receipts independently on the stated chain.'};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`CardVault-chain-${chain}.json`;anchor.click();URL.revokeObjectURL(url);}
 return <>
 <header className="onchain-hero"><div><span className="eyebrow">GRADED CARDS. VERIFIED STATE.</span><h1>卡片留在库中，<br/>交易在链上完成。</h1><p>寄存凭证连接收藏者与保管方。固定价格成交，持有人随时申请提卡，每一步都有可核验的状态。</p><div className="action-row"><button className="btn primary" disabled={!!busy} onClick={connect}><Wallet size={18}/>{account?shortAddress(account):'连接 MetaMask'}</button><span className="outlined-tag">{networkLabel(chain)}</span></div></div><div className="hero-receipt"><span>CARDVAULT RECEIPT</span><Layers3 size={68}/><strong>一张实物 · 一份凭证</strong><p>寄存 / 交易 / 提卡</p><small>课程测试网原型</small></div></header>
 <div className="onchain-stats"><div><Store/><span>当前挂牌<strong>{assets.filter(a=>a.status===2).length}</strong></span></div><div><Layers3/><span>我的寄存<strong>{assets.filter(a=>same(a.holder,account)).length}</strong></span></div><div><PackageCheck/><span>待处理提卡<strong>{assets.filter(a=>a.status===3||a.status===5).length}</strong></span></div><div><Wallet/><span>我的待领款<strong>{credit} <small>测试 ETH</small></strong></span></div></div>
 <div className="note"><ShieldCheck size={19}/><span>本页购买、挂牌和提卡都需要 MetaMask 签名。当前展示链上真实状态；演示卡片由保管方手动登记。测试凭证不代表评级机构认证。</span></div>
 {error&&<div className="error-banner" role="alert"><AlertCircle size={18}/>{error}</div>}{notice&&<div className="notice" role="status"><CheckCircle2 size={18}/><span>{notice}</span></div>}
 <div className="onchain-toolbar"><div className="chain-tabs">{([['market','交易市场'],['collection','我的寄存'],['custody','保管工作台'],['setup','连接与部署']] as const).map(([key,label])=><button className={view===key?'active':''} key={key} onClick={()=>{setView(key);setSelected(null);}}>{label}</button>)}</div><button className="btn secondary" disabled={disabled} onClick={()=>run('刷新',async p=>{await read(config,p,account);setNotice('链上状态已更新');})}><RefreshCw size={16}/>刷新链上状态</button></div>
 {paused&&<div className="error-banner">市场已暂停新增挂牌和购买。仍可下架、提卡和领取销售款。</div>}
 {view==='setup'?<section className="panel"><div className="panel-title"><Settings2 size={22}/><h2>连接课程合约</h2></div><p>已有部署时填写两份 V2 合约地址。首次演示可用测试钱包部署，地址保存在此浏览器；请导出部署证据分享给其他参与者。</p><div className="form-grid"><label className="field"><span>CardRegistry</span><input value={inputs.registry} placeholder="0x…" onChange={e=>setInputs({...inputs,registry:e.target.value})}/></label><label className="field"><span>CardMarketplace</span><input value={inputs.marketplace} placeholder="0x…" onChange={e=>setInputs({...inputs,marketplace:e.target.value})}/></label></div><div className="action-row"><button className="btn primary" disabled={!!busy||!account} onClick={()=>run('连接合约',async p=>{await read(inputs,p,account);save(inputs,chain);setNotice('已校验合约版本及相互关联');setView('market');})}>连接已有合约</button><button className="btn secondary" disabled={!!busy||!account} onClick={deploy}>{config.registry?'继续部署 / 校验':'部署新的测试合约'}</button><button className="btn secondary" disabled={!!busy} onClick={()=>{save(emptyConfig,chain);setAssets([]);setAdmin('');setMarketAdmin('');setCredit('0');setSelected(null);}}>清除本地连接配置</button></div><p className="address-note">保管方：{admin||'尚未连接'}<br/>市场管理员：{marketAdmin||'尚未连接'}</p><p>部署不会要求你向网站提供助记词或私钥。旧 V1 部署不支持受理提卡步骤，需创建 V2 演示部署。</p></section>:<>
 <div className="section-heading compact"><div><h2>{view==='market'?'发现下一张收藏':view==='collection'?'我的卡片与销售款':'入库核验与交付'}</h2><p>{view==='market'?'付款与凭证转移在同一笔交易内完成。':view==='collection'?'挂牌、下架与提卡只能由当前持有人执行。':'保管方核验实物后创建凭证，受理提卡后完成交付。'}</p></div><label className="chain-search"><Search size={18}/><input aria-label="搜索链上卡片" placeholder="名称、证书或凭证编号" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
 {view==='custody'&&<details className="panel" open={isAdmin}><summary>登记已评级单卡 {isAdmin?'':'（仅保管方可提交）'}</summary><div className="form-grid"><label className="field"><span>卡片名称</span><input maxLength={40} value={meta.name} onChange={e=>setMeta({...meta,name:e.target.value})}/></label><label className="field"><span>初始持有人地址</span><input value={beneficiary} onChange={e=>setBeneficiary(e.target.value)}/></label><label className="field"><span>类别</span><select value={meta.category} onChange={e=>setMeta({...meta,category:e.target.value as CardMetadata['category']})}><option value="pokemon">宝可梦</option><option value="sports">球星卡</option></select></label><label className="field"><span>年份</span><input maxLength={4} value={meta.year} onChange={e=>setMeta({...meta,year:e.target.value})}/></label><label className="field"><span>评级机构</span><select value={meta.grader} onChange={e=>setMeta({...meta,grader:e.target.value})}>{['PSA','BGS','CGC','SGC'].map(g=><option key={g}>{g}</option>)}</select></label><label className="field"><span>分数</span><input maxLength={6} value={meta.grade} onChange={e=>setMeta({...meta,grade:e.target.value})}/></label><label className="field"><span>演示证书编号</span><input maxLength={50} value={meta.certificate} onChange={e=>setMeta({...meta,certificate:e.target.value.toUpperCase()})}/></label></div><p>提交表示你已在演示情境中核验卡片并接收保管。元数据公开，不填写个人信息。</p><button className="btn primary" disabled={disabled||!isAdmin} onClick={()=>transact('核验入库','registry',null,'0',r=>{if(!isAddress(beneficiary))throw new Error('持有人地址无效');if(!/^[A-Z0-9-]{4,50}$/.test(meta.certificate))throw new Error('证书编号需 4–50 位大写字母、数字或连字符');return r.register(beneficiary,meta.grader,meta.certificate,encodeMetadata(meta));})}>登记入库并创建凭证</button></details>}
 <div className="chain-card-grid">{filtered.map(a=><button className={`chain-card ${a.id===selected?'selected':''}`} key={a.id} onClick={()=>setSelected(a.id)}><div className={`slab-illustration ${a.meta.category}`}><div className="slab-label"><span>{a.meta.grader} · {a.meta.year||'DEMO'}<strong>{a.meta.name}</strong></span><b>{a.meta.grade}</b></div><div className="slab-art"><span>{a.meta.category==='sports'?'★':'✦'}</span><small>ILLUSTRATIVE RECEIPT</small></div><div className="slab-cert">{a.meta.certificate}</div></div><div className="chain-card-copy"><div><span className="badge">{stateLabels[a.status]}</span><small>#{a.id}</small></div><h3>{a.meta.name}</h3><p>{a.meta.grader} {a.meta.grade} · 持有人 {shortAddress(a.holder)}</p><strong>{a.status===2?`${a.price} 测试 ETH`:'查看凭证与操作'}</strong></div></button>)}</div>
 {!filtered.length&&<div className="chain-empty"><Layers3 size={42}/><h3>{account&&admin?'此视图暂无卡片':'连接钱包，查看链上寄存卡片'}</h3><p>{account&&admin?'保管方可登记卡片；持有人挂牌后，卡片会出现在交易市场。':'需要 MetaMask、测试币和两份已关联的课程合约。首次使用可在「连接与部署」中完成。'}</p><button className="btn secondary" onClick={()=>setView(account&&admin?'custody':'setup')}>{account&&admin?'前往保管工作台':'查看连接与部署'}</button></div>}
 {selectedAsset&&<section className="panel selected-asset"><div className="section-heading compact"><div><span className="eyebrow dark">RECEIPT #{selectedAsset.id}</span><h2>{selectedAsset.meta.name}</h2><p>{stateLabels[selectedAsset.status]} · {selectedAsset.meta.grader} {selectedAsset.meta.grade} · {selectedAsset.meta.certificate}</p></div><button className="btn secondary" onClick={()=>setSelected(null)}>收起</button></div><p className="address-note">持有人：{selectedAsset.holder||'已销毁凭证'}</p>
 {same(selectedAsset.holder,account)&&selectedAsset.status===1&&<div className="chain-actions"><label className="field"><span>挂牌价（测试 ETH）</span><input type="number" min="0.000001" step="0.000001" value={price} onChange={e=>setPrice(e.target.value)}/></label><button className="btn primary" disabled={disabled||paused} onClick={()=>transact('固定价格挂牌','marketplace',selectedAsset.id,'0',(_,m)=>{const v=parseEther(price);if(v<=BigInt(0))throw new Error('价格必须大于零');return m.list(selectedAsset.id,v);})}>确认挂牌</button></div>}
 {selectedAsset.status===2&&<div className="action-row">{same(selectedAsset.holder,account)?<button className="btn secondary" disabled={disabled} onClick={()=>transact('取消挂牌','marketplace',selectedAsset.id,'0',(_,m)=>m.cancel(selectedAsset.id))}>下架</button>:<button className="btn primary" disabled={disabled||paused} onClick={()=>transact('购买卡片','marketplace',selectedAsset.id,selectedAsset.price,(_,m)=>{const v=parseEther(selectedAsset.price);return m.buy(selectedAsset.id,v,{value:v});})}>购买 · {selectedAsset.price} 测试 ETH</button>}</div>}
 {same(selectedAsset.holder,account)&&selectedAsset.status===1&&<div className="chain-actions"><label className="field"><span>链下提卡单号（使用随机、无个人信息的演示编号）</span><input value={reference} placeholder="例如 CV-DEMO-8F1A" onChange={e=>setReference(e.target.value)}/></label><button className="btn secondary" disabled={disabled} onClick={()=>transact('申请实物提卡','registry',selectedAsset.id,'0',r=>{if(reference.trim().length<8)throw new Error('请输入至少 8 位的演示单号');return r.requestWithdrawal(selectedAsset.id,keccak256(toUtf8Bytes(reference.trim())));})}>申请提卡</button></div>}
 {selectedAsset.status===3&&<div className="action-row">{same(selectedAsset.holder,account)&&<button className="btn secondary" disabled={disabled} onClick={()=>transact('取消提卡申请','registry',selectedAsset.id,'0',r=>r.cancelWithdrawal(selectedAsset.id))}>取消申请</button>}{isAdmin&&<button className="btn primary" disabled={disabled} onClick={()=>transact('受理提卡并锁定取消','registry',selectedAsset.id,'0',r=>r.prepareWithdrawal(selectedAsset.id))}>保管方受理提卡</button>}</div>}
 {selectedAsset.status===5&&<><p>提卡已受理，持有人不能再取消或挂牌。保管方应在模拟交付完成后确认出库。</p>{isAdmin&&<div className="chain-actions"><label className="field"><span>模拟交付证明编号</span><input value={deliveryProof} placeholder="例如 DELIVERED-DEMO-8F1A" onChange={e=>setDeliveryProof(e.target.value)}/></label><button className="btn primary" disabled={disabled} onClick={()=>transact('确认交付并销毁凭证（不可撤销）','registry',selectedAsset.id,'0',r=>{if(deliveryProof.trim().length<8)throw new Error('请填写至少 8 位的模拟交付证明编号');return r.completeWithdrawal(selectedAsset.id,keccak256(toUtf8Bytes(deliveryProof.trim())));})}>确认交付并销毁凭证</button></div>}</>}
 {(selectedAsset.status===3||selectedAsset.status===5)&&<p className="address-note">提卡单号摘要：{selectedAsset.commitment}</p>}
 </section>}
 {view==='collection'&&<section className="panel proceeds"><div><span>当前账户可领取销售款</span><strong>{credit} <small>测试 ETH</small></strong><p>交易完成后由卖家自行领取；不会自动转入钱包余额。</p></div><button className="btn primary" disabled={disabled||Number(credit)===0} onClick={()=>transact('领取销售款','marketplace',null,'0',(_,m)=>m.withdrawProceeds(account))}>领取到当前钱包</button></section>}
 {view==='custody'&&isMarketAdmin&&<div className="panel"><h3>市场紧急控制</h3><p>暂停新交易后，下架、提卡和领取销售款仍可执行。</p><button className="btn secondary" disabled={disabled} onClick={()=>transact(paused?'恢复交易':'暂停新增交易','marketplace',null,'0',(_,m)=>m.setPaused(!paused))}>{paused?'恢复交易':'暂停新增交易'}</button></div>}
 </>}
 <section className="panel chain-evidence"><div className="section-heading compact"><div><h2>交易证据</h2><p>当前浏览器会话中的签名交易。导出地址、交易哈希、区块和 Gas 用量用于课程报告。</p></div><button className="btn secondary" disabled={!config.registry} onClick={exportEvidence}><Download size={16}/>导出部署与交易证据</button></div>{history.length?<div className="table-wrap"><table><thead><tr><th>操作</th><th>状态</th><th>交易哈希</th><th>Gas</th></tr></thead><tbody>{history.map(h=><tr key={h.hash}><td>{h.type}</td><td>{h.status==='confirmed'?'已确认':h.status==='pending'?'待确认':'失败'}</td><td>{h.chainId===11155111?<a href={`https://sepolia.etherscan.io/tx/${h.hash}`} target="_blank" rel="noreferrer">{shortAddress(h.hash)} <ExternalLink size={12}/></a>:<code title={h.hash}>{shortAddress(h.hash)}</code>}</td><td>{h.gasUsed||'—'}</td></tr>)}</tbody></table></div>:<p>尚未提交交易。此处不会生成模拟交易哈希。</p>}</section>
 {busy&&<div className="chain-busy" role="status"><LoaderCircle size={18} className="spin"/>{busy}中，请查看钱包确认请求…</div>}
 </>;
}

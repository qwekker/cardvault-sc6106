export type Role = 'seller' | 'buyer' | 'custodian';
export type Status = 'pending' | 'stored' | 'listed' | 'withdrawal' | 'released' | 'rejected';
export type Card = { id: string; title: string; category: 'pokemon' | 'sports'; year: string; series: string; grader: string; grade: string; cert: string; owner: 'seller' | 'buyer'; status: Status; price: number; location: string; front: string; back: string; note: string; createdAt: string };
export type Withdrawal = { id: string; cardId: string; owner: 'seller' | 'buyer'; status: 'requested' | 'ready' | 'completed' | 'cancelled'; method: 'pickup' | 'shipping'; recipient: string; contact: string; address: string; tracking: string; createdAt: string; completedAt?: string };
export type Activity = { id: string; type: string; actor: Role; text: string; at: string; amount?: number; cardId?: string };
export type State = { cards: Card[]; withdrawals: Withdrawal[]; activity: Activity[]; balances: { seller: number; buyer: number }; nextCard: number; nextWithdrawal: number; demo: boolean };
export type Action = { type: string; role: Role; [key: string]: unknown };
export const ROLE_NAMES = { seller: '藏家 · 林', buyer: '买家 · 陈', custodian: '保管方' };
export const STATUS_NAMES: Record<Status,string> = { pending:'待核验',stored:'寄存中',listed:'在售',withdrawal:'提卡处理中',released:'已出库',rejected:'核验未通过' };
export function emptyState(): State { return {cards:[],withdrawals:[],activity:[],balances:{seller:5000,buyer:5000},nextCard:1,nextWithdrawal:1,demo:true}; }
function assert(value: unknown, message: string): asserts value { if(!value) throw new Error(message); }
function str(v: unknown, max=160): string { assert(typeof v==='string','请输入有效文本'); const t=v.trim(); assert(t.length<=max,`内容不能超过 ${max} 字符`); return t; }
function amount(v: unknown): number { const n=Number(v); assert(Number.isFinite(n)&&n>=0.01&&n<=1e7&&Math.abs(n*100-Math.round(n*100))<1e-6,'金额至少 0.01，最多保留两位小数'); return Math.round(n*100)/100; }
function photo(v: unknown): string {const t=str(v??'',300); assert(!t||/^\/api\/media\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9.-]+$/.test(t),'图片地址无效');return t;}
export function applyAction(original:State, action:Action, now=new Date().toISOString()):State {
 const s=structuredClone(original), role=action.role;
 assert(['seller','buyer','custodian'].includes(role),'请选择演示角色');
 let text='',amountValue:number|undefined,cardId:string|undefined;
 if(action.type==='reset') return seedState(now);
 if(action.type==='deposit') {
  assert(role!=='custodian','请使用藏家或买家角色提交寄售');
  const d=action.card as Record<string,unknown>; assert(d&&typeof d==='object','请填写卡片信息');
  const title=str(d.title),cert=str(d.cert,50).toUpperCase(),grader=str(d.grader,10),grade=str(d.grade,10);
  assert(title&&cert,'请填写名称和评级证书编号'); assert(/^[A-Z0-9-]{4,50}$/.test(cert),'证书编号需为 4–50 位字母、数字或连字符');
  assert(['PSA','BGS','CGC','SGC'].includes(grader),'请选择支持的评级机构');
  assert(Number(grade)>=1&&Number(grade)<=10&&Number(grade)*2%1===0,'评级分数应为 1–10，支持半分');
  assert(!s.cards.some(c=>c.grader===grader&&c.cert===cert),'该评级机构的证书已登记，不能重复入库');
  assert(['sports','pokemon'].includes(String(d.category)),'请选择卡片分类');
  assert(s.cards.length<1000,'演示工作区最多保存 1000 张卡');
  const c:Card={id:`CV${String(s.nextCard++).padStart(5,'0')}`,title,category:d.category as Card['category'],year:str(d.year||'',10),series:str(d.series||'',100),grader,grade,cert,owner:role,status:'pending',price:0,location:'',front:photo(d.front),back:photo(d.back),note:str(d.note||'',300),createdAt:now};
  s.cards.unshift(c);text=`提交寄售申请 · ${title}`;cardId=c.id;
 } else {
  const c=s.cards.find(c=>c.id===action.id); assert(c,'卡片不存在，请刷新页面');cardId=c.id;
  switch(action.type){
   case 'approve': {
    assert(role==='custodian'&&c.status==='pending','只有保管方可以核验待入库卡片');
    const loc=str(action.location,50).toUpperCase(); assert(loc,'请填写实物保管位置');
    assert(!s.cards.some(x=>x.id!==c.id&&x.location===loc&&!['released','rejected'].includes(x.status)),'该库位已被占用');
    assert(action.confirmed===true,'请确认已经完成实物、评级壳和证书核验');
    c.location=loc;c.status='stored';text=`核验入库 · ${c.title} · ${loc}`; break;
   }
   case 'reject': assert(role==='custodian'&&c.status==='pending','无法驳回该申请');c.note=str(action.reason,300);assert(c.note,'请填写未通过原因');c.status='rejected';text=`核验未通过 · ${c.title}：${c.note}`;break;
   case 'list': assert(role===c.owner&&c.status==='stored','只有持有人可以挂牌已入库的卡片');c.price=amount(action.price);c.status='listed';amountValue=c.price;text=`固定价格挂牌 · ${c.title}`;break;
   case 'unlist': assert(role===c.owner&&c.status==='listed','只能下架自己的在售卡片');c.status='stored';c.price=0;text=`下架 · ${c.title}`;break;
   case 'buy': {
    assert(role!=='custodian'&&role!==c.owner,'不能购买自己持有的卡片');assert(c.status==='listed','卡片已售出或下架');
    assert(action.expectedPrice===c.price,'价格已变更，请重新确认');assert(s.balances[role]>=c.price,'演示余额不足');
    const price=c.price;s.balances[role]=Math.round((s.balances[role]-price)*100)/100;s.balances[c.owner]=Math.round((s.balances[c.owner]+price)*100)/100;
    c.owner=role;c.status='stored';c.price=0;amountValue=price;text=`购买完成 · ${c.title} · 继续寄存`;break;
   }
   case 'requestWithdrawal': {
    assert(role===c.owner&&c.status==='stored','只有持有人能申请提取寄存中的卡片；在售卡需先下架');
    const d=action.withdrawal as Record<string,unknown>;assert(d&&typeof d==='object','请填写提卡信息');
    assert(d.method==='pickup'||d.method==='shipping','请选择提卡方式');
    const recipient=str(d.recipient,50),contact=str(d.contact,100),address=str(d.address||'',300);assert(recipient&&contact,'请填写领取人和联系方式');if(d.method==='shipping') assert(address,'寄送提卡需要收件地址');
    s.withdrawals.unshift({id:`WD${String(s.nextWithdrawal++).padStart(4,'0')}`,cardId:c.id,owner:role,status:'requested',method:d.method,recipient,contact,address,tracking:'',createdAt:now});
    c.status='withdrawal';text=`申请${d.method==='pickup'?'到店提卡':'寄送提卡'} · ${c.title}`;break;
   }
   case 'cancelWithdrawal': { const w=s.withdrawals.find(w=>w.cardId===c.id&&w.status==='requested');assert(role===c.owner&&c.status==='withdrawal'&&w,'只有待处理的提卡申请可以取消');w.status='cancelled';c.status='stored';text=`取消提卡 · ${c.title}`;break; }
   case 'readyWithdrawal': { const w=s.withdrawals.find(w=>w.cardId===c.id&&w.status==='requested');assert(role==='custodian'&&c.status==='withdrawal'&&w,'该提卡申请不能进入交付');w.status='ready';text=`提卡已备妥 · ${c.title}`;break; }
   case 'completeWithdrawal': {
    const w=s.withdrawals.find(w=>w.cardId===c.id&&w.status==='ready');assert(role==='custodian'&&c.status==='withdrawal'&&w,'请先备妥卡片再完成交付');
    assert(action.confirmed===true,'请确认实物已完成交付');if(w.method==='shipping'){w.tracking=str(action.tracking,80);assert(w.tracking.length>=6,'请填写有效运单号');}
    w.status='completed';w.completedAt=now;c.status='released';text=`实物已出库 · ${c.title} · 凭证关闭`;break;
   }
   default: throw new Error('不支持的操作');
  }
 }
 s.activity.unshift({id:crypto.randomUUID(),type:action.type,actor:role,text,at:now,...(amountValue!==undefined?{amount:amountValue}:{}),...(cardId?{cardId}:{})});s.activity=s.activity.slice(0,500);return s;
}
export function seedState(now=new Date().toISOString()):State {
 const s=emptyState();
 const rows:[string,Card['category'],string,string,string,string,string,Card['owner'],Status,number][]=[
 ['喷火龙 Charizard','pokemon','1999','Base Set · #4','PSA','9','DEMO-001','seller','listed',680],
 ['迈克尔·乔丹 Michael Jordan','sports','1996','Fleer · #23','PSA','10','DEMO-002','seller','listed',920],
 ['皮卡丘 Pikachu','pokemon','2023','151 · #173','CGC','10','DEMO-003','seller','listed',245],
 ['斯蒂芬·库里 Stephen Curry','sports','2020','Prizm · #25','BGS','9.5','DEMO-004','buyer','listed',360],
 ['梦幻 Mew','pokemon','2021','Celebrations · #025','PSA','10','DEMO-005','seller','stored',0],
 ['勒布朗·詹姆斯 LeBron James','sports','2019','Select · #1','SGC','9','DEMO-006','seller','pending',0],
 ];
 for(const [title,category,year,series,grader,grade,cert,owner,status,price]of rows){const n=s.nextCard++;s.cards.push({id:`CV${String(n).padStart(5,'0')}`,title,category,year,series,grader,grade,cert,owner,status,price,location:status==='pending'?'':`A01-${String(n).padStart(3,'0')}`,front:'',back:'',note:'示例评级与卡图，仅用于课程演示，非真实商品。',createdAt:now});}
 s.activity=[{id:crypto.randomUUID(),type:'init',actor:'custodian',text:'课程演示工作区已就绪 · 所有商品与余额均为模拟数据',at:now}];return s;
}

'use client';
import {useId,useRef,useState} from 'react';
import {Camera,Expand,X} from 'lucide-react';
import {cardCatalog,catalogGroups,catalogName,catalogPhoto,catalogPreview,previewWidths,type CatalogCard} from '../lib/card-catalog';
import {type Language,type MetadataV3} from '../lib/v3';

type CatalogImageProps={
  card:CatalogCard;
  side?:'front'|'back';
  assetBase:string;
  alt:string;
  variant:'hero'|'thumbnail'|'preview'|'detail';
};
const photoSizes={
  hero:'(max-width: 1050px) 145px, 175px',
  thumbnail:'(max-width: 520px) 220px, (max-width: 700px) 170px, 200px',
  preview:'(max-width: 700px) 130px, 165px',
  detail:'(max-width: 520px) 94vw, 540px',
};

// Both the local app and the static demo can use these files without an image server.
export function CatalogImage({card,side='front',assetBase,alt,variant}:CatalogImageProps){
  const original=catalogPhoto(card,side,assetBase);
  const [failedPreview,setFailedPreview]=useState<string|null>(null);
  const enlarged=variant==='detail';
  const srcSet=previewWidths.filter(width=>!enlarged||width>=640)
    .map(width=>`${catalogPreview(card,side,width,assetBase)} ${width}w`).join(', ');
  return <picture className="catalog-picture">
    {failedPreview!==original&&<source type="image/webp" srcSet={srcSet} sizes={photoSizes[variant]}/>}
    <img src={original} alt={alt} className={enlarged?'enlarged-card-photo':undefined}
      loading="lazy" decoding="async" fetchPriority={variant==='hero'?'high':'auto'}
      onError={()=>setFailedPreview(original)}/>
  </picture>;
}

export function CardPhotos({card,lang,assetBase='/'}:{card:CatalogCard;lang:Language;assetBase?:string}){
  const [side,setSide]=useState<'front'|'back'>('front');
  const dialog=useRef<HTMLDialogElement>(null),heading=useId();
  const t=(zh:string,en:string)=>lang==='zh'?zh:en;
  const name=catalogName(card,lang),label=`${name} · ${card.meta.grader} ${card.meta.grade} · ${card.meta.certificate}`;
  const image=catalogPhoto(card,side,assetBase);
  const controls=<div className="photo-side-controls" aria-label={`${label} ${t('照片方向','photo side')}`}>
    {(['front','back'] as const).map(s=><button type="button" key={s} aria-pressed={side===s} onClick={()=>setSide(s)}>{s==='front'?t('正面','Front'):t('背面','Back')}</button>)}
  </div>;
  return <div className="catalog-photos">
    <button type="button" className="catalog-photo-button" onClick={()=>dialog.current?.showModal()} aria-label={`${t('放大','Enlarge')} ${label}`}>
      <CatalogImage card={card} side={side} assetBase={assetBase} variant="thumbnail"
        alt={`${label} · ${side==='front'?t('正面照片','front photograph'):t('背面照片','back photograph')}`}/>
      <span><Expand size={15}/>{t('放大查看','Enlarge photo')}</span>
    </button>
    {controls}
    <dialog className="card-photo-dialog" ref={dialog} aria-labelledby={heading} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}>
      <div className="photo-dialog-heading"><div><h2 id={heading}>{name}</h2><p>{card.meta.grader} {card.meta.grade} · {card.meta.certificate}</p></div><button type="button" className="btn secondary" onClick={()=>dialog.current?.close()} aria-label={t('关闭照片','Close photo')}><X size={20}/></button></div>
      <CatalogImage card={card} side={side} assetBase={assetBase} variant="detail"
        alt={`${label} · ${side==='front'?t('正面','front'):t('背面','back')}`}/>
      <div className="photo-dialog-footer">{controls}<a href={image} target="_blank" rel="noreferrer">{t('查看原图','Open original')}</a></div>
    </dialog>
  </div>;
}

function GalleryTile({card,lang,assetBase,onIntake}:{card:CatalogCard;lang:Language;assetBase:string;onIntake:(meta:MetadataV3)=>void}){
  const t=(zh:string,en:string)=>lang==='zh'?zh:en;
  return <article className="catalog-card" data-certificate={card.meta.certificate}>
    <CardPhotos card={card} lang={lang} assetBase={assetBase}/>
    <div className="catalog-card-info"><div className="catalog-grade"><span className={`badge ${card.meta.grader==='CGC'?'cgc-grade':''}`}>{card.meta.grader} {card.meta.grade}</span><small>{card.gradeLabel}</small></div>
      <h3>{catalogName(card,lang)}</h3><p>{card.meta.year} · {card.meta.set} · #{card.meta.number}</p><p>{card.meta.variant}</p>
      <dl><div><dt>{t('证书编号','Certificate')}</dt><dd>{card.meta.certificate}</dd></div>{card.autographGrade&&<div><dt>{t('签名评级','Autograph grade')}</dt><dd>{card.autographGrade}</dd></div>}{card.serial&&<div><dt>{t('限量编号','Serial number')}</dt><dd>{card.serial}</dd></div>}</dl>
      <button className="btn secondary" onClick={()=>onIntake({...card.meta})}>{t('用于测试网登记','Use for testnet intake')}</button>
    </div>
  </article>;
}

export function CatalogGroupGuide({lang}:{lang:Language}){
  const t=(zh:string,en:string)=>lang==='zh'?zh:en;
  return <section className="panel catalog-group-guide"><h3>{t('用实物照片理解行情分组','Understanding comparable groups')}</h3><p>{t('照片库包含 7 张卡、6 个分组。以下是资料分组示例；成交均价只统计已确认的链上交易。','The photo catalog contains 7 cards in 6 groups. These are metadata examples; sale averages use confirmed on-chain trades only.')}</p>
    <div className="group-examples"><div><strong>{t('同款、同评级','Same card, same grade')}</strong><p>{t('杰森·塔图姆','Jayson Tatum')} · PSA 10</p><small>145137026 + 145137027</small><p>{t('两件实物，共享行情分组。','Two physical cards share one comparable group.')}</p></div><div><strong>{t('同款、不同评级','Same card, different grades')}</strong><p>{t('船长皮卡丘','Captain Pikachu')} · PSA 9 / PSA 10</p><small>165219755 / 165219754</small><p>{t('分成两组，成交均价分别计算。','Two groups with separate sale averages.')}</p></div><div><strong>{t('多家评级机构','Multiple grading companies')}</strong><p>PSA / CGC · {t('品相评级 / 签名评级','Pristine / Auto')}</p><p>{t('机构与完整等级参与分组；签名分数独立显示。','Grading company and full grade stay distinct; autograph grade is displayed separately.')}</p></div></div>
  </section>;
}

export default function CardGallery({lang,assetBase='/',onIntake}:{lang:Language;assetBase?:string;onIntake:(meta:MetadataV3)=>void}){
  const [filter,setFilter]=useState('all'),[query,setQuery]=useState(''),[grouped,setGrouped]=useState(false);
  const t=(zh:string,en:string)=>lang==='zh'?zh:en;
  const searchTerm=query.trim().toLowerCase();
  const cards=cardCatalog.filter(c=>(filter==='all'||c.meta.grader===filter)&&`${c.meta.name} ${c.nameZh} ${c.meta.certificate} ${c.meta.set}`.toLowerCase().includes(searchTerm));
  const section=(role:'primary'|'extension')=>{
    const entries=cards.filter(c=>c.role===role);if(!entries.length)return null;
    const groups=grouped?catalogGroups(entries):[{key:role,cards:entries}];
    return <section className="catalog-section"><div className="section-heading compact"><div><span className="eyebrow dark">{role==='primary'?t('PSA · 主流程演示','PSA · MAIN DEMONSTRATION'):t('CGC · 支持多家评级机构','CGC · MULTI-GRADER SUPPORT')}</span><h3>{role==='primary'?t('主流程演示卡片','Main demonstration cards'):t('更多评级机构','More grading companies')}</h3><p>{role==='primary'?t('用于寄售、固定价格交易、提卡与行情分组演示。','For consignment, fixed-price trading, redemption and comparable groups.'):t('CGC 样例展示多机构支持、Pristine 等级与独立签名评级。','CGC examples show multi-grader support, Pristine grades and separate autograph grades.')}</p></div></div>
      {groups.map(g=><div key={g.key} className="catalog-group">{grouped&&<div className="catalog-group-heading"><h4>{catalogName(g.cards[0],lang)} · {g.cards[0].meta.grader} {g.cards[0].meta.grade}</h4><span>{g.cards.length} {t('张实物卡','physical card(s)')}</span></div>}<div className="catalog-grid">{g.cards.map(card=><GalleryTile key={`${card.meta.grader}-${card.meta.certificate}`} card={card} lang={lang} assetBase={assetBase} onIntake={onIntake}/>)}</div></div>)}
    </section>;
  };
  return <section className="card-gallery"><div className="section-heading compact"><div><h2><Camera size={25}/> {t('卡片图鉴','Card gallery')}</h2><p>{t('7 张实物卡 · 14 张正反面照片 · 2 家评级机构','7 physical cards · 14 front/back photos · 2 grading companies')}</p></div></div>
    <div className="catalog-notice">{t('用户提供的卡片照片与标签资料。照片展示不代表已托管、已挂牌或已成交；测试网登记需要托管方核验并签名。','User-supplied card photographs and label details. Photo display does not establish custody, listing or a sale. Testnet intake requires custodian verification and signing.')}</div>
    <div className="catalog-toolbar"><div className="photo-side-controls" aria-label={t('评级机构筛选','Grading company filter')}>{['all','PSA','CGC'].map(g=><button key={g} aria-pressed={filter===g} onClick={()=>setFilter(g)}>{g==='all'?t('全部','All'):g}</button>)}</div><label className="catalog-search"><span>{t('搜索名称或证书','Search name or certificate')}</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="btn secondary" aria-pressed={grouped} onClick={()=>setGrouped(!grouped)}>{grouped?t('显示所有单卡','Show individual cards'):t('按同款同评级分组','Group comparable cards')}</button></div>
    {section('primary')}{section('extension')}{!cards.length&&<p className="chain-empty">{t('没有匹配的卡片。','No matching cards.')}</p>}
    <CatalogGroupGuide lang={lang}/>
  </section>;
}

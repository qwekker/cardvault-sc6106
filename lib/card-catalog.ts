import {canonical, marketKey, type Language, type MetadataV3} from './v3.ts';

export type CatalogCard = {
  meta: MetadataV3;
  nameZh: string;
  gradeLabel: string;
  role: 'primary' | 'extension';
  autographGrade?: string;
  serial?: string;
};

const tatum: MetadataV3 = {name:'Jayson Tatum',grader:'PSA',grade:'10',certificate:'145137026',category:'sports',year:'2017',set:'Panini Hoops',number:'253',variant:'English · Base'};
const pikachu: MetadataV3 = {name:'Captain Pikachu',grader:'PSA',grade:'10',certificate:'165219754',category:'pokemon',year:'2025',set:'CBB1 CS',number:'09',variant:'Simplified Chinese · 0709/09'};

// Transcribed from the supplied slab labels. This is a photo catalog, not a ledger.
export const cardCatalog: CatalogCard[] = [
  {meta:tatum,nameZh:'杰森·塔图姆',gradeLabel:'GEM MT',role:'primary'},
  {meta:{...tatum,certificate:'145137027'},nameZh:'杰森·塔图姆',gradeLabel:'GEM MT',role:'primary'},
  {meta:pikachu,nameZh:'船长皮卡丘',gradeLabel:'GEM MT',role:'primary'},
  {meta:{...pikachu,grade:'9',certificate:'165219755'},nameZh:'船长皮卡丘',gradeLabel:'MINT',role:'primary'},
  {meta:{name:'Articuno',grader:'PSA',grade:'10',certificate:'165219759',category:'pokemon',year:'2001',set:'Pokémon Web',number:'045',variant:'Japanese · Holo · 1st Edition'},nameZh:'急冻鸟',gradeLabel:'GEM MT',role:'primary'},
  {meta:{name:'Arli',grader:'CGC',grade:'Pristine 10',certificate:'6180013048',category:'other',year:'2025',set:'Kayou Honor of Kings: Immortal Chapter',number:'WZD01-CS-008L5',variant:'Simplified Chinese · Legendary'},nameZh:'公孙离 · 祈雪灵祝',gradeLabel:'PRISTINE',role:'extension'},
  {meta:{name:'Chet Holmgren',grader:'CGC',grade:'8',certificate:'6182059001',category:'sports',year:'2022-23',set:'Panini One and One: Rookie Jersey Autographs',number:'RJA-CHE',variant:'English · Blue · Auto 10'},nameZh:'切特·霍姆格伦',gradeLabel:'NM/MINT',role:'extension',autographGrade:'10',serial:'08/49'},
];

export const catalogName = (card:CatalogCard,lang:Language) => lang==='zh'?card.nameZh:card.meta.name;
const photoName = (card:CatalogCard,side:'front'|'back') => `${card.meta.grader.toLowerCase()}-${card.meta.certificate}-${side}`;
export const catalogPhoto = (card:CatalogCard,side:'front'|'back',base='/') => `${base}cards/${photoName(card,side)}.jpg`;
export const previewWidths = [320,640,1280] as const;
export const catalogPreview = (card:CatalogCard,side:'front'|'back',width:typeof previewWidths[number],base='/') =>
  `${base}card-previews/${photoName(card,side)}-${width}.webp`;
export function matchCatalogCard(meta:MetadataV3){
  return cardCatalog.find(c=>canonical(c.meta.grader)===canonical(meta.grader)&&canonical(c.meta.certificate)===canonical(meta.certificate)&&marketKey(c.meta)===marketKey(meta));
}
export function catalogGroups(cards:CatalogCard[]=cardCatalog){
  const groups=new Map<string,CatalogCard[]>();
  for(const card of cards){const key=marketKey(card.meta);groups.set(key,[...(groups.get(key)||[]),card]);}
  return [...groups].map(([key,cards])=>({key,cards}));
}

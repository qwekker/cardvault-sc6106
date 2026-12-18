import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {cardCatalog,catalogGroups,catalogPhoto,catalogPreview,previewWidths,matchCatalogCard} from '../lib/card-catalog.ts';
import {encodeV3,decodeV3,marketKey} from '../lib/v3.ts';

test('Photo catalog: original front/back files match provenance hashes and deployment paths',()=>{
 const manifest=JSON.parse(fs.readFileSync('evidence/card-photo-manifest.json','utf8'));
 assert.equal(manifest.photos.length,14);
 for(const card of cardCatalog)for(const side of ['front','back']){
  const path=catalogPhoto(card,side),entry=manifest.photos.find(p=>p.publicPath===path);
  assert.ok(entry);assert.equal(catalogPhoto(card,side,'/demo/'),'/demo'+path);
  const bytes=fs.readFileSync('public'+path);
  assert.equal(bytes.length,entry.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
 }
});
test('Photo catalog: responsive previews preserve the whole card and support a static base path',async()=>{
 for(const card of cardCatalog)for(const side of ['front','back']){
  const original='public'+catalogPhoto(card,side);
  const {width,height}=await sharp(original).metadata();
  for(const size of previewWidths){
   const path=catalogPreview(card,side,size);
   assert.equal(catalogPreview(card,side,size,'/demo/'),'/demo'+path);
   const preview=await sharp('public'+path).metadata();
   assert.equal(preview.format,'webp');
   assert.equal(preview.width,size);
   assert.ok(Math.abs(preview.height-size*height/width)<=1);
   assert.ok(fs.statSync('public'+path).size<fs.statSync(original).size);
  }
 }
});
test('Photo catalog: seven metadata records round-trip with full CGC grade and other-collectibles category',()=>{
 for(const card of cardCatalog)assert.deepEqual(decodeV3(encodeV3(card.meta),1),card.meta);
 assert.equal(cardCatalog.filter(c=>c.role==='primary'&&c.meta.grader==='PSA').length,5);
 const arli=cardCatalog.find(c=>c.meta.certificate==='6180013048');
 const chet=cardCatalog.find(c=>c.meta.certificate==='6182059001');
 assert.equal(arli.meta.grade,'Pristine 10');assert.equal(arli.meta.category,'other');
 assert.equal(chet.meta.grade,'8');assert.equal(chet.autographGrade,'10');
});
test('Photo catalog: comparable keys preserve grader/grade boundaries and photos require matching metadata',()=>{
 const [t1,t2,p10,p9,,arli]=cardCatalog;
 assert.equal(catalogGroups().length,6);assert.equal(marketKey(t1.meta),marketKey(t2.meta));
 assert.notEqual(marketKey(p10.meta),marketKey(p9.meta));
 assert.notEqual(marketKey(p10.meta),marketKey({...p10.meta,grader:'CGC'}));
 assert.notEqual(marketKey(arli.meta),marketKey({...arli.meta,grade:'10'}));
 assert.equal(matchCatalogCard(t1.meta),t1);
 for(const change of [{grader:'CGC'},{grade:'9'},{certificate:'UNKNOWN-1'},{set:'Different set'}])assert.equal(matchCatalogCard({...t1.meta,...change}),undefined);
});

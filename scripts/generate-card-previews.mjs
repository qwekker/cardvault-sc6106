// Optional offline rebuild with the project's Node 24 and Sharp installation.
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {cardCatalog,catalogPhoto,catalogPreview,previewWidths} from '../lib/card-catalog.ts';

const assets=new URL('../public/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('../evidence/card-photo-manifest.json',import.meta.url),'utf8'));
await mkdir(new URL('card-previews/',assets),{recursive:true});
for(const card of cardCatalog)for(const side of ['front','back']){
 const path=catalogPhoto(card,side);
 const original=await readFile(new URL(path.slice(1),assets));
 const expected=manifest.photos.find(photo=>photo.publicPath===path);
 if(createHash('sha256').update(original).digest('hex')!==expected?.sha256)throw new Error(`Unexpected original: ${path}`);
 for(const width of previewWidths){
  const dest=new URL(catalogPreview(card,side,width,''),assets);
  const preview=await sharp(original).autoOrient().resize({width,withoutEnlargement:true})
   .webp({quality:width===1280?90:86,effort:4}).toBuffer();
  await writeFile(dest,preview);
 }
}

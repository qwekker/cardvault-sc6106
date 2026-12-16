import type {IndexSnapshot,Sale} from './analytics';
import type {IndexStore} from './indexer';
/** D1 batches are atomic. A revision check prevents a slower sync from replacing newer data. */
export function d1IndexStore(db:D1Database):IndexStore {
 let revision=-1;
 return {
  async read(scope){const row=await db.prepare('SELECT payload,revision FROM chain_indexes WHERE scope=?').bind(scope).first<{payload:string;revision:number}>();revision=row?.revision??-1;return row?JSON.parse(row.payload) as IndexSnapshot:null;},
  async write(scope,snapshot,events:Sale[]){
   void events;const payload=JSON.stringify(snapshot),next=revision+1;
   const update=revision<0?db.prepare('INSERT OR IGNORE INTO chain_indexes (scope,payload,revision) VALUES (?,?,0)').bind(scope,payload):db.prepare('UPDATE chain_indexes SET payload=?,revision=revision+1 WHERE scope=? AND revision=?').bind(payload,scope,revision);
   const guard='EXISTS (SELECT 1 FROM chain_indexes WHERE scope=? AND revision=? AND payload=?)';
   const statements=[update,db.prepare(`DELETE FROM chain_sales WHERE scope=? AND ${guard}`).bind(scope,scope,next,payload),...snapshot.sales.map(s=>db.prepare(`INSERT INTO chain_sales (id,scope,block,payload) SELECT ?,?,?,? WHERE ${guard}`).bind(`${scope}:${s.id}`,scope,s.block,JSON.stringify(s),scope,next,payload))];
   const result=await db.batch(statements);if(result[0].meta.changes!==1)throw new Error('Concurrent sync; retry');revision=next;
  }
 };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeMetadata,decodeMetadata,isTestChain} from '../lib/chain.ts';
test('card metadata round-trips without external fetch and rejects oversized input',()=>{const value={name:'Pikachu demo',grader:'PSA',grade:'10',certificate:'DEMO-1001',category:'pokemon',year:'2024'};assert.deepEqual(decodeMetadata(encodeMetadata(value),1),value);assert.throws(()=>encodeMetadata({...value,name:'长'.repeat(300)}));assert.equal(decodeMetadata('https://untrusted.example/card.json',9).name,'寄存凭证 #9');assert.equal(decodeMetadata('data:application/json,%ZZ',9).name,'寄存凭证 #9');});
test('transaction network whitelist excludes mainnet and unknown chains',()=>{for(const id of [11155111,1337,31337])assert.equal(isTestChain(id),true);for(const id of [0,1,137,56,10,42161])assert.equal(isTestChain(id),false);});

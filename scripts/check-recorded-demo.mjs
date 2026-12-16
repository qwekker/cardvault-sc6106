// Read-only check of the recorded 16 December 2026 Sepolia demonstration.
// This intentionally checks the original token, accounts and synthetic references.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Contract, Interface, JsonRpcProvider, ZeroAddress, keccak256, toUtf8Bytes, parseEther} from 'ethers';

const [verificationFile, outputFile] = process.argv.slice(2);
if (!process.env.RPC_URL || !verificationFile || !outputFile) throw new Error('Usage: RPC_URL=<Sepolia RPC> node scripts/check-recorded-demo.mjs <verification.json> <new-output.json>');
const v = JSON.parse(fs.readFileSync(verificationFile));
const seller = '0x0258E85f725F2d17f87f0f25984A7FD503448169';
const buyer = '0xF72d3B36594dA7b06E3994112C8B1516e57cB3aA';
const provider = new JsonRpcProvider(process.env.RPC_URL, undefined, {cacheTimeout:-1});
const artifacts = Object.fromEntries(['CardRegistry','CardMarketplace'].map(name => [name, JSON.parse(fs.readFileSync(new URL(`../public/contracts/${name}.json`, import.meta.url)))]));
const r = new Contract(v.registry, artifacts.CardRegistry.abi, provider);
const m = new Contract(v.marketplace, artifacts.CardMarketplace.abi, provider);
const interfaces = {[v.registry.toLowerCase()]: new Interface(artifacts.CardRegistry.abi), [v.marketplace.toLowerCase()]: new Interface(artifacts.CardMarketplace.abi)};
const checks = [];
function check(name, valid) { assert.ok(valid, name); checks.push({name,passed:true}); }
try {
  check('Sepolia chain', Number((await provider.getNetwork()).chainId) === 11155111 && v.chainId === 11155111);
  check('Canonical verification block', (await provider.getBlock(v.block))?.hash === v.blockHash);
  const opts = {blockTag:v.block};
  const record = await r.records(1,opts), listing = await m.listings(1,opts);
  check('Receipt is Released', Number(record.state) === 4);
  check('Certificate remains consumed', await r.certificateUsed(record.certificateKey,opts));
  let burned = false;
  try { await r.ownerOf(1,opts); } catch (error) { burned = error.code === 'CALL_EXCEPTION' && error.revert?.name === 'ERC721NonexistentToken'; }
  check('Burned receipt has no owner', burned);
  check('Listing cleared', listing.seller === ZeroAddress && listing.price === 0n);
  check('Seller credit cleared', await m.proceeds(seller,opts) === 0n);
  check('Marketplace balance cleared', await provider.getBalance(v.marketplace,v.block) === 0n);
  const events = [];
  for (const transaction of v.transactions) {
    // Re-read receipts; never trust event objects supplied in a local JSON file.
    const receipt = await provider.getTransactionReceipt(transaction.hash);
    assert.equal(receipt?.status,1);
    assert.ok(receipt.blockNumber <= v.block);
    assert.equal((await provider.getBlock(receipt.blockNumber))?.hash,receipt.blockHash);
    for (const log of receipt.logs) {
      const iface = interfaces[log.address.toLowerCase()]; if (!iface) continue;
      const parsed = iface.parseLog(log); if (!parsed) continue;
      events.push({name:parsed.name,args:parsed.args,hash:receipt.hash,block:receipt.blockNumber,index:log.index});
    }
  }
  const find = name => events.filter(e=>e.name===name);
  const sale = find('Purchased');
  check('One sale for token 1 at 0.001 test ETH from A to B', sale.length === 1 && sale[0].args.tokenId === 1n && sale[0].args.seller === seller && sale[0].args.buyer === buyer && sale[0].args.price === parseEther('0.001'));
  check('Atomic receipt transfer from A to B', find('Transfer').some(e=>e.hash===sale[0].hash && e.args.from===seller && e.args.to===buyer && e.args.tokenId===1n));
  const request=find('WithdrawalRequested'), prepared=find('WithdrawalPrepared'), released=find('Released'), payout=find('ProceedsWithdrawn');
  check('Buyer requested the synthetic reference', request.length===1 && request[0].args.holder===buyer && request[0].args.deliveryCommitment===keccak256(toUtf8Bytes('CV-DEMO-8F1A')));
  check('Request, acceptance and release occurred in order', prepared.length===1 && released.length===1 && sale[0].block<request[0].block && request[0].block<prepared[0].block && prepared[0].block<released[0].block);
  check('Release contains the synthetic delivery proof', released[0].args.tokenId===1n && released[0].args.holder===buyer && released[0].args.deliveryProof===keccak256(toUtf8Bytes('DELIVERED-DEMO-8F1A')));
  check('Burn event belongs to release transaction', find('Transfer').some(e=>e.hash===released[0].hash && e.args.from===buyer && e.args.to===ZeroAddress && e.args.tokenId===1n));
  check('Seller withdrew exactly 0.001 test ETH to A', payout.length===1 && payout[0].args.seller===seller && payout[0].args.recipient===seller && payout[0].args.amount===parseEther('0.001'));
  check('Verification block unchanged at end', (await provider.getBlock(v.block))?.hash===v.blockHash);
  fs.writeFileSync(outputFile,JSON.stringify({verifiedAt:new Date().toISOString(),chainId:v.chainId,block:v.block,blockHash:v.blockHash,registry:v.registry,marketplace:v.marketplace,seller,buyer,tokenId:1,priceWei:String(parseEther('0.001')),checks,transactionCount:v.transactions.length,limitations:'Synthetic card and delivery proof; no real shipment, independent participant study or completed course presentation is claimed.'},null,2)+'\n',{flag:'wx'});
  console.log(`${checks.length} recorded Sepolia lifecycle checks passed; saved ${outputFile}`);
} finally { await provider.destroy(); }

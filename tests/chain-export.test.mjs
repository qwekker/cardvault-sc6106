import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ganache from 'ganache';
import {BrowserProvider, ContractFactory} from 'ethers';
import {verifyChainExport} from '../scripts/verify-chain-export.mjs';

test('live evidence verification checks deployments, association, chain and transaction destination', async () => {
  const rpc = ganache.provider({logging: {quiet: true}, chain: {chainId: 1337, hardfork: 'shanghai'}});
  const provider = new BrowserProvider(rpc, undefined, {cacheTimeout: -1});
  provider.pollingInterval = 10;
  try {
    const signer = await provider.getSigner();
    const artifacts = Object.fromEntries(['CardRegistry', 'CardMarketplace'].map(n => [n, JSON.parse(fs.readFileSync(`public/contracts/${n}.json`, 'utf8'))]));
    const r = await new ContractFactory(artifacts.CardRegistry.abi, artifacts.CardRegistry.bytecode, signer).deploy();
    await r.waitForDeployment();
    const m = await new ContractFactory(artifacts.CardMarketplace.abi, artifacts.CardMarketplace.bytecode, signer).deploy(await r.getAddress());
    await m.waitForDeployment();
    const link = await r.setMarketplace(await m.getAddress()); await link.wait();
    const transactions = [r.deploymentTransaction(), m.deploymentTransaction(), link].map(t => ({hash: t.hash, chainId: 1337}));
    const manifest = {version: 2, chainId: 1337, registry: await r.getAddress(), marketplace: await m.getAddress(), transactions};
    const result = await verifyChainExport(provider, manifest, artifacts);
    assert.deepEqual(result.deploymentArtifactMatches, ['CardRegistry', 'CardMarketplace']);
    assert.deepEqual(result.transactions.map(t => t.operation), ['deploy CardRegistry', 'deploy CardMarketplace', 'setMarketplace']);
    assert.equal(result.transactions.length, 3);
    await assert.rejects(verifyChainExport(provider, {...manifest, chainId: 11155111}, artifacts), /chain does not match/);
    await assert.rejects(verifyChainExport(provider, {...manifest, transactions: [...transactions, transactions[0]]}, artifacts), /duplicate/);
    await assert.rejects(verifyChainExport(provider, {...manifest, transactions: [{...transactions[0], chainId: 11155111}]}, artifacts), /another chain/);
    await assert.rejects(verifyChainExport(provider, manifest, {...artifacts, CardRegistry: {...artifacts.CardRegistry, bytecode: '0x6000'}}), /bytecode does not match/);
    const unrelated = await signer.sendTransaction({to: await (await provider.getSigner(1)).getAddress(), value: 1}); await unrelated.wait();
    await assert.rejects(verifyChainExport(provider, {...manifest, transactions: [{hash: unrelated.hash}]}, artifacts), /unrelated address/);
  } finally { await provider.destroy(); await rpc.disconnect(); }
});

import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {Contract, ContractFactory, JsonRpcProvider, getAddress, isHexString, keccak256, ZeroAddress} from 'ethers';

/** Read-only verification of the browser's exported evidence against a live RPC. */
export async function verifyChainExport(provider, manifest, artifacts) {
  const network = await provider.getNetwork();
  const chainId = Number(network.chainId);
  if (![11155111, 1337, 31337].includes(chainId)) throw new Error('Only Sepolia and local test chains are supported');
  if (manifest.chainId !== chainId || ![2, 3].includes(manifest.version)) throw new Error('Export version or chain does not match the RPC');
  const registry = getAddress(manifest.registry), marketplace = getAddress(manifest.marketplace);
  if (registry === marketplace || registry === ZeroAddress || marketplace === ZeroAddress) throw new Error('Two distinct nonzero contract addresses are required');
  const block = await provider.getBlock('latest');
  if (!block) throw new Error('Latest block is unavailable');
  const opts = {blockTag: block.number};
  const [registryCode, marketplaceCode] = await Promise.all([provider.getCode(registry, block.number), provider.getCode(marketplace, block.number)]);
  if (registryCode === '0x' || marketplaceCode === '0x') throw new Error('Contract bytecode is missing');
  const r = new Contract(registry, artifacts.CardRegistry.abi, provider);
  const m = new Contract(marketplace, artifacts.CardMarketplace.abi, provider);
  const [version, linkedMarket, linkedRegistry, custodian, marketOwner, paused] = await Promise.all([
    r.VERSION(opts), r.marketplace(opts), m.registry(opts), manifest.version === 2 ? r.owner(opts) : Promise.resolve(null), manifest.version === 2 ? m.owner(opts) : Promise.resolve(null), m.paused(opts)
  ]);
  if (Number(version) !== manifest.version || getAddress(linkedMarket) !== marketplace || getAddress(linkedRegistry) !== registry) throw new Error('Contract version or association does not match');
  const v3 = manifest.version === 3 ? {shippingWindow: Number(await r.shippingWindow(opts)), challengeWindow: Number(await r.challengeWindow(opts)), treasury: await m.treasury(opts)} : null;
  if (v3 && Number(await m.VERSION(opts)) !== 3) throw new Error('Marketplace version does not match');
  if (custodian === ZeroAddress || marketOwner === ZeroAddress) throw new Error('A contract has no active owner');
  if (!Array.isArray(manifest.transactions) || !manifest.transactions.length || manifest.transactions.length > 100) throw new Error('Export must contain 1–100 transactions');
  const seen = new Set(), receipts = [], verifiedDeployments = new Set();
  for (const item of manifest.transactions) {
    if (!isHexString(item.hash, 32) || seen.has(item.hash.toLowerCase())) throw new Error('Invalid or duplicate transaction hash');
    if (item.chainId !== undefined && item.chainId !== chainId) throw new Error('Export contains a transaction from another chain');
    seen.add(item.hash.toLowerCase());
    const [receipt, tx] = await Promise.all([provider.getTransactionReceipt(item.hash), provider.getTransaction(item.hash)]);
    if (!receipt || !tx) throw new Error(`Transaction not found: ${item.hash}`);
    if (receipt.status !== 1 || receipt.blockNumber > block.number) throw new Error(`Transaction not successful at verification block: ${item.hash}`);
    const canonicalBlock = await provider.getBlock(receipt.blockNumber);
    if (canonicalBlock?.hash !== receipt.blockHash) throw new Error('Transaction receipt is no longer on the canonical chain');
    const events = receipt.logs.flatMap(log => {
      const address = getAddress(log.address);
      if (address !== registry && address !== marketplace) return [];
      try {
        const parsed = (address === registry ? r.interface : m.interface).parseLog(log);
        return parsed ? [{address, name: parsed.name, index: log.index, topics: [...log.topics], data: log.data}] : [];
      } catch { return []; }
    });
    let operation, verification = 'calldata', effectiveTarget = tx.to;
    if (tx.to === null) {
      const deployed = getAddress(receipt.contractAddress);
      const name = deployed === registry ? 'CardRegistry' : deployed === marketplace ? 'CardMarketplace' : null;
      if (!name) throw new Error('Export includes an unrelated contract deployment');
      const artifact = artifacts[name];
      const args = v3 ? (name === 'CardMarketplace' ? [registry, v3.treasury] : [v3.shippingWindow, v3.challengeWindow]) : (name === 'CardMarketplace' ? [registry] : []);
      const expected = await new ContractFactory(artifact.abi, artifact.bytecode).getDeployTransaction(...args);
      if (tx.data.toLowerCase() !== expected.data.toLowerCase()) throw new Error(`Deployment bytecode does not match the supplied ${name} artifact`);
      verifiedDeployments.add(name);
      operation = `deploy ${name}`;
      effectiveTarget = deployed;
      verification = 'creation-bytecode';
    } else {
      const destination = getAddress(tx.to);
      if (destination === registry || destination === marketplace) {
        const iface = destination === registry ? r.interface : m.interface;
        const parsed = iface.parseTransaction({data: tx.data, value: tx.value});
        if (!parsed) throw new Error('Transaction calldata is not a known contract operation');
        operation = parsed.name;
      } else {
        // Smart wallets can route writes through an executor. An outer success
        // is insufficient: require ABI-decodable logs emitted by our contracts.
        // Report event evidence only; never claim to have decoded the wrapper.
        if (!events.length) throw new Error('Export includes a transaction to an unrelated address without CardVault events');
        if (item.contract && !events.some(event => event.address === getAddress(item.contract))) throw new Error('Exported target did not emit a verified CardVault event');
        effectiveTarget = item.contract ? getAddress(item.contract) : null;
        verification = 'contract-events-through-executor';
        operation = `events: ${[...new Set(events.map(event => event.name))].join(', ')}`;
      }
    }
    if (verification !== 'contract-events-through-executor' && item.contract && getAddress(item.contract) !== getAddress(effectiveTarget)) throw new Error('Exported transaction destination differs from the chain');
    receipts.push({hash: item.hash, operation, verification, from: tx.from, to: tx.to, effectiveTarget, contractAddress: receipt.contractAddress, events, status: receipt.status, block: receipt.blockNumber, blockHash: receipt.blockHash, confirmations: block.number - receipt.blockNumber + 1, gasUsed: String(receipt.gasUsed), outerValueWei: String(tx.value)});
  }
  if ((await provider.getBlock(block.number))?.hash !== block.hash) throw new Error('Verification block changed; retry after the reorganization');
  return {verifiedAt: new Date().toISOString(), chainId, version: manifest.version, governance: v3, registry, marketplace, block: block.number, blockHash: block.hash, custodian, marketOwner, paused, runtimeCodeHashes: {registry: keccak256(registryCode), marketplace: keccak256(marketplaceCode)}, deploymentArtifactMatches: [...verifiedDeployments], transactions: receipts, limitations: ['Read-only RPC evidence; this does not prove who operated MetaMask or that physical delivery occurred.', 'Creation bytecode is matched only for deployment transactions present in this export; runtime hashes alone are not source verification.', 'Executor-routed transactions are verified by events emitted at the CardVault addresses; wrapper calldata, delegation authorization and every nested call are not independently verified. Outer value is not necessarily the purchase price.', 'Confirmation counts are recorded at the verification block and do not guarantee finality.']};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output || !process.env.RPC_URL) throw new Error('Usage: RPC_URL=<test RPC> npm run contracts:verify -- <export.json> <verification.json>');
  const manifest = JSON.parse(fs.readFileSync(input, 'utf8'));
  const artifacts = Object.fromEntries(['CardRegistry', 'CardMarketplace'].map(n => [n, JSON.parse(fs.readFileSync(new URL(`../public/contracts/${n}${manifest.version === 3 ? 'V3' : ''}.json`, import.meta.url), 'utf8'))]));
  const provider = new JsonRpcProvider(process.env.RPC_URL, undefined, {cacheTimeout: -1});
  try {
    const report = await verifyChainExport(provider, manifest, artifacts);
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
    console.log(`Verified ${report.transactions.length} transactions on chain ${report.chainId}; evidence saved to ${output}`);
  } finally { await provider.destroy(); }
}

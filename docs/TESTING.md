# CardVault V2 · Historical testing record

This page covers the V2 baseline. For the 37 release tests, 22 browser checks and the separate V3 Sepolia runs, see [V3 testing](TESTING-V3.md). The [V3 recording](DEMO-V3.md) follows a different receipt and contract pair.

Run date: 16 December 2026. Environment: Node.js 24.22.3 on macOS, solc 0.8.30, OpenZeppelin 5.4.0, Ganache 7.9.2 with Shanghai EVM, chain ID 1337. Sources and bytecode are included. No third-party audit is claimed.

## Automated verification

`npm run contracts:compile`, `npm test`, `npm run typecheck`, `npm run evaluate`.

- 8 Solidity/EVM tests: authorized/canonical registration and uniqueness after burn; unauthorized listing/configuration/settlement; exact-price atomic sale and pull payment; forbidden ERC-721 bypass; withdrawal permissions and burn finality; pause with exits; acceptance locking cancellation; failed recipient and reentrancy.
- 8 simulator domain tests: ownership/balance conservation, stale prices, role and inventory checks, duplicate certificates, holder restrictions, withdrawal lifecycle, shipping validation, invalid monetary values.
- 2 frontend helper tests: metadata parsing/size and test-network whitelist.
- 1 evidence-verifier integration test: verifies deployment bytecode and association, and rejects chain mismatches, duplicate receipts, altered artifacts and unrelated transfers. It also covers real contract events routed through an executor, mismatched export targets and forged executor logs.
- Result: 19 passed, 0 failed. Raw TAP is in `evidence/tests.tap`. Native Ganache extensions were unavailable under Node 24 and fell back to JavaScript; the tests still completed.

The count describes named tests, not exhaustive code coverage. No coverage percentage, audit assurance or mainnet safety is inferred.

GitHub Actions passed compilation, all 19 tests, type checking, local lifecycle measurement and a production build for commit 518c678 on 16 December 2026. The run is https://github.com/qwekker/cardvault-sc6106/actions/runs/49691341401; its metadata is saved in `evidence/github-actions.json`. Its artifact contains the runner's `tests.tap` and local evaluation; these remain local-chain evidence even when run on GitHub.

## Independent local lifecycle measurement

`evidence/local-evaluation.json` contains two deployment receipts, one association receipt and seven business receipts, all successful. The scenario also passed 13 assertions. It records full local hashes, addresses, artifact SHA-256 values, Gas and block numbers. The chain was ephemeral and closed after the run; those hashes are not public explorer links.

| Operation | Gas used |
|---|---:|
| Deploy registry | 2,085,199 |
| Deploy marketplace | 749,734 |
| Associate contracts | 50,079 |
| Register example metadata | 337,800 |
| List | 83,584 |
| Buy | 108,433 |
| Withdraw sale proceeds | 33,375 |
| Request redemption | 53,616 |
| Accept redemption | 30,120 |
| Complete and burn | 37,589 |

Seven business transactions consume 684,517 Gas in this one scenario. Registration depends on metadata length. Gas is not currency cost or network latency. No Sepolia fee estimate is claimed.

## Browser checks

The local public homepage returned HTTP 200. On the available browser without MetaMask, connecting displayed a clear missing-wallet message. Signing buttons remained disabled without a connected account. Setup fields and tabs were reachable. DOM width checks at 1360 and 390 CSS-pixel viewports found no horizontal overflow. Screenshots from the embedded browser were unsuitable as full-page evidence because capture tiling was inconsistent, so UI diagrams are supplied instead.

The prior simulator version was exercised through purchase, redemption request, preparation and release. Its APIs previously returned 401 for missing authentication, 409 for stale revision, and 403 for a foreign origin. These are separate from the new chain UI checks.

## Sepolia wallet lifecycle

On 16 December 2026, the Chrome/MetaMask session confirmed 12 transactions: two deployments, association, registration, an initial listing at 0.01, cancellation, relisting at the user-selected 0.001 test ETH, purchase by account B, redemption request, custodian acceptance, simulated release/burn and seller payout. This is one operator-assisted two-account scenario, not a two-person usability study. No real card was delivered.

The raw browser export is `evidence/sepolia-wallet-export.json`. An independent RPC check in `evidence/sepolia-verification.json` verifies successful canonical receipts, both creation bytecodes, V2 association and owners. `evidence/sepolia-lifecycle.json` checks the 0.001 sale, A-to-B transfer, request/acceptance/release order, burn, certificate retention and cleared listing, credit and contract balance. Full addresses, hashes and measured Gas appear in `docs/SEPOLIA.md`.

Some MetaMask writes used an executor. Their evidence is based on ABI-decodable events emitted by the actual CardVault contracts; wrapper calldata and delegation authorization were not independently decoded. Direct calls and creation transactions are identified separately. Outer transaction value is not used as proof of the purchase price. Sepolia Gas is reported separately from the local Shanghai baseline and is not a measured fee or latency.

## Limits of this V2 run

The session covered connection, account switching and signing. It did not establish wallet rejection, network-switch or replacement behavior. This run also excluded a public cloud visit, sustained load testing, participant trials and an independent security audit. The later V3 index tests cover replay and reorganization handling separately.

See [the evidence map](ACCEPTANCE-V3.md) for the V3 deployment, testing report and recorded demonstration.

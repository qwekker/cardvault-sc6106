# Testing report

Run date: 16 December 2026. Environment: Node.js 24.22.3 on macOS, solc 0.8.30, OpenZeppelin 5.4.0, Ganache 7.9.2 with Shanghai EVM, chain ID 1337. Sources and bytecode are included. No third-party audit is claimed.

## Automated verification

`npm run contracts:compile`, `npm test`, `npm run typecheck`, `npm run evaluate`.

- 8 Solidity/EVM tests: authorized/canonical registration and uniqueness after burn; unauthorized listing/configuration/settlement; exact-price atomic sale and pull payment; forbidden ERC-721 bypass; withdrawal permissions and burn finality; pause with exits; acceptance locking cancellation; failed recipient and reentrancy.
- 8 simulator domain tests: ownership/balance conservation, stale prices, role and inventory checks, duplicate certificates, holder restrictions, withdrawal lifecycle, shipping validation, invalid monetary values.
- 2 frontend helper tests: metadata parsing/size and test-network whitelist.
- 1 evidence-verifier integration test: verifies deployment bytecode and association, and rejects chain mismatches, duplicate receipts, altered artifacts and unrelated transfers.
- Result: 19 passed, 0 failed. Raw TAP is in `evidence/tests.tap`. Native Ganache extensions were unavailable under Node 24 and fell back to JavaScript; the tests still completed.

The count describes named tests, not exhaustive code coverage. No coverage percentage, audit assurance or mainnet safety is inferred.

GitHub Actions runs compilation, all tests, type checking, local lifecycle measurement and a production build. Its artifact contains the runner's `tests.tap` and local evaluation; these remain local-chain evidence even when run on GitHub.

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

## Outstanding tests

- Real MetaMask connection, rejection, signing, account/network changes and replacement transactions.
- Public Sepolia deployment and complete A/B lifecycle with explorer evidence.
- Independent public browser visit after cloud publication.
- Participating collector/custodian usability tests. No participants were recruited and no feedback has been fabricated.
- Sustained-load, indexer/reorg handling, fuzz/property testing and independent security review.

Use `docs/ACCEPTANCE.md` to close outstanding requirements before final submission.

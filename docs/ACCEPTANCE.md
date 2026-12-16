# SC6106 acceptance map

Owner identified by the user: Du Zhuotong. Deadline has not been supplied. GitHub repository: https://github.com/qwekker/cardvault-sc6106 (private).

| Requirement | Implementation / evidence | Status |
|---|---|---|
| MetaMask signing | Public marketplace, EIP-1193 provider, chain/account checks, receipt confirmation | Verified in Chrome/MetaMask Sepolia session; rejection/replacement cases remain untested |
| Two interacting contracts | CardRegistry + CardMarketplace, register/list/buy/redemption/payout | Implemented; local EVM and Sepolia verified |
| Two transaction types | More than two: mint, list, buy, payout, request, prepare, release | Verified locally and on Sepolia |
| Smart contract tests | tests/contracts.test.mjs, evidence/tests.tap | 8 contract tests pass, 19 tests overall |
| Public cloud deployment | Local V2 production build passed; older private Site exists | Pending: Sites connection failures prevented V2 upload and public access |
| 10–15 page report | Technical report in submission bundle | 12-page draft, updated with Sepolia evidence; owner review pending |
| Five diagram types | docs/diagrams: architecture, interaction, data, process, UI | Included |
| GitHub repository and history | qwekker/cardvault-sc6106, actual Git history, CI, contribution record | Pushed; CI passed on 518c678; private repository requires reviewer access |
| Contract deployment details | evidence/local-evaluation.json, frontend evidence export | 12 Sepolia receipts and creation-bytecode checks recorded in docs/SEPOLIA.md |
| Testing report | docs/TESTING.md and separate Word report | Local suite and MetaMask happy path complete; remaining cases and user study explicit |
| Slides | Editable presentation in submission bundle | Draft |
| 10-minute demonstration | docs/DEMO.md timed live demonstration runbook | Rehearsal/live delivery or video recording pending |
| User manual | docs/USER-MANUAL.md | Included |
| Individual contribution | docs/CONTRIBUTIONS.md | Factual draft for Du Zhuotong to confirm |

Do not submit local Ganache transaction hashes as Sepolia evidence. Do not invent participant interviews, wallet signatures, team authorship or GitHub URLs.

# SC6106 acceptance map

Owner identified by the user: Du Zhuotong. Deadline has not been supplied. GitHub repository: https://github.com/qwekker/cardvault-sc6106 (private).

| Requirement | Implementation / evidence | Status |
|---|---|---|
| MetaMask signing | Public marketplace, EIP-1193 provider, chain/account checks, receipt confirmation | Implemented; real MetaMask signing session pending |
| Two interacting contracts | CardRegistry + CardMarketplace, register/list/buy/redemption/payout | Implemented; local EVM verified |
| Two transaction types | More than two: mint, list, buy, payout, request, prepare, release | Verified locally |
| Smart contract tests | tests/contracts.test.mjs, evidence/tests.tap | 8 contract tests pass, 19 tests overall |
| Public cloud deployment | Local V2 production build passed; older private Site exists | Pending: Sites connection failures prevented V2 upload and public access |
| 10–15 page report | Technical report in submission bundle | Draft, pending public-chain evidence and owner review |
| Five diagram types | docs/diagrams: architecture, interaction, data, process, UI | Included |
| GitHub repository and history | qwekker/cardvault-sc6106, actual Git history, CI, contribution record | Repository created; see Actions for the pushed commit's verification result |
| Contract deployment details | evidence/local-evaluation.json, frontend evidence export | Local evidence available; Sepolia pending |
| Testing report | docs/TESTING.md and separate Word report | Local tests complete; wallet/user-study items explicit |
| Slides | Editable presentation in submission bundle | Draft |
| 10-minute demonstration | docs/DEMO.md timed live demonstration runbook | Rehearsal/live delivery or video recording pending |
| User manual | docs/USER-MANUAL.md | Included |
| Individual contribution | docs/CONTRIBUTIONS.md | Factual draft for Du Zhuotong to confirm |

Do not submit local Ganache transaction hashes as Sepolia evidence. Do not invent participant interviews, wallet signatures, team authorship or GitHub URLs.

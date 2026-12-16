# Ten-minute live demonstration

Presenter: Du Zhuotong. This is a runbook, not a claim that a video or live demonstration has already been delivered. Use the English slide deck, explain the Chinese UI labels as needed.

## Preparation before the clock starts

Use a dedicated Sepolia deployment and funded test accounts A (custodian/seller) and B (buyer). Deploy both V2 contracts, link them, and keep the addresses and transaction receipts available. The recorded token 1 is already Released. Prepare a new stored sample receipt with a unique certificate (for example DEMO-1002). The recorded 12-transaction Sepolia lifecycle is available in docs/SEPOLIA.md. Open the site, wallet and block explorer. Never expose a seed phrase. Record the screen only after hiding unrelated tabs and notifications.

| Time | Show | Say / verify |
|---|---|---|
| 00:00–00:45 | Problem and sample graded card | Collectors can transfer a stored card's receipt while the physical card stays with the custodian. |
| 00:45–01:30 | Architecture and contract addresses | Two contracts separate custody state from payment/listing state. Physical authenticity still depends on the custodian. |
| 01:30–02:30 | A connects and opens stored receipt | MetaMask owns the signing step. Explain registration evidence and canonical certificate uniqueness. |
| 02:30–03:30 | A lists at 0.001 test ETH | Show transaction review, wallet signature, confirmed hash and Listed status. |
| 03:30–05:00 | Switch to B, reconnect, buy | Verify exact price, ownership transfer, removed listing and A's pending proceeds. |
| 05:00–06:00 | B requests redemption | Enter CV-DEMO-8F1A. Show that the receipt is locked against listing. |
| 06:00–07:00 | A accepts redemption | Explain why B can no longer cancel once the custodian prepares physical release. |
| 07:00–08:00 | A confirms simulated delivery | Enter DELIVERED-DEMO-8F1A, burn receipt, show Released status. No real card is shipped. |
| 08:00–08:45 | A withdraws proceeds | Demonstrate pull payment. Verify exact credit clears. |
| 08:45–09:30 | Test report and Gas table | 19 automated tests and a separate 10-transaction local scenario. Label local versus Sepolia evidence. |
| 09:30–10:00 | Export evidence and limitations | Present transaction links, custody trust, missing user study and the next validation step. |

## Network contingency

Use a rehearsal to confirm that the transaction sequence fits ten minutes. If Sepolia confirmation is slow, show the pending transaction and switch to previously recorded, verifiable receipts. Never label a pending action as confirmed. The local test command can demonstrate contract rules, but it does not replace the required wallet-signing demonstration.

For a submitted video, capture the same sequence, include narration, retain transaction hashes, and record the actual duration and file checksum in the testing report. For a live demonstration, record the date, evaluator and outcome after it occurs.

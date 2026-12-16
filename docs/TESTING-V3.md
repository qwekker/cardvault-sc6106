# CardVault V3 Testing Report

## Recorded results

The recorded run on 16 December 2026 passed all 34 automated test groups with zero failures: 19 historical tests and 15 new V3 groups. The new groups comprise 12 contract groups and 3 metadata/analytics groups. Groups contain multiple assertions; 34 is not a count of every assertion. Raw results: evidence/v3-tests.tap.

An independent three-card local EVM scenario recorded 27 confirmed transactions and 13 successful checks. It exercises three-way clearing and withdrawals, buyer-confirmed burn, disputed compensation and public timeout finalization. Registry and Marketplace balances both end at zero. Business operations consumed 2180999 Gas in the recorded run; deployment transactions are excluded from that sum. Gas is not a measured fee or latency.

## Negative and consistency cases

| Case | Expected result | Result |
|---|---|---|
| Unauthorized account registers a receipt | Revert | Pass |
| Active custodian acts on another custodian's receipt | Revert | Pass |
| Intake without available collateral, or reuse of reserved collateral | Revert | Pass |
| Listing above the card's collateral cap | Revert | Pass |
| Plain or approved ERC-721 transfer bypass | Revert | Pass |
| Wrong payment, stale price, self-purchase or second purchase | Revert | Pass |
| Relisting while redemption is locked | Revert | Pass |
| Shipping without preparation or after shipping deadline | Revert | Pass |
| Custodian confirms buyer receipt | Revert | Pass |
| Finalizing before or at challenge-end timestamp | Revert | Pass |
| Disputing at exact challenge deadline | Allowed | Pass |
| Disputing after challenge deadline | Revert | Pass |
| Disputed receipt is timeout-finalized or sold | Revert | Pass |
| Reserved collateral withdrawn during dispute | Revert | Pass |
| Unauthorized arbitration, empty evidence, repeated compensation | Revert | Pass |
| Failed recipient withdraws proceeds, bond or compensation | Revert and preserve balance | Pass |
| Reentrant recipient attempts repeated withdrawals | No second withdrawal | Pass |
| Fee rounding and overlapping beneficiaries | Total credit equals exact payment | Pass |
| Index synchronization repeated | No duplicate sale | Pass |
| Indexed block is reorganized | Rebuild removes orphan sale | Pass |
| Concurrent stale index writer | Reject without replacing newer data | Pass |

## UI and build verification

The production Worker and static wallet builds passed. TypeScript checking passed. Local browser checks verified English/Chinese navigation, localized missing-wallet errors, disabled signing controls, remembered language, and no horizontal document overflow at 390px and 1360px viewport settings. Chrome connected the existing Account 1 wallet on Sepolia.

V3 public-chain deployment and populated-wallet browser results must be read from separately recorded V3 evidence. Existing evidence/sepolia-* files are V2 and must not be relabeled. The V3 manifest remains pending until actual deployment receipts have been independently verified.

## Limits

No external security audit, fuzz campaign, load test, human usability study, real carrier verification or production financial-price validation has been completed. The RPC, custodian metadata and arbitration decision are trust dependencies. Testnet funds and demo cards carry no demonstrated real-world market value. Passing tests do not establish physical authenticity or production readiness.

# CardVault V3 · Test evidence by version

The course submission’s 15-page testing report and the [recording](DEMO-V3.md) cover release `4ec8703`. Page 11 of the technical report distinguishes the release, local EVM, earlier Sepolia run and recorded run.

| Evidence | Result | Scope |
| --- | --- | --- |
| Release tests | 37/37 passed | 19 regression, 12 V3 contract, three metadata and analytics, three photo catalog tests |
| English browser checks | 22/22 passed | 15 functional checks and seven front/back pairs, covering all 14 original images |
| Earlier V3 Sepolia workflow | 12 transactions, 20 lifecycle checks and three expected rejections | Receipt #1 sold for 0.001 test ETH |
| Recorded V3 Sepolia workflow | 16 application transactions, 13/13 event and state checks | Receipt #2 sold for 0.0001 test ETH. Wallet funding is counted separately. |
| Later local review | Nine focused tests, ESLint, TypeScript and the static build passed | The later working copy includes local interface and request-handling changes. |

## Earlier implementation checks

The [earlier TAP log](../evidence/v3-tests.tap) records 34 passing groups on 16 December 2026. It predates the three catalog tests included in the release total of 37. The counts overlap and should not be added together.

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

## Earlier UI, build and Sepolia checks

The production Worker and static wallet builds passed. TypeScript checking passed. Local browser checks verified English/Chinese navigation, localized missing-wallet errors, disabled signing controls, remembered language, and no horizontal document overflow at 390px and 1360px viewport settings. Chrome connected the existing Account 1 wallet on Sepolia.

The earlier English workflow on Sepolia produced 12 independently verified transactions including two deployments, association and nine business transactions. Twenty historical-state and event assertions passed, including exact 95/3/2 amounts, buyer ownership, the full redemption sequence, receipt burn, released collateral and proceeds withdrawal. Three additional read-only negative checks at the canonical post-request block rejected unauthorized registration, locked relisting and shipping before preparation. These eth_call checks do not broadcast failed transactions.

Evidence: sepolia-v3-lifecycle-export.json, sepolia-v3-lifecycle-verification.json, sepolia-v3-lifecycle-checks.json and sepolia-v3-negative-checks.json. The sale price was 0.001 test ETH. Seller, treasury and custodian share Account 1; independent beneficiaries are tested locally. Executor-routed operations are verified through contract events, without claiming to decode every wrapper call. Marketplace balance ended at zero; Registry retained 0.003 test ETH of available, unreserved custodian collateral. Dispute compensation and timeout paths are locally tested, not claimed as V3 public-chain transactions.

## Recorded purchase and redemption

The [video](DEMO-V3.md) shows the custodian reserving 0.0005 test ETH and the buyer purchasing receipt #2. The three credits were 0.000095, 0.000003 and 0.000002 test ETH. The buyer disputed the first shipment. A verified return to storage kept the bond reserved. Confirmation after the second request burned the receipt and released the reserve.

The evidence ZIP in folder 04 contains the original transaction exports and checks. The 16 application transactions were verified at block 12,347,785 and the state was checked at 12,347,813. The separate funding row explains the 17 entries in `live-transactions.csv`. The MetaMask site warning at 08:20 remains unresolved. Review the recording offline.

## Limits

No external security audit, fuzz campaign, load test, human usability study, real carrier verification or production financial-price validation has been completed. The RPC, custodian metadata and arbitration decision are trust dependencies. Testnet funds and demo cards carry no demonstrated real-world market value. Passing tests do not establish physical authenticity or production readiness.

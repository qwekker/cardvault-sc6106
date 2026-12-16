CardVault V3 Technical Report

Graded-card consignment with collateral and accountable delivery

SC6106 course project
Participant: Du Zhuotong
16 December 2026
Version 3 implementation draft

Executive summary

CardVault V3 coordinates the sale of a graded trading card while a custodian retains the physical item. A buyer pays a fixed test-ETH price and receives a custody receipt atomically. The seller, platform and assigned custodian accrue 95%, 3% and 2% of the price. Each card has prepaid collateral, and a custodian cannot independently destroy the receipt simply by claiming to have shipped it.

The implementation adds Chinese and English wallet workflows, a challenge period, buyer confirmation, dispute arbitration and historical analytics. Thirty-four automated test groups pass. A separate local scenario confirms 27 transactions and 13 checks. These are bounded software results. The English Sepolia workflow adds 12 verified transactions and 20 state/event checks. A delivered course presentation and participant review remain separate requirements.

1. Problem and stakeholders

Collectors may sell an item repeatedly without wanting a shipment after every transfer of ownership. The seller needs payment, the buyer needs an unambiguous right to redeem, and the custodian needs both compensation for its service and a clear instruction about whom to deliver to. An inventory spreadsheet can record those relationships, but participants must trust its operator to update every record consistently.

Existing services demonstrate that storage and resale can be combined. PSA describes vault storage, fixed-price listings and ownership transfers. This supports the relevance of retained custody as a workflow. It does not prove demand for this particular DApp, a saving in China, or a need to replace existing services. [PSA Vault](https://www.psacard.com/info/psa-vault)

The scope is a course/testnet demonstration for graded single cards. Family-assisted shipping is excluded. No interviews, participant trials or real warehouse observations have been conducted. The stakeholder analysis is a reasoned design model based on the user’s requirements.

2. Scope and architecture

Figure 1. V3 separates signed contract writes from derived analytics reads.

React renders the bilingual wallet workspace. ethers wraps the injected MetaMask provider, and the application permits Sepolia or local test chains. The browser checks contract versions and mutual association before enabling normal operations. Account or network changes clear stale permissions and require reconnection.

Marketplace V3 owns listings and sale credits. Registry V3 owns receipt identity, assigned custody, collateral and redemption state. The backend cannot sign wallet transactions. Its analytics endpoint selects contracts from a server-pinned manifest, obtains confirmed event logs and saves derived results in D1. A SQLite command-line indexer exports the same snapshot for static hosting.

V2 remains separately reproducible. Its contracts are non-upgradeable and its Sepolia receipts cannot demonstrate V3 behavior. The historical practice simulator remains separate from the bilingual V3 wallet workflow. Loan origination, fractional ownership and real shipping-address collection are outside this release.

3. Smart-contract interaction

Figure 2. Purchase commits all clearing credits and receipt transfer in one transaction.

A listing requires the current holder, a Stored receipt, an active assigned custodian and a positive price within the card’s collateral cap. During purchase, the Marketplace validates seller, expected price and exact payment. It removes the listing, accrues each beneficiary’s credit, then asks the Registry to transfer the receipt. A failure anywhere reverts the whole transaction.

The Registry only accepts lock, unlock and settlement calls from its once-configured Marketplace. Plain ERC-721 transfers, including approved operators, cannot bypass the lifecycle. This deliberate restriction makes the receipt unsuitable for arbitrary external NFT marketplaces without additional integration work.

Payouts use separate withdrawal calls rather than sending to beneficiaries during purchase. A rejecting recipient therefore cannot stop the sale. The withdrawal clears the credit before the external call and restores it if the transaction reverts. [Solidity common patterns](https://docs.soliditylang.org/en/latest/common-patterns.html)

4. Data model and identity

Figure 3. Receipt, redemption and financial records use distinct identities and liabilities.

Each receipt records a permanent certificate key from grader and canonical certificate number. Supported graders are PSA, BGS, CGC and SGC. Certificate strings contain uppercase ASCII letters, digits or hyphens and are 4–50 characters long. A certificate remains consumed after burn, preventing this deployment from registering it again.

Public metadata includes name, category, year, set, card number, variant, grading company and grade. A normalized hash groups comparable cards for statistics. Custodians supply these values, and the contracts do not verify a grading company’s database or the physical card. An erroneous grouping can distort analytics even when its transactions are valid.

Redemption stores shipping and challenge deadlines plus delivery, tracking and dispute commitments. D1 stores sales keyed by transaction hash and log index within a chain/contract scope. A snapshot stores its checkpoint block hash and a revision for concurrent-write protection. The database is a rebuildable index, not the ownership authority.

5. Fees and collateral accounting

The schedule and treasury are immutable for the deployment. Platform and custodian fees round down in integer wei, and the seller receives the exact remainder. When roles share an address, additions accumulate rather than overwrite. The UI labels claimable balances separately from wallet balances.

A custodian deposits collateral before intake. Registration reserves a positive amount for each card; available collateral equals deposits less reservations. Listing price cannot exceed the card’s reserved amount, and a resale retains that reservation. The custodian can increase a Stored card’s allocation from free deposits. No active obligation can silently release its reserve.

Physical release unlocks the allocation. An adverse arbitration result converts the full reserved amount into a holder compensation claim and burns the receipt. Compensation is capped at that amount and may exceed the latest sale price. It does not claw back the seller’s completed proceeds. A returned-to-vault resolution preserves the reservation.

The core invariants are reservedBond <= bondDeposits for each custodian, Registry liabilities equal deposits plus compensation, and Marketplace liabilities equal outstanding proceeds. Controlled tests reconcile balances exactly. Forced ETH donations could create a surplus, so the safety condition in general is balance at least liabilities.

6. Redemption and arbitration

Figure 4. Shipped reaches Released on buyer confirmation or valid timeout. Arbitration resolves Disputed into verified return, compensation or verified delivery. The overdue-shipping branch also leads to Disputed.

The shipping deadline begins when the holder requests redemption. A custodian must accept and record shipment by that deadline. The holder may cancel before acceptance, but not during preparation. After shipment the challenge window begins. The holder can confirm receipt or dispute through the exact final timestamp; permissionless timeout finalization requires a later timestamp.

If the shipping deadline passes before shipment, the holder can dispute. A disputed card cannot be sold or timeout-finalized. The arbiter supplies an evidence commitment and chooses verified delivery, verified physical return, or collateral compensation. Delivered is unavailable for a card that never reached Shipped. The chain cannot determine whether the arbiter’s evidence is truthful.

Deployment offers 300-second classroom windows or seven-day windows. These are fixed after deployment. No timer runs a transaction automatically. A long or uncertain delivery requires a timely dispute, because a tracking commitment alone is not delivery evidence.

7. Security and risk mitigation

Registry and Marketplace use OpenZeppelin AccessControl and emergency pause controls. The Registry distinguishes administrators, custodians and arbiters, then checks the per-card custodian binding. Financial withdrawal entry points use ReentrancyGuard. Reusable modules support the design but do not constitute an audit. [OpenZeppelin access control](https://docs.openzeppelin.com/contracts/5.x/access-control)

Pausing stops new risk without preventing necessary exits, claims or dispute resolution. Revoking a custodian does not release its reserved collateral. Loss or renunciation of administrator/arbiter access can still impede recovery. A production design would need independent governance, rotation and appeal procedures.

Only synthetic evidence references are used. The browser generates a 32-byte random salt and hashes [salt, reference]. Preimages are exported separately and are not evidence of truth. A secure service for real personal shipping data is not implemented.

8. Analytics and valuation limits

The indexer reads confirmed Purchased events in bounded chunks of at most 1000 blocks, normally 12 blocks behind the Sepolia head. It reads inventory at the same checkpoint, checks canonical block hashes and rebuilds when an existing checkpoint changes. D1 atomic batches and revision checks reject a slower stale writer. The browser cannot submit prices or an arbitrary RPC endpoint.

The comparable key includes category, year, set, card number, variant, grader and grade. Sample counts and last-trade times accompany prices. Inventory includes locked, shipped and disputed cards until terminal release or compensation. Unpriced cards are excluded from estimated totals and counted separately. A zero turnover denominator returns unavailable.

This is a descriptive test-trade dashboard. Sparse samples, incorrect metadata and wash trades can distort values. The statistics must not drive collateral lending or claims about real market value. Indexing is manually triggered, and the static build displays the last exported snapshot. The course bounds are 100 receipts and 10000 indexed sales per deployment.

9. User interface and workflow

Figure 5. The V3 workspace exposes role- and state-specific actions in both languages.

Chinese and English cover navigation, statuses, custody actions, funds, arbitration, analytics and transaction review. The browser remembers the selected language. Common errors are localized, while raw provider detail remains available. Card metadata stays as supplied rather than being automatically translated.

Before each transaction, the UI refreshes chain state and reviews network, sender, destination, receipt and test-ETH amount. MetaMask requests the signature. Account or network changes invalidate the session. The evidence panel records submitted and confirmed hashes, including replacement receipts when reported by the provider. It exports session evidence for independent RPC verification.

The wallet owns signing authority. The site does not request private keys or seed phrases. Synthetic commitment references and salts have a separate export so the public transaction report need not disclose them. Closing the session before export loses those browser-only materials. The English MetaMask scenario separately exercised populated receipts, purchase, funds and redemption. Mobile layout checks cover the earlier unconnected and empty states.

10. Testing and implementation evidence

The twelve V3 contract groups cover permissions, collateral reservation, exact payment, fee conservation, overlapping beneficiaries, ERC-721 bypass, buyer confirmation, challenge boundaries, dispute compensation, missed shipment, restoration and delivered arbitration, pause exits, revocation, and malicious receivers. Three additional groups test metadata, salted commitments, aggregates and an actual event index against local EVM logs.

Index tests exercise replay deduplication, confirmation depth, a simulated reorganization and concurrent stale updates. The independent local scenario follows buyer confirmation, arbitration compensation and public timeout finalization. All sale proceeds and compensation are withdrawn, and both contract balances end at zero. These local hashes cease to be queryable when Ganache stops.

V3 public evidence is in sepolia-v3-lifecycle-verification.json and sepolia-v3-lifecycle-checks.json. Three historical read-only calls also reject unauthorized minting, locked relisting and unprepared shipment. Public seller, treasury and custodian roles share one address; local tests use distinct beneficiaries. English reports distinguish these environments. No external audit or human study is claimed.

11. Measurable impact and evaluation plan

The current evidence measures execution correctness and resource use. It does not measure customer adoption, shipping loss, satisfaction or commercial profitability. A simple process model illustrates a possible handling benefit: after one common intake, three successive owners who retain the card in custody generate one outbound redemption shipment rather than three shipments after individual sales.

The shipment model excludes the shared initial intake, storage, insurance, platform fees and dispute handling. It assumes every intermediate buyer chooses continued storage. The result is not an observed logistics saving and should not be generalized to buyers who want immediate delivery.

A later study should predefine tasks for seller, buyer and custodian, record success without assistance, completion time and recoverable errors, and ask participants to identify who holds the physical card. Compare both language versions with the same tasks. Report participant counts, conditions and failed attempts. No participant names, observations or scores have been invented for this submission.

12. Deployment, contribution and future work

The private GitHub source repository is https://github.com/qwekker/cardvault-sc6106. Node.js 24 and the lockfile define the local setup. npm run check compiles both generations, runs tests and types, and executes local evaluations. npm run build creates the Worker; npm run build:demo creates the portable wallet build. The new D1 migration adds analytics tables without altering historical migration files.

The verified V3 manifest pins Registry 0x1bd3c826b0F4011Ca262b141BcF27ab7Dcd3Bd47 and Marketplace 0x50a57B1aB186D13bC8968EE168A3DC71e3769aFd on Sepolia. Both creation artifacts and mutual association are independently verified. Shipping and challenge windows are 300 seconds. Historical V2 evidence remains unchanged.

The V3 cloud build was published successfully at https://cardvault-graded-collection.qwek5605.chatgpt.site with public access authorized by the participant and independently checked through an unauthenticated HTTP 200 response. CI run 49704237752 passed for commit 695fb78. The English V3 demonstration completed a 0.001 test-ETH sale, proceeds withdrawal and buyer-confirmed burn. Marketplace ended at zero; Registry retained 0.003 test ETH of free collateral. See docs/DEPLOYMENT-V3.md and the separate V3 evidence.

Du Zhuotong is the only named participant. The user defined the card-custody scope, the 95/3/2 proposal and the bilingual and risk-control requirements. AI assisted implementation, testing, research and document drafting. Actual personal hours, student ID and final contribution review have not been supplied. No additional team members or work history are fabricated.

Future NFT-backed lending would need independently defensible valuations, loan-to-value policy, manipulation controls, liquidation mechanics and enforceable custody rights. Fractionalization would require a separate solution to collective redemption. Neither is implemented. Nearer extensions include private evidence storage, independent arbitration and appeals, verified carrier events, paginated inventory and unattended indexing.

The V3 contribution is a complete testable connection between commercial clearing, prepaid custody obligations and delivery-state controls. Its reliability remains conditional on wallet security, truthful intake, timely holder action, trusted arbitration and confirmed RPC data. The ten-minute runbook supports a later video or live demonstration; it is not itself evidence that the demonstration occurred.
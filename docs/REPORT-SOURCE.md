CardVault Technical Report

Graded-card consignment, fixed-price trading and physical redemption

SC6106 course project
Participant: Du Zhuotong
16 December 2026
Version 2, submission draft

Abstract

CardVault demonstrates a custody-based marketplace for graded individual trading cards. A custodian first verifies and stores a physical card, then issues a restricted digital receipt to its owner. Owners list receipts at a fixed price. A successful purchase transfers receipt ownership and credits the seller in one blockchain transaction. The new holder may keep the card in custody or request physical redemption. The custodian accepts the request before delivery, preventing a cancellation after preparation has started, and burns the receipt after simulated handover.

The implementation combines a React interface, MetaMask transaction signing, two interacting Solidity contracts and an optional database-backed practice workspace. Nineteen automated tests pass. A local EVM lifecycle confirms ten transactions and thirteen assertions. A Chrome/MetaMask Sepolia session confirms twelve transactions, including a purchase at 0.001 test ETH and completed redemption; independent RPC checks verify its receipts and final state. These results establish bounded functional behavior; they do not establish physical authenticity, real-world service quality or production security.

Submission status

This draft uses only verified implementation and test observations. It records no invented interviews, student work hours or public-chain transaction hashes. The final submission must replace outstanding items with evidence actually collected.

1. Problem, context and scope

A graded trading card is an individually identifiable physical object. Its commercial description commonly includes the card name, issue year, grading organization, grade and certificate number. When a collector sells a card that remains in a third party’s custody, three records must agree: who can sell it, who has paid for it and who can request its release. A listing page alone does not establish that agreement.

The user’s collecting experience motivated the project, but the final scope is deliberately course-oriented: graded single cards, consignment, fixed-price sales and redemption. Family fulfillment, bulk inventory, auctions, collateral lending and fractional investment are outside this iteration. No actual card or customer payment is used in the tests.

The PSA Vault integration described by eBay provides relevant evidence that collectors can buy stored cards, keep them in a vault or request shipment. eBay describes ownership transfer when a purchase remains in the vault. This supports the operational plausibility of retained custody; it does not show that a blockchain is necessary or that CardVault provides equivalent services. [eBay PSA Vault help]

Problem statement

The project asks whether a small custody marketplace can make the permitted sale and release actions independently inspectable, while preventing stale-price purchases, duplicate sales and sale during redemption. Success requires a coherent lifecycle, not merely an NFT minting screen. Buyers, sellers and the custodian must see the same current owner and the same available actions.

Why use a blockchain here?

A conventional transactional database can enforce the same workflow under one operator. It is cheaper to amend, easier to recover and better for private customer data. CardVault uses a blockchain to demonstrate shared verification of receipt ownership and payment settlement across separately controlled wallets. Atomic execution avoids a successful payment without the associated receipt transfer. Public transaction records provide an independently inspectable history without giving the frontend authority to alter ownership.

The tradeoff is explicit: the chain adds signing friction, fees, confirmation delay and irreversible mistakes. The custodian still controls the physical object and can misrepresent custody or delivery. The prototype therefore demonstrates a limited coordination benefit, rather than eliminating trust or proving legal title.

2. Stakeholders and acceptance criteria

Stakeholders are defined by their decisions and responsibilities. In the two-account demonstration, account A combines custodian and seller only to reduce setup. The contract permissions still distinguish the receipt holder from the registry owner. A real deployment should separate those roles and introduce operational oversight.

Functional requirements

F1: connect MetaMask and sign state-changing actions in the wallet. F2: make CardRegistry and CardMarketplace interact during listing, cancellation and sale. F3: implement multiple transaction types, including purchase and redemption. F4: test permissions, state transitions and payment failure. F5: publish the interface to a cloud URL. The deliverable register in docs/ACCEPTANCE.md maps the remaining report, diagram, repository and presentation requirements to their evidence.

Non-functional requirements

The interface must distinguish submission from confirmation and refuse unsupported chains. It should invalidate a connection when the wallet account or chain changes. Secret keys must stay in the wallet. Public metadata must exclude addresses and phone numbers. The small course deployment reads at most one hundred receipts and refreshes after its own transactions or when requested; it does not promise a large-scale indexer or real-time synchronization across clients.

Accessibility goals include labelled controls, visible disabled states, readable mobile layouts and messages that explain missing wallets or rejected transactions. Local browser checks covered the unauthenticated entry and layout at two viewport widths. Actual completion rates, comprehension and time on task require participant testing and are not yet measured.

3. System architecture and trust boundaries

Figure 1. Implemented architecture, with the optional simulator separated from chain authority.

The frontend is built for Cloudflare hosting with React, TypeScript and Vinext. The V2 production build passed locally; its cloud upload remains pending. A static build also reuses the wallet component without the optional simulator backend. It loads contract ABIs and bytecode as static artifacts. ethers wraps the injected wallet provider. Read calls query the connected test chain, while each write call requests a wallet signature. No backend service signs market transactions on behalf of a user.

The application validates the configured contract pair: registry version 2, the Registry’s marketplace address and the Marketplace’s registry address must agree. Reads use a common block tag so each refresh represents one chain snapshot. A successful write waits for its receipt before refreshing. Buyers still submit an expected price, because a displayed snapshot can become stale before execution.

An optional practice route uses the platform’s authenticated identity. Worker APIs scope D1 workspace records and R2 images by that identity. A revision field supports optimistic concurrency control. Those simulated records are deliberately isolated from the wallet market and cannot grant authority over a chain receipt.

The trust boundaries are the browser-to-wallet interface, the wallet-to-RPC connection, the Marketplace-to-Registry authorization boundary and the custodian-to-physical-card boundary. The first three are implemented in software; the last remains an external operational assumption. Hosting access control cannot substitute for contract authorization.

4. Smart contract interaction and settlement

Figure 2. A purchase commits payment credit and receipt ownership within one transaction.

CardRegistry inherits ERC-721 and Ownable. It records the certificate hash, lifecycle state, metadata URI and delivery commitment. Registration is restricted to its owner. The certificate is derived from a supported grader and a canonical uppercase certificate string. Reuse is prohibited even after a receipt has been burned. The Marketplace address can be configured only once and must have deployed code.

CardMarketplace owns listings and seller proceeds. list calls Registry.lockForSale, which checks both holder and Stored state. cancel removes the listing and unlocks the receipt. buy checks a non-self buyer, an existing listing, expected price and exact payment. It deletes the listing, credits the seller and calls settleSale. Any failure reverts the entire transaction, so ownership and sale credit cannot partially commit.

The seller later calls withdrawProceeds. The contract clears credit before transferring ETH and uses ReentrancyGuard. If the receiver rejects payment, the transaction reverts and the credit remains. This pull-payment design isolates purchase from the seller’s receiving behavior. OpenZeppelin documents ReentrancyGuard and Pausable as reusable control mechanisms; their use does not itself constitute an audit. [OpenZeppelin utils documentation]

Restricted transfer behavior prevents an approved ERC-721 operator from bypassing the marketplace lifecycle. This is a deliberate receipt design limitation: third-party NFT marketplaces and arbitrary direct transfers are not supported. No auction, lending, oracle or fee logic is included.

5. Data model and storage decisions

Figure 3. Core contract records and the separately scoped practice workspace.

A token ID identifies one registration lifecycle. certificateKey is a uniqueness constraint over grader and certificate. The ERC-721 holder mapping provides current control of the receipt. A listing exists only while the receipt is Listed, and its price uses integer wei. Seller proceeds aggregate successful sale credit until withdrawn. Released records remain visible even though ownerOf reverts after burn.

Metadata is a compact JSON data URI containing name, grader, grade, certificate, category and year. The registry caps its encoded URI at 512 bytes. This allows the frontend to display a card without fetching untrusted external metadata. The parser accepts the supported inline format and falls back to a token label for malformed data. Images in the chain gallery are illustrative receipt art, not photographs of the represented card.

The redemption commitment is the hash of a synthetic reference. It avoids publishing contact details but does not prove delivery, hide a guessable identifier or establish that any real shipment exists. Actual contact and dispatch data would need a separate private service with access rules, retention limits and a verifiable link to the request. That service is outside the current chain flow.

The optional simulator stores one JSON aggregate per authenticated user in D1, along with a revision number. R2 stores validated images under owner-scoped keys. This is convenient for a small course workspace but lacks relational market queries and an event indexer. The data model and report do not treat this simulator as a shared production marketplace database.

6. Consignment and redemption process

Figure 4. Contract lifecycle. The retained enum values put WithdrawalReady at 5 and Released at 4.

Intake begins with a human custody decision. After simulated inspection and receipt of a graded card, the custodian registers it for the beneficiary’s wallet. The holder can list it at a fixed price or request redemption while it is Stored. Listing locks the receipt for sale. A purchase returns the receipt to Stored under the buyer’s ownership, allowing further sale or redemption.

Redemption has separate request, acceptance and completion actions. The holder supplies a reference hash and enters WithdrawalRequested. Before acceptance, the holder can cancel and return to Stored. Only the custodian can prepare the request. Preparation moves it to WithdrawalReady, where cancellation and listing are blocked. This closes the operational race in which a holder might cancel after physical release preparation has begun.

After simulated delivery, the custodian submits a proof reference and completes withdrawal. The registry marks the record Released and burns the receipt. Completion is irreversible. The proof is an operator assertion, not a trustless physical oracle. A dishonest or unavailable custodian can still fail the service; the current prototype includes no independent dispute resolution or forced-delivery mechanism.

The marketplace can pause new listings and purchases without disabling cancellation, proceeds withdrawal or the registry’s redemption path. This preserves exit options during an incident. If an operator loses its key or renounces ownership, some administrative actions may become unavailable. Governance recovery and multisignature controls remain future work.

7. User interface and wallet signing

Figure 5. UI organization of the implemented wallet marketplace.

The homepage presents the marketplace, personal custody, custodian workbench and deployment settings. Card actions derive from the connected address and chain state. Buttons are not an authorization boundary: the contracts repeat the relevant checks. The setup view can deploy both contracts, associate them, or validate addresses from a prior course deployment.

Connection occurs only after the user selects the wallet button. EIP-1193 defines provider requests and account/chain change events. The application uses those events to clear stale wallet state and requires reconnection. It checks the active signer and test-chain allowlist before a write. Its transaction review states the network, sender, destination contract, receipt and payment amount before MetaMask confirmation. [EIP-1193]

The browser records a submitted hash, waits for confirmation, then refreshes ownership and balances. The evidence panel distinguishes pending, confirmed and failed transactions and exports the current session as JSON. Sepolia transactions receive explorer links. The list is session evidence rather than a permanent event index; users should export before leaving.

The interface does not collect seed phrases or private keys. The deployment script is an alternative for local developers and reads an environment variable, but the presentation flow uses MetaMask. A missing extension produces a clear message. Chrome/MetaMask connection, A/B account switching and signing were exercised on Sepolia. Network switching, wallet rejection and replacement-transaction behavior remain unverified.

8. Security analysis and residual risks

The threat model includes an unauthorized buyer or seller, a stale frontend, a malicious receiving contract, accidental operation on the wrong network and an untrustworthy custodian. It assumes the EVM executes the deployed bytecode correctly. The frontend and RPC are not trusted to grant permissions; the contract is the final decision point for every state change.

The backend practice API adds user scope, same-origin mutation checks, payload limits and optimistic revision updates. Photo upload checks supported file signatures and size, and read access requires the matching owner. These controls protect the simulator only; they are not proof of authorization for a public chain receipt.

No independent audit, fuzzing campaign, formal verification or production incident exercise has taken place. The contracts are not upgradeable. Single-owner administration, immutable association and the lack of a recovery/dispute path are material constraints. A final report should preserve these limitations even after a successful public testnet demonstration.

9. Testing method and measured results

Automated tests run on Node.js 24.22.3 using Solidity 0.8.30, OpenZeppelin 5.4.0 and a Ganache Shanghai EVM. The recorded suite contains eight contract tests, eight simulator-domain tests, two frontend-helper tests and one evidence-verifier integration test. All nineteen pass. The raw TAP file, compiler artifacts and source are included. Named test counts do not imply exhaustive coverage.

A separate evaluation deploys the two contracts, associates them and executes the seven business operations above. Ten receipts confirm successfully and thirteen assertions pass. The evaluation records full transaction hashes, block numbers, addresses and artifact SHA-256 values. The deployment Gas values are 2,085,199 for the registry, 749,734 for the marketplace and 50,079 for association. These are local measurements with specific metadata and state.

Negative cases include unauthorized listing, duplicate certificates, underpayment, overpayment, self purchase, buying a sold listing, trading during redemption, premature release, cancellation after acceptance and ownership after burn. A malicious receiver test verifies that payment rejection restores seller credit and reentry cannot withdraw it twice.

Local browser checks verified HTTP success, a missing-wallet message, disabled signing controls and no horizontal overflow at 1360- and 390-pixel viewports. The local hashes are not public explorer evidence. A separate Sepolia session produced 12 confirmed receipts and 16 lifecycle checks, including a 0.001 test-ETH purchase, burn and cleared seller credit. See docs/SEPOLIA.md for public hashes and separate Gas values. Gas is not a measured fee or latency.

10. Impact evaluation and validation plan

The strongest completed result is correctness under specified scenarios. All nineteen named tests pass, and the separate measured lifecycle reaches Released with no active owner and no remaining seller credit. This demonstrates the implemented invariants under those inputs. It does not quantify collector trust, error reduction in a warehouse or commercial demand.

The handling scenario assumes three secondary sales after the same initial intake. In the comparison workflow, each sale triggers one outbound shipment, for three total. In the retained-custody workflow, every buyer chooses storage until one final redemption, producing one outbound shipment. The modeled reduction is (3 − 1) / 3 = 66.7%. This excludes the common initial intake and does not estimate storage fees, transport costs, insurance or damage. It is a process-count illustration, not a logistics experiment.

A practical next validation would recruit consenting collectors and a custodian representative to complete listing, purchase and redemption tasks. Record task completion, time, wrong-action attempts, help requests and a short comprehension question about physical custody. Compare a conventional recordkeeping prototype against CardVault with counterbalanced task order and the same cards. A small pilot may reveal usability problems but cannot support broad causal claims.

Before collection, specify success criteria and retain anonymized raw records. Suggested targets are zero unauthorized completed transfers, correct identification of the current holder and a clear distinction between request acceptance and delivery. Time or satisfaction targets should be established with the course supervisor rather than invented after seeing results. No recruitment, interviews or survey findings are claimed here.

11. Deployment, reproducibility and conclusion

The existing site is https://cardvault-graded-collection.qwek5605.chatgpt.site. Its last verified publication is the older private preview, not the current V2 implementation. Repeated Sites connection failures prevented V2 upload and public-access verification. evidence/cloud-deployment.json records this incomplete status. The static wallet build is ready; private-repository GitHub Pages was rejected by the current account plan. Public-cloud acceptance remains outstanding. Sepolia execution is verified separately.

Reproduction begins with Node.js 24, npm ci, npm run contracts:compile and npm run dev. npm run check compiles, tests, type-checks and regenerates local evaluation evidence. npm run build produces the cloud application. The optional simulator needs the documented D1 migration on a fresh local database. Source dependencies are locked, and contract artifacts record compiler identity.

Sepolia Registry is 0x929b9463FD4186617c52d149c67BE678767Ab0f3 and Marketplace is 0xFDcD5cB78c864c3424E2Bd1597BBB9542B4E52B5. Both creation bytecodes, V2 association, owners and 12 canonical receipts were verified by RPC. Routed wallet calls are supported by events at the CardVault addresses; wrapper delegation details were not independently decoded. Token 1 is Released and seller credit is zero. The frontend manifest contains the verified pair. No explorer source verification is claimed.

The source and actual history are available at https://github.com/qwekker/cardvault-sc6106. This repository is private and requires evaluator access. GitHub Actions run 49691341401 passed all tests, type checking, local lifecycle measurement and the production build for commit 518c678. evidence/github-actions.json records the result. The source ZIP and Git bundle also preserve the implementation and history. The contribution report names Du Zhuotong, records confirmed requirements decisions and discloses AI assistance. The participant must add only work personally completed and verify the final submission.

The editable slide deck and timed runbook prepare a ten-minute live demonstration. A runbook is not a recorded video or evidence that a live event occurred. Final acceptance requires the actual demonstration and its outcome. The recorded wallet session is technical rehearsal evidence, not a delivered course presentation. Local tests, public-chain receipts, modeled impact and human observations remain distinct.

CardVault establishes a coherent, inspectable lifecycle for a bounded course prototype. Its main contribution is the alignment of sale settlement with custody-state restrictions, especially the separate redemption-acceptance step. Remaining work includes public V2 hosting, participant review and a delivered demonstration. Production use would additionally require custody governance, dispute handling, operational security and legal assessment appropriate to its deployment context.
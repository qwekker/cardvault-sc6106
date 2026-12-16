# CardVault V3

Bilingual graded-card consignment DApp with fixed-price trading, 95/3/2 clearing, prepaid custodian collateral, buyer-confirmed redemption and dispute arbitration. Course/testnet only.

- [V3 specification and security model](docs/V3.md)
- [Bilingual V3 user manual](docs/USER-MANUAL-V3.md)
- [PSA-first photo catalog and CGC demonstration](docs/CARD-PHOTOS.md): seven cards, fourteen original photos, six comparable groups; no wallet required for browsing.
- V3 source: `contracts/CardRegistryV3.sol`, `contracts/CardMarketplaceV3.sol`, `app/chain-lab-v3.tsx`.
- `npm run check` runs both historical V2 and new V3 tests and local evaluations; `npm run build` builds the Worker; `npm run build:demo` builds the static wallet app.
- Analytics: D1 migration `drizzle/0001_hot_starhawk.sql`; `POST /api/analytics` synchronizes confirmed on-chain events. `npm run index:v3` builds a SQLite-backed static snapshot after a verified V3 manifest is configured.
- The verified V3 Sepolia pair is recorded in `public/deployments/v3.json`. English MetaMask evidence verifies 12 transactions, 20 lifecycle checks and 3 read-only negative checks in `evidence/sepolia-v3-*`. Historical V2 uses `current.json` and its earlier evidence files.

The following historical notes describe V2 and remain for reproducibility. They do not describe V3 fee, role or redemption behavior.

# CardVault

SC6106 course prototype for graded-card consignment, fixed-price trading and physical redemption. Participant identified by the user: **Du Zhuotong**.

Website: https://cardvault-graded-collection.qwek5605.chatgpt.site

**Hosting status:** this address last served the older private preview. V2 builds locally, but repeated Sites connection failures prevented its upload and public-access verification. See `evidence/cloud-deployment.json`; the public-cloud requirement is still outstanding.

## What runs

The default homepage is a MetaMask-signed marketplace. It reads ownership, listing price, seller credit and redemption state directly from two interacting Solidity contracts. The browser never receives a private key. Only Sepolia (11155111) and local chains (1337, 31337) are accepted by the interface and deployment script.

`/simulation` is a separate authenticated practice workspace with D1 persistence and R2 photos. Its role selector and CVT balances are fictional. It does not write to the chain, and its database is not the source of truth for the public market.

**Sepolia deployment and the full wallet lifecycle are verified.** Registry: `0x929b9463FD4186617c52d149c67BE678767Ab0f3`; Marketplace: `0xFDcD5cB78c864c3424E2Bd1597BBB9542B4E52B5`. The published manifest preloads these addresses. Twelve successful receipts cover deployment, registration, a price change, purchase at **0.001 test ETH**, redemption and payout. See [Sepolia evidence](docs/SEPOLIA.md). Token 1 is already Released; use a new certificate for another demonstration.

## Quick start

Use Node.js 24 and npm. Do not use a production wallet.

```sh
npm ci
npm run contracts:compile
npm run dev
```

Open the printed local URL. For the optional simulator on a fresh local database:

```sh
npm run build
npm run db:local
```

Run `db:local` only once for this migration on a new database. The local Sites starter uses `seedy@sites.test`; hosted simulation routes require platform sign-in. Core wallet screens do not require ChatGPT sign-in once the site audience is public.

## Verification

The wallet interface also has a static build for hosting without the optional simulator backend:

```sh
CARDVAULT_BASE_PATH=/cardvault-demo/ npm run build:demo
```

This produces `dist-demo/` with the same wallet component, compiled contract artifacts and verified Sepolia manifest. It omits the independent D1/R2 practice workspace. Set the base path to match the hosting URL; use `/` for a root domain. No private wallet key or backend credential is embedded. Preparing this build does not itself establish public deployment; see the hosting evidence.

```sh
npm run check
npm run build
```

`check` compiles contracts, runs 19 tests, type-checks and executes an independent measured lifecycle. `evidence/tests.tap` is the recorded test run; `evidence/local-evaluation.json` contains 10 local transaction receipts and 13 assertions. `npm run evaluate` rewrites that local evaluation with fresh ephemeral addresses. Ganache may fall back to JavaScript native bindings on Node 24.

## Wallet demonstration

1. Prepare test accounts A (custodian/seller) and B (buyer) with test ETH.
2. A connects MetaMask on Sepolia and opens **连接与部署**. Deploy Registry, Marketplace and their association in three signed transactions.
3. A opens **保管工作台**, registers a sample graded card with a unique certificate and A as holder. Metadata is public and must not contain personal information.
4. A opens **我的寄存**, selects the card and lists at 0.001 test ETH.
5. Switch MetaMask to B, reconnect and load the same contract addresses. B buys from **交易市场**. One transaction transfers the receipt and credits A's proceeds.
6. B requests redemption using a synthetic reference. A accepts the request, locking cancellation, then confirms simulated delivery and burns the receipt.
7. A withdraws sale proceeds. Export transaction evidence and inspect the public transaction links.

V1 contracts lack the acceptance state and are intentionally rejected. Clearing local connection settings does not delete contracts. Use the exported manifest to share the same deployment with other participants. The UI reads at most 100 receipts and refreshes after its own transactions or on manual refresh; it has no indexer or automatic cross-client event synchronization.

## Contract design

`CardRegistry` stores restricted ERC-721 custody receipts, canonical certificate uniqueness, immutable card metadata, holder and lifecycle state. Only its owner registers and completes physical release. Only the configured Marketplace can lock, unlock or settle sales. Ordinary ERC-721 transfer paths are blocked. Certificates remain consumed after burn.

`CardMarketplace` holds fixed-price listings and pending seller proceeds. Buying requires the exact displayed price and amount. It removes the listing, credits the seller and transfers the receipt atomically. A separate pull payment uses checks-effects-interactions and OpenZeppelin ReentrancyGuard. The market owner can pause new trading while cancellation and exits remain available.

```mermaid
flowchart LR
  U[Collector / custodian] --> W[React UI + MetaMask]
  W --> M[CardMarketplace]
  W --> R[CardRegistry]
  M -->|lock / unlock / settle| R
  W -->|receipt confirmation and reads| C[Test-chain RPC]
  S[Optional simulator] --> A[Authenticated Worker API]
  A --> D[D1 workspaces]
  A --> O[R2 photographs]
```

States: Stored (1), Listed (2), WithdrawalRequested (3), WithdrawalReady (5), Released (4). Stored can be listed or requested for redemption. A holder may cancel only before the custodian accepts. Acceptance is a separate transaction. Release burns the receipt and cannot be undone.

## Deployments

Prefer the MetaMask UI. A command-line alternative reads `RPC_URL` and `DEPLOYER_PRIVATE_KEY` from the local process environment:

```sh
npm run contracts:deploy
```

Never commit secrets or send them in chat. The script writes `deployments/<chainId>-<timestamp>.json` with addresses, hashes, compiler settings and artifact checksums. It saves partial progress before waiting for receipts. Recover a failed run from the recorded addresses rather than redeploying blindly.

After a successful Sepolia run, verify both contract addresses, their association, owners and receipt statuses. Copy the reviewed manifest to `public/deployments/current.json` and rebuild/redeploy the frontend. Source verification on a public explorer is a further step, not an implemented claim.

To independently check an exported browser manifest against the chain, set `RPC_URL` in your local environment and run:

```sh
npm run contracts:verify -- CardVault-chain-11155111.json evidence/sepolia-verification.json
```

This read-only check verifies chain and contract association, successful canonical receipts, direct calldata and deployment bytecode when creation transactions are included. For executor-routed transactions it verifies events emitted by the CardVault addresses, without claiming to decode all nested calls or delegations. It records confirmations and runtime hashes. It does not prove physical delivery or replace explorer source verification. Use a new output filename for each run; existing evidence is never overwritten.

Cloud source/build metadata is in `.openai/hosting.json`, with D1 and R2 bindings. Cloud publication evidence is recorded in `evidence/cloud-deployment.json` when available. The current Sites-managed source repository is separate from a GitHub repository.

## GitHub handoff and contribution history

Repository: [qwekker/cardvault-sc6106](https://github.com/qwekker/cardvault-sc6106). The repository is private; reviewers need access. The submission also includes a source ZIP and a Git bundle preserving real commits.

```sh
git clone https://github.com/qwekker/cardvault-sc6106.git cardvault
cd cardvault
npm ci
npm run check
```

`.github/workflows/ci.yml` runs contract compilation, tests, type checking, a measured local lifecycle and a production build. Check the Actions result for the relevant commit before claiming cloud CI success. Do not manufacture author identities or backdate contributions. `docs/CONTRIBUTIONS.md` records confirmed scope decisions and discloses AI-generated code/documentation. Add only work actually performed.

## Deliverables and known limits

- `docs/ACCEPTANCE.md`: requirement-to-evidence map.
- `docs/TESTING.md`: tests, Gas measurements and unverified areas.
- `docs/USER-MANUAL.md`: Chinese operating guide.
- `docs/DEMO.md`: timed 10-minute live demonstration runbook.
- `docs/CONTRIBUTIONS.md`: individual contribution draft for Du Zhuotong.
- `docs/diagrams/`: architecture, contract interaction, data model, process and UI diagrams.
- Submission bundle: technical report, testing report, user manual, contribution report and editable slides.

The contract cannot authenticate a card, ensure custody solvency or prove delivery. Single-owner administration, loss of wallet keys, wrong-chain/address imports, delayed/redacted RPC results, and a malicious custodian remain material risks. The receipt is deliberately restricted and is not a generally transferable NFT. Metadata is limited to 512 bytes. Released certificates cannot be re-consigned. There is no logistics API, grading API, escrow dispute process, insurance, auction or lending module.

No real MetaMask signing, public Sepolia broadcast, participant study, mainland-China accessibility test or third-party audit is claimed in the supplied local evidence. Finish the outstanding acceptance items before submitting the project as complete.

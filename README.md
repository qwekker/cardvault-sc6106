# CardVault V3

**Blockchain-based custody and settlement for real-world assets**

SC6106 · Du Zhuotong · Individual project

If an asset changes hands three times, must it travel three times? CardVault keeps an item with a custodian while buyers and sellers trade its digital receipt. A graded collectible is the pilot asset. Each item has a certificate number, a grade and two photographs that staff can compare with the physical item.

**真实世界资产托管与结算**

同一件资产转手三次，是否每次都需要物流交割？CardVault V3 以第三方评级卡为试点。实物留在托管方，交易双方转让链上凭证。托管方为每件资产预留保证金，持有人可申请提货或发起争议。链上记录无法单独证明实物真伪、法律权属或签收事实。

## Review without a wallet

This course prototype uses Ethereum Sepolia and test ETH. The recorded demo shows an unresolved MetaMask site warning at 08:20. Stop if a warning appears. Do not connect a wallet, sign, deploy or use real funds for this review.

Use Node.js 24 and npm in this directory. Contract compilation only creates local artifacts.

```sh
npm ci
npm run contracts:compile
npm run dev -- --host 127.0.0.1
```

1. Open the local URL printed by the terminal. Choose **English** or **中文**.
2. In **Card gallery / 卡片图鉴**, search for `165219754`. Inspect **Front** and **Back**, then open the original. Search for `Tatum` and group the results to see two certificates in one price group.
3. Open **Analytics / 市场行情**. Check the indexed block before comparing figures. A fresh local database needs the V3 migration described in [Local D1 setup](docs/V3.md). For an offline comparison, build the static preview from the included source or inspect the dated JSON in submission folder 04.

本地浏览无需钱包。卡片图鉴中的照片仅用于识别样品，不能据此判断是否已入库或挂牌。市场行情按索引区块显示，静态快照、录像和后续本地索引的时间不同。遇到钱包安全警告请立即停止。

## Settlement and risk controls

- **Custody.** [CardRegistryV3](contracts/CardRegistryV3.sol) records the holder and locks a per-item bond at intake. The listing price cannot exceed the reserve.
- **Sale.** [CardMarketplaceV3](contracts/CardMarketplaceV3.sol) moves the receipt and credits the seller, platform and custodian 95%, 3% and 2% in one transaction. Beneficiaries withdraw later. This delivery-versus-payment analogy covers the digital receipt only.
- **Redemption.** The holder requests shipment. A verified return restores the receipt with the reserve intact. Completion burns the receipt and releases collateral. Compensation instead converts the reserve to a holder credit. Staff still assess physical evidence.
- **Reporting.** The [bilingual application](app/chain-lab-v3.tsx) reads confirmed sales and active receipts. The Worker reads the D1 index. An explicit sync updates the index. The static build reads [a fixed snapshot](public/analytics/v3.json). Median prices from test trades cannot establish market value.

## Versions and evidence

The public main branch contains the 306 files in the submission’s `03-Source-and-History/CardVault/` directory. The [recorded release](https://github.com/qwekker/cardvault-sc6106/tree/4ec870367ccd4a3b312ff5db3a0684149406d0eb) remains available for reproducing the video. Its original 11 commits precede the source update.

Numbered folders in the documentation refer to the separate course ZIP. The full reports, slides, video and supporting materials accompany that submission. This repository provides the application, tests, source documentation and historical evidence. Earlier records such as `evidence/cloud-deployment.json` describe the V2 hosting attempt and the access settings at that time.

| Record | What it establishes |
| --- | --- |
| [Recorded public URL](https://cardvault-graded-collection.qwek5605.chatgpt.site/) | The [hosting record](evidence/v3-verified-cloud-deployment.json) identifies revision `a5c4da9`. The later source update has no new deployment. |
| [GitHub history](https://github.com/qwekker/cardvault-sc6106) | Public repository. Release `4ec870367ccd4a3b312ff5db3a0684149406d0eb` is the reference for the video and test report. |
| [Sepolia contracts](public/deployments/v3.json) | Chain 11155111. Two linked V3 contracts, distinct from the archived V2 pair. |
| Testing report in folder 04 | 37 automated tests and 22 browser checks. The earlier run used 12 transactions. The filmed run used 16 application transactions and 13 checks. |
| Submitted source | Bilingual copy, responsive layout, gallery, analytics loading, typing and build refinements. The original contracts and 14 photographs are unchanged. |

The [submission guide](docs/ACCEPTANCE-V3.md) maps the six requirements to the 14-page technical report, five diagrams, source and history, 15-page testing report, 12-slide presentation, [10-minute recording](docs/DEMO-V3.md), bilingual manual and [individual contribution report](docs/CONTRIBUTIONS-V3.md). The 11 modules account for 40 actual hours. The earlier V3 purchase was 0.001 test ETH. The recording follows receipt #2 at 0.0001 test ETH.

See the [V3 specification](docs/V3.md) and [photo catalog](docs/CARD-PHOTOS.md) for implementation details. V2 records have their own contract addresses and test results.

## Local checks and static preview

```sh
npm run lint
npm run typecheck
node --test tests/catalog.test.mjs tests/client-state.test.mjs
CARDVAULT_BASE_PATH=/ npm run build:demo
```

Serve `dist-demo/` with a local HTTP server. This static version has no database synchronization endpoint. It can display an earlier block than the video. The tests above cover local display and request behavior. The deployment receipts and evaluation records in folder 04 come from earlier runs.

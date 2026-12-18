# CardVault V2 · Verified Sepolia workflow

The addresses and receipts below are historical V2 evidence. The [V3 deployment record](DEPLOYMENT-V3.md) identifies the separate contracts used in the [10-minute recording](DEMO-V3.md). The recorded V3 sale was for 0.0001 test ETH.

Date: 16 December 2026. Chain ID: **11155111**. This was a course testnet workflow using synthetic card metadata and simulated delivery, with Chrome and MetaMask.

| Role | Address |
|---|---|
| CardRegistry V2 | `0x929b9463FD4186617c52d149c67BE678767Ab0f3` |
| CardMarketplace | `0xFDcD5cB78c864c3424E2Bd1597BBB9542B4E52B5` |
| A: custodian and seller | `0x0258E85f725F2d17f87f0f25984A7FD503448169` |
| B: buyer | `0xF72d3B36594dA7b06E3994112C8B1516e57cB3aA` |

The initial 0.01 listing was cancelled and replaced with **0.001 test ETH** at the user's request. The buyer purchased token 1, requested redemption and the custodian accepted and completed simulated delivery. The receipt was burned and the seller withdrew exactly 0.001 test ETH. V2 token 1 was burned. Its certificate, PSA / DEMO-1001, remains consumed.

| Operation | Sepolia Gas used | Block | Transaction |
|---|---:|---:|---|
| 部署 CardRegistry | 14,473,019 | 12346468 | [0xf3ae7ae47100d7b88e7eff0621d214eb0210779ea2fe26ffcc2f44fa680e59c9](https://sepolia.etherscan.io/tx/0xf3ae7ae47100d7b88e7eff0621d214eb0210779ea2fe26ffcc2f44fa680e59c9) |
| 部署 CardMarketplace | 5,040,748 | 12346469 | [0xf1fd11675212c5d396f6b0bf8024baf8ea40e699f0a183bfc339ad3cd53a1405](https://sepolia.etherscan.io/tx/0xf1fd11675212c5d396f6b0bf8024baf8ea40e699f0a183bfc339ad3cd53a1405) |
| 关联合约 | 354,971 | 12346470 | [0x027d3456f0345f5b5ab89cc57d0e82ab043e3d92a7837acd7b93498fd5bf1766](https://sepolia.etherscan.io/tx/0x027d3456f0345f5b5ab89cc57d0e82ab043e3d92a7837acd7b93498fd5bf1766) |
| 核验入库 | 1,695,902 | 12346472 | [0x0991637bcc3496620cbf7532d13b3829c7d46a1091519f582d2f33db20a4c6e6](https://sepolia.etherscan.io/tx/0x0991637bcc3496620cbf7532d13b3829c7d46a1091519f582d2f33db20a4c6e6) |
| 固定价格挂牌 | 440,596 | 12346476 | [0x60347133c1cf276dad29e47e1e938c589f2297f9cec52ccc63fc602042504e8e](https://sepolia.etherscan.io/tx/0x60347133c1cf276dad29e47e1e938c589f2297f9cec52ccc63fc602042504e8e) |
| 取消挂牌 | 215,808 | 12346492 | [0x29d09f5c86d172d8a9b338fc6a7c884bd312d5278a3aa432353bc7e10be8c3f5](https://sepolia.etherscan.io/tx/0x29d09f5c86d172d8a9b338fc6a7c884bd312d5278a3aa432353bc7e10be8c3f5) |
| 固定价格挂牌 | 440,608 | 12346497 | [0x24229c2f236afe686d59a7b91d7b0926e270334974a1a670151cb43d515bf135](https://sepolia.etherscan.io/tx/0x24229c2f236afe686d59a7b91d7b0926e270334974a1a670151cb43d515bf135) |
| 购买卡片 | 290,545 | 12346509 | [0x71151e101c0c03a044a3843ac5957cb526f6fa23953fc96a465ffc0824039d56](https://sepolia.etherscan.io/tx/0x71151e101c0c03a044a3843ac5957cb526f6fa23953fc96a465ffc0824039d56) |
| 申请实物提卡 | 322,096 | 12346514 | [0x484d46be8bfcbac18a95bf9237f7989f2841b9014255b8fb59bba5005401b9c3](https://sepolia.etherscan.io/tx/0x484d46be8bfcbac18a95bf9237f7989f2841b9014255b8fb59bba5005401b9c3) |
| 受理提卡并锁定取消 | 31,320 | 12346519 | [0xce86cda5e50592111b38aaad02d3e69d884945ff2093f1a6b0cb1d3e4e070628](https://sepolia.etherscan.io/tx/0xce86cda5e50592111b38aaad02d3e69d884945ff2093f1a6b0cb1d3e4e070628) |
| 确认交付并销毁凭证（不可撤销） | 218,738 | 12346522 | [0x189015778b3a1e2fd314eeae362a190a2275621b6185f86047b447626901594b](https://sepolia.etherscan.io/tx/0x189015778b3a1e2fd314eeae362a190a2275621b6185f86047b447626901594b) |
| 领取销售款 | 43,784 | 12346527 | [0x2f5fb769eafecad4a97090e7e031702fe468e7d09850022acff173cb3c0c173e](https://sepolia.etherscan.io/tx/0x2f5fb769eafecad4a97090e7e031702fe468e7d09850022acff173cb3c0c173e) |

## Verification and reproduction

- `evidence/sepolia-wallet-export.json`: unmodified browser download containing all 12 confirmed receipts.
- `evidence/sepolia-verification.json`: independent RPC verification of receipts, association, ownership and both deployment creation bytecodes against repository artifacts.
- `evidence/sepolia-lifecycle.json`: separately re-read contract events and final state at the verification block.
- `evidence/sepolia-deployment*.json`: earlier deployment-only checkpoint, retained with explicit provenance.

Set `RPC_URL` to a Sepolia RPC and run:

```sh
npm run contracts:verify -- evidence/sepolia-wallet-export.json /tmp/cardvault-new-verification.json
node scripts/check-recorded-demo.mjs /tmp/cardvault-new-verification.json /tmp/cardvault-new-lifecycle.json
```

Use fresh output names; evidence files are never overwritten by these checks. `check-recorded-demo.mjs` intentionally checks this recorded sample, its accounts and synthetic reference identifiers. The RPC must support historical reads at the verification block.

The verifier distinguishes creation-bytecode matches, decoded direct calls and contract events through an executor. For routed writes it verifies events at CardVault addresses, not the executor's wrapper or all nested calls. A success receipt alone is insufficient. The V2 records do not establish explorer source verification, an independent audit, physical delivery or multiple human participants. Sepolia and local Gas measurements are different datasets.

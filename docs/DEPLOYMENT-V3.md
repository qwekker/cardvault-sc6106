# V3 deployment record — 16 December 2026

- Source: https://github.com/qwekker/cardvault-sc6106 (public).
- Earlier implementation commit: `695fb784f01a9dbab51675bf57095080e55f095e`.
- CI for that earlier commit passed at https://github.com/qwekker/cardvault-sc6106/actions/runs/49704237752 (tests, types, both local evaluations and Worker/static builds).
- V3 public cloud URL: https://cardvault-graded-collection.qwek5605.chatgpt.site
- Public access was explicitly authorized. An unauthenticated HTTP request returned 200 with the V3 wallet HTML.
- The [verified public hosting record](../evidence/v3-verified-cloud-deployment.json) identifies `a5c4da9`. The [testing report](TESTING-V3.md) and [video](DEMO-V3.md) use `4ec8703`. The subsequent local changes have no new deployment.

## Sepolia: both contracts deployed and linked

| Contract / operation | Address / transaction | Block | Gas used |
|---|---|---|---|
| Registry V3 | `0x1bd3c826b0F4011Ca262b141BcF27ab7Dcd3Bd47` | 12346863 | 26148765 |
| Marketplace V3 | `0x50a57B1aB186D13bC8968EE168A3DC71e3769aFd` | 12346894 | 8158939 |
| Association | `0x1d1b5c44f73954a2303751931a669a736afbbe030ac61e7740bf73e86a48fc4a` | 12346895 | 312983 |

Registry creation: https://sepolia.etherscan.io/tx/0xc3b5dbd5c225211814a5bb2f1c6da18d80c6fef76fd3f8e44ddfbf2959de9c97

Marketplace creation: https://sepolia.etherscan.io/tx/0xd970d1768dbb32f6165a1c0625ed0c575a7a549c7ec466068797d24f3dde0fe6

Constructor shipping and challenge windows are 300 seconds each. Treasury, initial custodian and administrator: `0x0258E85f725F2d17f87f0f25984A7FD503448169`.

`evidence/sepolia-v3-deployment-export.json` preserves the browser export. `evidence/sepolia-v3-deployment-verification.json` independently verifies all three canonical receipts, both exact creation bytecodes, constructor arguments, version checks and mutual association through Sepolia RPC. The public manifest now contains this verified contract pair. Historical partial-deployment evidence is retained as a dated observation.

## Two Sepolia sales on this contract pair

| Run | Event evidence | Sale |
| --- | --- | --- |
| Earlier V3 workflow | 12 transactions including the three setup transactions, 20 lifecycle checks and three read-only negative checks | Receipt #1 · 0.001 test ETH |
| [Video in folder 05](DEMO-V3.md) | 16 application transactions and 13 event and state checks. The separate funding transfer is excluded. | Receipt #2 · 0.0001 test ETH |

The two sales total 0.0011 test ETH. Seller, platform and custodian shared a receiving address. The local tests exercised separate beneficiaries. The recorded dispute ended in a verified return to storage. The buyer confirmed the second simulated delivery, burning receipt #2 at block 12,347,754.

Review the saved deployment evidence without a wallet. The warning shown by MetaMask at 08:20 remains unresolved. All physical shipments were simulated.

# V3 deployment record — 16 December 2026

- Source: https://github.com/qwekker/cardvault-sc6106 (private).
- Verified implementation commit: `695fb784f01a9dbab51675bf57095080e55f095e`.
- CI passed: https://github.com/qwekker/cardvault-sc6106/actions/runs/49704237752 (tests, types, both local evaluations and Worker/static builds).
- V3 cloud URL: https://cardvault-graded-collection.qwek5605.chatgpt.site
- Cloud publication succeeded. The participant explicitly authorized public access. The policy is public and an unauthenticated HTTP request returned 200 with the V3 wallet HTML.
- The live V3 Chinese wallet homepage was observed after reload.

## Sepolia: partial, not ready for trading

Registry V3: `0x1bd3c826b0F4011Ca262b141BcF27ab7Dcd3Bd47`.
Creation transaction: https://sepolia.etherscan.io/tx/0xc3b5dbd5c225211814a5bb2f1c6da18d80c6fef76fd3f8e44ddfbf2959de9c97
Block: 12346863. Recorded Gas: 26,148,765.
Constructor windows: 300 seconds each. Exact creation bytecode and receipt canonicality are independently checked in `evidence/sepolia-v3-partial-deployment.json`.

Marketplace creation and association remain pending in the browser workflow. Do not redeploy the existing Registry. Retain its saved address and use the existing pending request / Resume deployment. The public manifest remains pending until both contracts and their association are verified. V2 evidence is unchanged.

No V3 public business lifecycle, delivered presentation or recorded video is claimed.

# CardVault V3 · SC6106 submission guide

**Du Zhuotong · Individual project**

CardVault tests how custody, payment and the right to collect a physical asset change when its receipt is sold. Graded cards are the pilot asset. The public repository contains the application and its documentation. The numbered folders below belong to the course ZIP. Open `00-Index.html` in the extracted package for direct access to its six deliverables.

| Course requirement | Evidence in the submission |
| --- | --- |
| 01 · Technical report | 14-page report and editable Word file. Page 11 reports test results. Page 12 separates measurements from the hypothetical cost model. |
| 02 · System diagrams | Five figures on architecture, contract interaction, data, process and interface. Each is available as PNG, SVG and Mermaid. |
| 03 · Source and history | [Setup instructions](../README.md), 306 source files and [11 commit records](https://github.com/qwekker/cardvault-sc6106/commits/4ec870367ccd4a3b312ff5db3a0684149406d0eb/) through `4ec8703`, followed by the submission update. The [GitHub repository](https://github.com/qwekker/cardvault-sc6106) is public. Reviewers can read the code without signing in. |
| 04 · Deployment and testing | Deployment evidence identifies both Sepolia contracts and the recorded public URL. The 15-page testing report documents release and wallet checks. |
| 05 · Presentation and video | 12 slides with speaker notes, a slide PDF and a 10-minute English video with subtitles and transcript. Slide 9 introduces the recording. |
| 06 · Manual and contribution | Six-page bilingual manual and two-page individual contribution report. The 11 module entries total 40 actual hours. |

## What the evidence verifies

| Record | Result and scope |
| --- | --- |
| Release `4ec8703` | 37 automated tests and 22 English browser checks passed. |
| Local EVM | 27 transactions and 13 assertions covered separate beneficiaries, confirmation, compensation and timeout. |
| Earlier V3 Sepolia run | 12 transactions, 20 lifecycle checks and three expected read-only rejections. Receipt #1 sold for 0.001 test ETH. |
| [Recorded V3 run](DEMO-V3.md) | 16 application transactions and 13 event and state checks. Receipt #2 sold for 0.0001 test ETH. The separate wallet funding transfer is excluded. |
| Settlement | One purchase transfers the receipt and credits the seller, platform and custodian 95%, 3% and 2%. Those roles shared one wallet in the recording. Withdrawals are separate. |
| Redemption | A dispute froze the receipt and its reserve. The arbiter returned it to storage. The buyer then requested delivery again and confirmed receipt, triggering a burn. |
| Reconciliation | Two sales total 0.0011 test ETH. Block 12,347,749 in the video precedes the burn by five blocks. The local index at 12,351,687 has no active receipts. |
| Public and local versions | The hosting record identifies `a5c4da9`. Local review covers the later bilingual interface, layout, build and nine focused tests. These edits have no new deployment. |

The recording shows an unresolved MetaMask site warning at 08:20. Review the saved evidence offline and leave the wallet disconnected. The pilot uses test ETH and simulated shipping. It does not establish physical delivery, legal title or production security.

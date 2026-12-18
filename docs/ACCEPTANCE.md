# SC6106 · CardVault delivery and V2 evidence

**Du Zhuotong · Individual project**

The [V3 submission guide](ACCEPTANCE-V3.md) maps all six requirements to the final files. These include the 14-page technical report, five system figures, a 12-slide deck, the [10-minute video](DEMO-V3.md), a bilingual user manual and the [40-hour individual contribution record](CONTRIBUTIONS-V3.md).

## Historical V2 baseline

| Evidence | What the V2 records establish |
| --- | --- |
| [Contract interaction](REPORT-SOURCE.md) | CardRegistry and CardMarketplace handled registration, listing, purchase, seller payout and simulated redemption. V3 uses a separate pair. |
| [Local tests](TESTING.md) | 19 automated tests, including eight contract tests. The separate local lifecycle produced 10 transactions and 13 assertions. |
| [Sepolia](SEPOLIA.md) | The V2 wallet session produced 12 receipts, including a sale for 0.001 test ETH. Its addresses and receipts are separate from both V3 runs. |
| Hosting | The V2 local build passed. Its upload failed. The later [public V3 deployment](DEPLOYMENT-V3.md) is the one identified in folder 04. |
| Source history | The earlier CI record covers V2. [Git history](https://github.com/qwekker/cardvault-sc6106/commits/4ec870367ccd4a3b312ff5db3a0684149406d0eb/) lists the 11 commits through the V3 recording release, `4ec8703`. |
| Design | The files in `docs/diagrams/` describe earlier designs. Folder 02 contains the five figures used in the final report. |

Local chain transaction hashes apply only to their test runs. The public-chain checks and course demonstration are documented separately in [V3 testing](TESTING-V3.md).

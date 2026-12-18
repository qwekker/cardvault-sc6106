# CardVault V3 individual contribution record

**Du Zhuotong · SC6106 · Individual project**

I spent **40 hours across 11 modules**. The course submission’s individual contribution report describes my decisions on page 1 and records actual hours on page 2.

## Scope and decisions

I drew on my experience collecting cards to select individually graded items for a custody and settlement pilot. I supplied the photographs and specified a bilingual interface, fixed-price sales and the 95% / 3% / 2% split between the seller, platform and custodian. I requested collateral, a delivery challenge period and arbitration to address the risk of failed delivery.

I chose 0.001 test ETH for the earlier Sepolia demonstration. The [recording](DEMO-V3.md) follows a separate purchase at 0.0001 test ETH. I requested a comparison of the two trades, checks with the wallet disconnected, and improvements to language switching, search and mobile layouts. I also asked that the report distinguish measured results from hypothetical shipping savings.

## Actual hours by module

| Module | Work covered | Hours |
| --- | --- | ---: |
| Scope and controls | Stakeholder needs, custody obligations, settlement criteria and limits of the pilot. | 2.5 |
| Catalog and identity | Seven certificate records, fourteen photographs, grading, search and price groups. | 3 |
| Custody registry | Receipt ownership, intake permissions, collateral reserves and listing limits. | 4.5 |
| Sale and settlement | Links between the two contracts, purchase prices, the three credits and withdrawals. | 4 |
| Redemption and disputes | Shipment deadlines, disputes, verified returns, compensation and receipt closure. | 5 |
| Wallet and evidence | Account changes, replacement transactions, permission checks and evidence exports. | 3 |
| Bilingual interface | Six workspaces in English and Chinese, disconnected controls and mobile layouts. | 4 |
| Event index and analytics | Sales and inventory at a common block, median prices, coverage and empty states. | 3.5 |
| Integrated testing | Multi-role scenarios, rejected actions, recovery from failures and reconciliation of events. | 5 |
| Build and handover | Node.js setup, static build, release history and file integrity checks. | 2.5 |
| Report and demonstration | Financial analysis, five diagrams, slides, demonstration chapters and user guides. | 3 |
| Project total | Actual hours worked | 40 |

The figures include review time for each module. Integrated testing covers checks that crossed module boundaries. The total excludes unattended waiting time, a production audit and physical vault operations.

## Project records

- **16 December 2026.** [Git history](https://github.com/qwekker/cardvault-sc6106/commits/4ec870367ccd4a3b312ff5db3a0684149406d0eb/) lists 11 commits through `4ec8703`. Folders 04 and 05 contain the release tests, transaction records and ten-minute demonstration.
- **17 December 2026.** The change inventory in folder 03 identifies later revisions. The index at block 12,351,687 contains two sales and no active receipts.

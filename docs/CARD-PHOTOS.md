# Photographed card demonstration

The public Card gallery uses five PSA cards for the primary consignment, listing, purchase, redemption and comparable-group demonstration. Two CGC cards supplement this flow to show support for multiple grading companies. All fourteen front/back photographs are user-supplied originals, copied byte-for-byte; provenance hashes are in `evidence/card-photo-manifest.json`.

| Demonstration | Card | Certificate | Card grade | Separate details |
| --- | --- | --- | --- | --- |
| PSA primary | 2017 Panini Hoops Jayson Tatum #253 | 145137026 | PSA 10 GEM MT | Same comparable group as 145137027 |
| PSA primary | 2017 Panini Hoops Jayson Tatum #253 | 145137027 | PSA 10 GEM MT | Separate physical card |
| PSA primary | 2025 CBB1 CS Captain Pikachu #09 | 165219754 | PSA 10 GEM MT | Printed number 0709/09 |
| PSA primary | 2025 CBB1 CS Captain Pikachu #09 | 165219755 | PSA 9 MINT | Separate group from PSA 10 |
| PSA primary | 2001 Japanese Pokémon Web Articuno #045 | 165219759 | PSA 10 GEM MT | Holo, 1st Edition |
| CGC extension | 2025 Kayou Honor of Kings Arli | 6180013048 | CGC Pristine 10 | WZD01-CS-008L5, Legendary |
| CGC extension | 2022-23 Panini One and One Chet Holmgren | 6182059001 | CGC 8 NM/MINT | Autograph 10; Blue; serial 08/49 |

The gallery works without a wallet and provides grader filtering, name/certificate search, front/back switching, full-photo enlargement and six comparable groups. “Use for testnet intake” fills the custody form; it does not mint a receipt. A connected authorized custodian must verify the physical card, reserve collateral and sign registration before that card can be listed. Registered receipts show a catalog photograph only when grader, certificate and comparable metadata match.

The catalog does not assert authenticity, custody, listings or sales. Existing synthetic demonstration receipts retain their illustrative images. Analytics continues to use confirmed project-chain events in D1; no catalog prices or sale events are fabricated. Pristine 10 is preserved as a full grade, and Chet's autograph score is not substituted for the card grade.

## Follow the recorded gallery review

- **00:15–01:17** · Compare the two PSA 10 Tatum certificates, the two Captain Pikachu grades and the Articuno edition.
- **01:17–02:05** · Check price groups and the CGC examples. The Chet Holmgren autograph score differs from the card grade.
- **03:00** · The [recording](DEMO-V3.md) shows the PSA 10 Captain Pikachu preset for receipt #2. The reserve is 0.0005 test ETH. The sale price is 0.0001 test ETH.
- **08:55** · Analytics uses confirmed events. Photograph counts do not determine sale volume or active inventory.

For a wallet-free review, search `165219754` and compare the original front and back. Search `Tatum` to see two individual certificates in the same price group.

Automated catalog checks cover original-file integrity, metadata round-tripping, grouping boundaries and strict photo matching (`tests/catalog.test.mjs`).

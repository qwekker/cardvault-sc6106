# CardVault V3 · Guide to the recorded demonstration

**16 December 2026 · English · 10:00 · Release `4ec8703`**

Folder 05 of the course ZIP contains the video, English subtitles, transcript and slides. The chapter list below follows the original recording.

Slide 9 introduces the recording. Follow receipt #2 from intake to sale, dispute, return to storage and final redemption. The pilot shows how a stored asset can change hands while the custodian retains the physical item.

**Review offline.** MetaMask displays an unresolved site warning at 08:20. Leave the wallet disconnected. The recording and saved evidence cover the entire workflow.

| Start | Chapter | What to check |
| --- | --- | --- |
| 00:00 | Welcome to CardVault | Identify the real-world asset and its digital receipt. |
| 00:15 | PSA cards: distinct certificates | Compare the two Tatum certificates. They identify distinct cards in one price group. |
| 00:45 | PSA cards: grade and edition | Check the two Captain Pikachu grades and the Articuno edition. |
| 01:17 | Search and comparable groups | Compare search results with the grouped view. |
| 01:35 | CGC: support for another grader | Distinguish the CGC card grade from the autograph grade. |
| 02:05 | Contracts and MetaMask accounts | Compare the two Sepolia contract addresses with folder 04. |
| 02:30 | Deposit custody collateral | The custodian adds 0.0005 test ETH to the available balance. |
| 03:00 | Register the supplied PSA Pikachu | Registration reserves 0.0005 test ETH for receipt #2. |
| 03:40 | List the receipt and inspect fees | The 0.0001 test ETH price splits 95% / 3% / 2%. The three roles share a receiving wallet. |
| 04:15 | Fund the buyer and purchase | A separate transfer funds the buyer. The confirmed purchase moves receipt #2 and credits the recipients. |
| 05:05 | Request physical redemption | The buyer requests delivery using a fictional reference. |
| 05:35 | Custodian preparation and shipment | Preparation locks cancellation. A shipment commitment starts the challenge period. |
| 06:15 | Open a dispute and review evidence | The buyer disputes delivery. The arbiter selects verified return to the vault. |
| 07:10 | Return to storage and fulfil again | The same buyer starts a second request. The reserve remains in place. |
| 07:55 | Buyer confirmation and receipt burn | The buyer confirms simulated delivery. The contract burns receipt #2. A MetaMask site warning appears at 08:20. |
| 08:35 | Release the bond and withdraw proceeds | The reserve becomes available. Withdrawal clears the accumulated sale credits. |
| 08:55 | Analytics and the database | The display shows two sales totaling 0.0011 test ETH. The checkpoint precedes the burn. |
| 09:30 | Export the evidence | Compare the transaction export with the evidence in folder 04. |

## Reconcile the recording with the report

- The recording contains **16 application transactions and 13 event and state checks**. A separate wallet funding transfer appears as an additional row in the CSV. The earlier V3 run involved 12 transactions and a different sale at 0.001 test ETH.
- The analytics display at block 12,347,749 shows one active receipt valued at 0.0001 test ETH. The burn occurred at 12,347,754. The later local index at 12,351,687 shows zero active receipts. Both sales stay in the history.
- The shipping references are fictitious. Page 12 of the technical report models three resales of one item. The observed sales involved two different receipts.

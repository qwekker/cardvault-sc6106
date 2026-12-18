# CardVault V3 User Manual

## Review the pilot without connecting a wallet

Use the illustrated user manual for the English guide on pages 1–3 and the Chinese guide on pages 4–6. The [chapter guide](DEMO-V3.md) follows the 10-minute English recording. The MetaMask site warning at 08:20 remains unresolved. Keep the wallet disconnected and review the saved evidence.

1. Choose English or 中文. Search for `165219754` in Card gallery and inspect the front, back and original photograph. Search for `Tatum` to compare two certificates in one group.
2. At 02:05 compare the Sepolia addresses with [the deployment record](DEPLOYMENT-V3.md). The shipping and challenge windows each last 300 seconds.
3. At 02:30–05:05 follow the deposit, intake, listing and purchase. Receipt #2 has a reserve of 0.0005 test ETH and sells for 0.0001. The seller, platform and custodian earn 95%, 3% and 2%. One account holds all three roles in the recording.
4. At 05:05–07:55 the buyer requests delivery. Preparation locks cancellation. The buyer disputes shipment, and the arbiter returns the item to storage with its reserve intact. The buyer requests delivery again.
5. At 07:55–08:55 the buyer confirms simulated receipt, which burns the receipt and releases collateral. The receiving account withdraws its credits. No physical parcel was sent.
6. At 08:55 compare the analytics checkpoint with the burn block. At 09:30 compare the evidence export with folder 04. The original V3 sale of 0.001 test ETH and the filmed sale total 0.0011 test ETH.

## 未连接钱包时的评阅步骤

提交包第 06 目录的图文手册第 4–6 页为中文说明。录像 08:20 出现的 MetaMask 网站警告尚未查明原因。评阅时请保持钱包断开，使用录像和已保存的证据。

1. 在右上角切换语言。在卡片图鉴搜索 `165219754`，查看正反面和原图。再搜索 `Tatum`，比较同一价格组中的两张卡。
2. 从录像 02:05 开始核对 Sepolia 合约地址。发货期和挑战期各为 300 秒。
3. 02:30–05:05，托管方为 2 号凭证预留 0.0005 测试 ETH，成交价为 0.0001。卖家、平台、托管方分别获得 95%、3%、2% 的待领款。录像中三个角色共用一个收款钱包。
4. 05:05–07:55，买家申请提货，托管方受理后不能取消。买家对发货提出争议。仲裁员确认退回后，凭证恢复在库，保证金继续锁定。买家再次申请提货。
5. 07:55–08:55，买家确认模拟收货，合约核销凭证并释放保证金，收款方随后领取款项。演示未寄送实物。
6. 08:55 查看市场行情，09:30 核对交易证据。早期 V3 成交 0.001 测试 ETH，加上录像中的 0.0001，两笔共计 0.0011 测试 ETH。

## Checkpoints and recovery

The video checkpoint at 12,347,749 precedes the burn at 12,347,754. The local index at 12,351,687 has no active receipts. Both sales remain in the history. The static export has an earlier checkpoint and cannot synchronize. Inventory estimates use sparse test trades and do not establish market value.

录像中的索引区块为 12,347,749，核销发生在之后的第 5 个区块。本地索引区块 12,351,687 已无有效凭证，仍保留两笔成交。静态快照的区块更早，无法同步。库存估值不代表真实市价。

See the [V3 specification](V3.md) for role permissions, missed shipment deadlines, holder compensation and timeout rules. With no local connection record, clearing the connection is disabled. With no commitment data, the proof export is disabled in the revised local interface.

[V3 设计说明](V3.md)列出了角色权限、逾期发货、持有人赔付和超时处理规则。修订后的本地界面在没有本机记录时禁用“清除本机连接”，没有核验数据时禁用“导出承诺核验文件”。

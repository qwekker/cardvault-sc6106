# CardVault V3 User Manual

## English quick start

1. Open the wallet app in Chrome with MetaMask. Select Sepolia and a funded test account. Use the language button to switch between English and Chinese.
2. Connect the wallet. If a verified V3 deployment is published, its addresses load automatically. Otherwise open Setup and enter both V3 addresses or deploy a new pair. V2 addresses are incompatible.
3. For classroom deployment, choose the 5-minute shipping and challenge windows. The 7-day option is available. The treasury address and windows are fixed after deployment. Review all MetaMask confirmations.
4. The custodian deposits collateral in My assets or Custody before registering a card. Registration reserves a per-card amount. Fill the set, card number and variant carefully because analytics uses those fields for comparable grouping.
5. The holder lists a Stored card at a positive price no greater than its collateral. The default demo price is 0.001 test ETH. A different wallet buys at the exact displayed price; a seller cannot buy their own listing.
6. Seller, platform and custodian claim their balances independently. The split is 95/3/2, with wei rounding remainder credited to the seller. If roles share one wallet, its credits accumulate.
7. The current holder requests redemption using a synthetic evidence reference. The assigned custodian accepts, then records shipment using another synthetic reference. Acceptance locks cancellation. No real name, address or tracking number should be entered in this demo.
8. The holder confirms actual simulated receipt to burn the receipt, or disputes before the challenge closes. If a shipment has not been recorded by the shipping deadline, the holder can dispute. Refresh state before deadline-dependent actions.
9. A dispute freezes the receipt and reserved collateral. The arbiter reviews off-chain classroom evidence and selects delivered, verified return to vault or compensation. Compensation is claimed separately by the holder. Returning to custody keeps collateral reserved.
10. If the challenge closes with no dispute, any wallet can submit finalization. The chain does not run a timer automatically. Export transaction evidence and commitment preimages separately before closing the session.

## 中文操作说明

1. 使用安装 MetaMask 的 Chrome，切换到 Sepolia，连接有测试币的钱包。右上角可切换中英文并记住选择。
2. 在“连接与部署”连接两份 V3 合约，或部署新合约。五分钟窗口仅供课堂演示；七天窗口可选。V2 地址不能用于 V3。
3. 托管方先缴纳保证金，再登记实物演示卡。每张卡占用独立额度；挂牌价不能超过担保额度。请准确填写系列、卡号、版本和评级。
4. 持有人选择在库卡片，以 0.001 测试 ETH 等固定价格挂牌。另一个钱包购买，成交后凭证归买家。卖家、平台、托管方分别领取分账款。
5. 持有人申请提卡，托管方受理并锁定备货，再登记发货。资料编号只使用虚构演示值，页面会生成随机盐和链上承诺。
6. 买家确认收到演示实物后核销；存在问题时在挑战期内提出争议。超过最迟发货时间仍未发货，也可申诉。争议期间无法强制超时核销。
7. 仲裁员核验证据后决定交付完成、实物返回库中或保证金赔付。获赔后到“我的资产”领取赔付。赔付上限是本卡锁定额度。
8. 时间到期后先刷新状态，再提交结算交易。导出交易证据和单独的承诺核验文件；关闭页面会丢失未导出的会话资料。

## Analytics and recovery

Analytics displays confirmed event history, its checkpoint time and sample coverage. Sync again if it is catching up. Missing prices remain unavailable. Static hosting uses the last exported snapshot. Current inventory estimates are not TVL or a reliable external market price.

After changing account or network, reconnect. Cancelled wallet requests do not change contract state. If a deployment is interrupted, keep the saved addresses and use Resume deployment / verify; do not redeploy blindly. If an account loses a custodian role, existing collateral remains reserved and holders can still use deadline remedies. Administrators and arbiters are trusted operational dependencies.

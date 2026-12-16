import {createRoot} from 'react-dom/client';
import ChainLab from '../app/chain-lab';
import '../app/globals.css';

createRoot(document.getElementById('root')!).render(<main className="onchain-shell">
  <nav className="onchain-nav"><a className="wordmark" href={import.meta.env.BASE_URL}>▣ CardVault <span>卡藏</span></a><div><span className="badge">SC6106 · TESTNET</span><a href="https://sepolia.etherscan.io/address/0x929b9463FD4186617c52d149c67BE678767Ab0f3" target="_blank" rel="noreferrer">课程合约</a></div></nav>
  <ChainLab assetBase={import.meta.env.BASE_URL}/>
  <footer className="onchain-footer">已评级单卡寄售、固定价格交易与实物提取。课程测试原型，所有链上支付均为测试 ETH。</footer>
</main>);

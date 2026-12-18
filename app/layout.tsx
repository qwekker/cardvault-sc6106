import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'CardVault V3 · 真实世界资产托管与结算',description:'CardVault V3 以评级卡为试点，演示真实世界资产的托管、链上凭证结算、保证金管理与实物交割。仅供课程测试网演示。',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>;}

import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'CardVault · 卡藏',description:'已评级单卡的寄售、固定价格交易与提卡。课程演示原型。',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>;}

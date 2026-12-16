import { requireChatGPTUser } from './chatgpt-auth';
import CardVault from './vault';
export const dynamic='force-dynamic';
export default async function Home(){ await requireChatGPTUser('/');return <CardVault/>; }

import {createRoot} from 'react-dom/client';
import ChainLabV3 from '../app/chain-lab-v3';
import '../app/globals.css';
createRoot(document.getElementById('root')!).render(<ChainLabV3 assetBase={import.meta.env.BASE_URL} staticMode/>);

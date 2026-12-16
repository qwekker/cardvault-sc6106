import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root:'demo',
  base:process.env.CARDVAULT_BASE_PATH||'/cardvault-sc6106/',
  publicDir:'../public',
  plugins:[react()],
  build:{outDir:'../dist-demo',emptyOutDir:true},
});

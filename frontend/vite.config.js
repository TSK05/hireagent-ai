import { defineConfig } from 'vite';
import {publicFeeds} from './publicFeeds.js';
export default defineConfig({plugins:[publicFeeds()],server:{host:'127.0.0.1',port:5173,strictPort:true,headers:{'Cross-Origin-Opener-Policy':'same-origin-allow-popups','Referrer-Policy':'no-referrer-when-downgrade'},proxy:{'/api':{target:'http://127.0.0.1:8080',changeOrigin:true}}}});

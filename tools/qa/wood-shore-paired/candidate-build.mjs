import {build} from '../node_modules/vite/dist/node/index.js';
await build({root:'.',build:{outDir:'dist',emptyOutDir:true,copyPublicDir:false}});

import {defineConfig} from 'vite';
export default defineConfig({base:'./',publicDir:false,resolve:{dedupe:['three']},build:{target:'es2022',copyPublicDir:false}});

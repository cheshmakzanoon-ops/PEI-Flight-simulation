import {writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {closedSourceMeshes} from './envelope-core.ts';
import {onlyGLB} from './pack-glb.mjs';
const m=closedSourceMeshes();
try{
 const out=process.argv[2];assert(out);
 const {bytes,receipt}=onlyGLB(m);write(out,bytes,{flag:'wx'});console.log(JSON.stringify(receipt,null,2));
}finally{m.dispose();}

import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {decodePNG,glb,H,paired,tile,W,tw,th,edge} from './portable.mjs';
const paths=['prior/east-193-inset-weathered.glb',paired.base];
const bytes=paths.map(x=>read(x)),mods=bytes.map(glb),pins=bytes.map(H);
assert.equal(pins[0],'7bc5a1b9fb7dd5421e673e874a062869beb6f3686fe79195ef4edc2a1ddba125');
const maps=mods.map(m=>m.j.images.map(a=>{
 const v=m.j.bufferViews[a.bufferView];return decodePNG(m.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength));
}));
const rr=v=>Math.round(v*1e6)/1e6;
const stat=(buf,s)=>{
 const [x,y]=tile(s,0),c=(i)=> .2126*buf[i]+.7152*buf[i+1]+.0722*buf[i+2],d=[],l=[];
 let sum=0;
 for(let j=y+edge+1;j<y+th-edge;j++)for(let i=x+edge;i<x+tw-edge;i++){
  const at=(j*W+i)*3,v=c(at);sum+=v;l.push(v);d.push(Math.abs(v-c(at-W*3)));
 }
 const pct=(array,p)=>rr(array[Math.floor((array.length-1)*p)]);l.sort((a,b)=>a-b);d.sort((a,b)=>a-b);
 return {slots:l.length,average:rr(sum/l.length),min1:pct(l,.01),max99:pct(l,.99),
  adjacentVertical95:pct(d,.95),adjacentVertical99:pct(d,.99)};
};
const count=(i)=>{
 const [a,b]=maps.map(x=>x[i]),changedPixels=[];
 for(let s=0;s<2;s++)for(let r=0;r<8;r++){
  const [x,y]=tile(s,r);let n=0;
  for(let j=y;j<y+th;j++)for(let k=x;k<x+tw;k++){const at=(j*W+k)*3;
   if(a[at]!==b[at]||a[at+1]!==b[at+1]||a[at+2]!==b[at+2])n++;
  }
  assert(r===0?n>0:n===0);if(n)changedPixels.push({side:s,role:r,changedL0Pixels:n});
 }
 return changedPixels;
};
const q={scope:'Level-0 decoded generated texture codes only; not native raster/optics, release or mip-tail isolation',
 modelHashes:pins,bodyOnlyChanged:{baseColor:count(0),roughness:count(1)},bodyBySide:[0,1].map(side=>({side,prior:stat(maps[0][0],side),new:stat(maps[1][0],side)})),
 allOther28MapTilesBitExact:true, geometryModified:false, gradeOrLightChanged:false, nativeApproval:false};
const s=JSON.stringify(q,null,2)+'\n';
if(process.argv.includes('--verify'))assert.equal(s,read('ATLAS-COMPARISON.json','utf8'));
else write('ATLAS-COMPARISON.json',s,{flag:'wx'});
console.log(s);

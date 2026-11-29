import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';import assert from 'node:assert/strict';
import {PlaneGeometry} from 'three';
const [base]=process.argv.slice(2);
const [{Terrain},{project},{facet}]=await Promise.all([import(resolve(base,'src/sim/terrain.ts')),import(resolve(base,'src/sim/geo.ts')),import(resolve(base,'src/sim/coastal-terrain.ts'))]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=gunzipSync(readFileSync(resolve(base,'public/world/height.bin.gz')));
assert.equal(sha(raw),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const t=new Terrain(JSON.parse(readFileSync(resolve(base,'public/world/terrain.json'))),new Int16Array(raw.buffer,raw.byteOffset,raw.length/2));
const w=(t.right-t.left)/32,d=(t.bottom-t.top)/22,x0=t.left+4*w,z0=t.top+13*d,m=112,step=113;
const g=new PlaneGeometry(w,d,m,m);g.rotateX(-Math.PI/2);const p=g.getAttribute('position');
for(let i=0;i<p.count;i++)p.setY(i,t.atlasElevation(p.getX(i)+x0+w/2,p.getZ(i)+z0+d/2)+.12);
const digest=sha(Buffer.from(p.array.buffer));
assert.equal(digest,'4c46548efcbc84ec064ce4d99ae1acb962bcfbdc4073621b85a4fe54facd7319');
const src=JSON.parse(readFileSync('private-ground-pairs.json'));
const f=(lon,lat)=>{
 const {x,z}=project(lon,lat),u=(x-x0)/w*m,v=(z-z0)/d*m,i=Math.floor(v)*step+Math.floor(u);
 assert(u>1&&u<m-1&&v>1&&v<m-1&&t.isLand(x,z));
 return facet(u%1,v%1,p.getY(i),p.getY(i+1),p.getY(i+step),p.getY(i+step+1));
};
const quantile=(v,p)=>{const x=[...v].sort((a,b)=>a-b),k=(x.length-1)*p,j=Math.floor(k);return x[j]+(x[Math.ceil(k)]-x[j])*(k-j);};
const old=src.map(r=>f(r[1],r[2])),e=old.map((y,i)=>y-src[i][3]-.12);
const mabs=e.map(Math.abs);
const result={scope:'Original displayed q4-13 N112 typed geometry only. Difference is relative to registered historic source and cannot be transferred as a constant scene datum.',pointCount:src.length,oldMeshSHA:digest,
 oldRenderedMin:Math.min(...old),oldRenderedMax:Math.max(...old),oldMinusRawPlusLiftMedian:quantile(e,.5),oldAbsoluteP90:quantile(mabs,.9),noIndependentSecondRawLine:true};
writeFileSync('egmont-old-replay.json',JSON.stringify(result,null,2)+'\n');console.log(result);

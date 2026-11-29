/** Independent repo-derived actual N112 + old neighbor stitching + exact signed patch append; no browser. */
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const [repo,folder]=process.argv.slice(2,4).map(x=>resolve(x)),key=process.argv[4],base=pathToFileURL(repo+'/src/').href;
registerHooks({resolve(i,c,next){return i==='three'||i.startsWith('three/')?next(i,{...c,parentURL:pathToFileURL(repo+'/package.json').href}):next(i,c);},
 load(u,c,next){const a=next(u,c);return u.startsWith(base)&&a.source?{...a,source:Buffer.from(a.source).toString().replaceAll('import.meta.env.BASE_URL',"'/offline-replay/'")}:a;}});
const v=s=>read(repo+'/public/world/'+s),q=s=>JSON.parse(v(s)),h=a=>createHash('sha256').update(a).digest('hex'),B=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const ab=a=>a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength),imp=s=>import(pathToFileURL(repo+'/src/'+s).href);
const [T,{Terrain},{World},{WORLD_COLS,WORLD_ROWS}]=await Promise.all([import('three'),imp('sim/terrain.ts'),imp('render/world.ts'),imp('sim/coastal-terrain.ts')]);
assert.equal(T.REVISION,'187');
const s=JSON.parse(read(folder+'/stock.json')),meta=JSON.parse(read(folder+'/mesh.json')),ts=q('terrain.json'),g=gunzipSync(v(ts.file));assert.equal(h(g),s.sgTerrainSha);
assert.equal(h(read(folder+'/CANDIDATE-SHA256SUMS')),'24d1fcb1c2835fb79378d66ab60a5e59c53f7a763514e182519983d3879fb500');
const terrain=new Terrain(ts,new Int16Array(ab(g)));
const w=(terrain.right-terrain.left)/WORLD_COLS,d=(terrain.bottom-terrain.top)/WORLD_ROWS;
assert(key?.startsWith('112:'));const L=key.slice(4).split(',').map(Number);
assert(L.length===4&&L.every(n=>[8,28,56,112].includes(n)));
const byId=new Map([['26-13',{lod:L[0]}],['27-14',{lod:L[1]}],['26-15',{lod:L[2]}],['25-14',{lod:L[3]}]]);
const world=Object.assign(Object.create(World.prototype),{terrain,mat:new T.MeshBasicMaterial(),byId});
const t={i:26,j:14,lod:112,x0:terrain.left+26*w,z0:terrain.top+14*d,w,d};
const old=world.patch(t.x0,t.z0,w,d,112);old.updateMatrixWorld(true);
assert.deepEqual(old.position.toArray(),s.origin);
for(const k of ['position','normal','uv'])assert.equal(h(B(old.geometry.attributes[k].array)),s.pins[k].sha256);
assert.equal(h(B(old.geometry.index.array)),s.pins.index.sha256);
assert.equal(world.rebuildPreviewRim(t,old),key);
const attr=old.geometry.attributes,index=old.geometry.getIndex();
const lane=(name,cls)=>{
 const raw=read(folder+'/'+name+'.bin');assert.equal(h(raw),meta.sha256[name]);return new cls(ab(raw));
};
const pa=lane('position',Float32Array),ia=lane('faces',Uint16Array),pm=lane('parents',Uint8Array),rim=lane('rim-addresses',Int32Array);
const al=attr.position.count;const vmap=new Map();let count=al;
for(let x=0;x<rim.length;x++)vmap.set(x,rim[x]===-1?count++:rim[x]);
const roles=new Map(s.rows.map(c=>[c.cell[0]+c.cell[1]*112,c.originalFace]));
const selected=new Map();
for(let n=0;n<ia.length;n+=3){
 const k=pm[n]+112*pm[n+1];assert(roles.has(k));assert(ia[n]<rim.length&&ia[n+1]<rim.length&&ia[n+2]<rim.length);
 const c=selected.get(k)||[];c.push(vmap.get(ia[n]),vmap.get(ia[n+1]),vmap.get(ia[n+2]));selected.set(k,c);
}
const E=new Uint16Array(index.count+ia.length-18*3);let cursor=0,outside=0;
for(let j=0;j<index.count;j+=6){
 const k=j/6,b=index.array.subarray(j,j+6),t=selected.get(k);
 if(t){assert.deepEqual(Array.from(b),roles.get(k));E.set(t,cursor);cursor+=t.length;}
 else {E.set(b,cursor);cursor+=6;outside+=2;}
}
assert.equal(cursor,E.length);assert.equal(outside,25070);
const stockAttrs={};const candidateAttrs={};
for(const [k,sz,val] of [['position',3,pa],['normal',3,lane('normal',Float32Array)],['uv',2,lane('uv',Float32Array)]]){
 const P=attr[k].array,n=new Float32Array(count*sz);n.set(P);
 for(let i=0;i<rim.length;i++){
  const slot=vmap.get(i);assert(slot>=0&&slot<count);
  if(rim[i]===-1)n.set(val.subarray(i*sz,(i+1)*sz),slot*sz);
  else assert.deepEqual(n.subarray(slot*sz,(slot+1)*sz),val.subarray(i*sz,(i+1)*sz));
 }
 assert.deepEqual(n.subarray(0,P.length),P);
 stockAttrs[k]=h(B(P));candidateAttrs[k]=h(B(n));
}
stockAttrs.index=h(B(index.array));candidateAttrs.index=h(B(E));
console.log(JSON.stringify({scope:'Independent already seam-stitched active N112 replay; stock full buffer prefix and all 25,070 foreign faces original. Numerical proof, not observed renderer.',originalTyped:stockAttrs,replacementTyped:candidateAttrs,world:old.matrixWorld.elements.slice(),liveRimLevels:key,retainedOriginalForeignFaces:outside,oldV:al,newV:count,oldT:index.count/3,newT:E.length/3},null,2));

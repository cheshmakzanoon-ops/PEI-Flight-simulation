// Source-free independent exact original q03020 stock P/UV role footprints.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {createRequire,registerHooks} from 'node:module';import assert from 'node:assert/strict';import {gunzipSync as gun} from 'node:zlib';
const [root,path,place]=process.argv.slice(2),src=pathToFileURL(root+'/src/').href,H=b=>createHash('sha256').update(b).digest('hex');
assert.ok(['node','browser'].includes(place));
registerHooks({load(u,c,next){const q=next(u,c);if(!u.startsWith(src)||!q.source)return q;
 let s=Buffer.from(q.source).toString().replaceAll('import.meta.env.BASE_URL',"'/offline-only/'");
 if(place==='browser')s=s.replace('export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);','export const METRES_PER_LON=76762.59317717305;');
 return {...q,source:s};}});
const imp=p=>import(pathToFileURL(join(root,'src',p)).href), req=createRequire(join(root,'package.json'));
const [T,{Buildings},{Terrain},{SEACOW},{authenticatedOwnerVariant}]=await Promise.all([
 import(pathToFileURL(req.resolve('three').replace('three.cjs','three.module.js')).href),imp('render/buildings.ts'),
 imp('sim/terrain.ts'),imp('render/seacow-exterior-seat.ts'),imp('render/indian-river/authored-owner-variant.ts')]);
assert.equal(T.REVISION,'187');
const world=(p)=>read(join(root,'public/world',p)),doc=p=>JSON.parse(world(p));
const ti=doc('terrain.json'),data=gun(world(ti.file));assert.equal(H(data),ti.sha256);
const terrain=new Terrain(ti,new Int16Array(data.buffer,data.byteOffset,data.byteLength/2));
const atlas=doc('buildings/index.json'),pack=world('buildings/'+atlas.file);
const tile=atlas.tiles.find(t=>t.id===SEACOW.id);assert.equal(H(pack),atlas.sha256);assert.equal(atlas.sha256,SEACOW.atlas);
assert.equal(tile.count,SEACOW.rows);const bytes=pack.subarray(tile.offset,tile.offset+tile.bytes);assert.equal(H(bytes),SEACOW.chunk);
const rows=JSON.parse(gun(bytes)).features,scene=new T.Scene();scene.environment=new T.Texture();
const building=new Buildings(scene,terrain,[tile],{read(){throw new Error('offline-only emit');}},atlas.sha256);
const m=building.generate(rows,building.tiles[0],false,SEACOW.ordinal,false,SEACOW.chunk);m.updateMatrixWorld(true);
const g=m.geometry,p=g.getAttribute('position'),uv=g.getAttribute('uv'),r=g.getAttribute('topFlag');
assert.equal(g.index,null);assert.equal(p.count,15972);
const arts=new T.Group(),alt=authenticatedOwnerVariant(m,arts,m.userData.beaconTriangles,SEACOW.proof).alternateForProof();
const digest=a=>H(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
const idx=alt.getIndex(),pins=Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,digest(a)]));
assert.deepEqual(m.position.toArray(),[place==='node'?-44922.92801655165:-44922.928016551654,0,19780.447887501585]);
assert.equal(pins.position,'722eb2c57d050bc66d7a36ae7a9973f280d450919fca0b8c2e678ebebfec9f15');
assert.equal(pins.uv,'eb121db1ddeb6982d5df0d4ae5e0df7288d96a569d61287c8983e67d956207c3');
assert.equal(idx.count,15906);assert.equal(digest(idx),'0afab496fb026de5698b8726db8c515f2828fbbf3b3d53e7ab42e51826f4382e');
const ranges=[[3177,[67,67,67,67,65,71,95,71]],[10896,[44,59,63,35]]];
let charts=[];
for(const [a,tags]of ranges)for(const [i,tag]of tags.entries()){
 const start=a+i*6,number=charts.length,faces=[];
 for(let j=start;j<start+6;j+=3){
  faces.push([0,1,2].map(k=>{const f=j+k;
   assert.equal(r.getX(f),0);assert.ok(idx.array.includes(f));
   return [...new T.Vector3().fromBufferAttribute(p,f).applyMatrix4(m.matrixWorld).toArray(),uv.getX(f)/2.62,uv.getY(f)/3.08];}));
 }
 charts.push({number,tag,faces});
}
write(path,JSON.stringify({place,world:m.matrixWorld.toArray(),pins,index:digest(idx),charts},null,2)+'\n');

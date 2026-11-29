import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync as read,writeFileSync as write,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const repo=resolve(process.argv[2]),base=pathToFileURL(realpathSync(repo+'/src')+'/').href;
registerHooks({
 resolve(i,c,next){return i==='three'||i.startsWith('three/')?next(i,{...c,parentURL:pathToFileURL((process.env.PEI_NODE_ROOT||repo)+'/package.json').href}):next(i,c);},
 load(u,c,next){const a=next(u,c);return u.startsWith(base)&&a.source?{...a,source:Buffer.from(a.source).toString().replace('export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);','export const METRES_PER_LON = 76762.59317717305;').replaceAll('import.meta.env.BASE_URL',"'/offline-preflight/'")}:a;}
});
const v=s=>read(repo+'/public/world/'+s),h=a=>createHash('sha256').update(a).digest('hex');
const M=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const imp=s=>import(pathToFileURL(repo+'/src/'+s).href);
const [T,{Terrain},{World},geo,{WORLD_COLS,WORLD_ROWS}]=await Promise.all([import('three'),imp('sim/terrain.ts'),imp('render/world.ts'),imp('sim/geo.ts'),imp('sim/coastal-terrain.ts')]);
assert.equal(T.REVISION,'187');
const ts=JSON.parse(v('terrain.json')),b=gunzipSync(v(ts.file));
assert.equal(h(b),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const {loadCoastalSurveys}=await imp('sim/coastal-terrain.ts'), {loadHarbourCover}=await imp('sim/harbour-cover.ts'),{Cover}=await imp('sim/cover.ts');const fetcher=async url=>new Response(read(repo+'/public'+new URL(url).pathname)),fsBase='http://only.local/world/';const [surveys,harbour]=await Promise.all([loadCoastalSurveys(fsBase,fetcher),loadHarbourCover(fsBase,fetcher)]);assert.equal(surveys.length,2);assert.ok(harbour);
const cc=JSON.parse(v('cover.json')),cb=gunzipSync(v(cc.file));const terrain=new Terrain(ts,new Int16Array(b.buffer,b.byteOffset,b.length/2),surveys),cover=new Cover(cc.width,cc.height,new Uint8Array(cb.buffer,cb.byteOffset,cb.length),harbour,cc.compressedSha256,undefined,undefined,h(cb));
const tw=(terrain.right-terrain.left)/WORLD_COLS,td=(terrain.bottom-terrain.top)/WORLD_ROWS;

const out=process.argv[3],i=8,j=14,n=112;const tile={i,j,lod:n,x0:terrain.left+i*tw,z0:terrain.top+j*td,w:tw,d:td};
const scene=new T.Scene(),material=new T.ShaderMaterial({side:T.DoubleSide}),lab=Object.assign(Object.create(World.prototype),{terrain,cover,scene,shoreFaces:[],pondMeshes:[],byId:new Map([['8-13',{lod:56}],['9-14',{lod:56}],['8-15',{lod:112}],['7-14',{lod:112}]]),reliefActive:new Set(),grades:new Map(),mat:material});
const m=lab.patch(tile.x0,tile.z0,tw,td,n);const seam=lab.rebuildPreviewRim(tile,m);m.updateMatrixWorld(true);
const pp=m.geometry.getAttribute('position'),uv=m.geometry.getAttribute('uv'),ix=m.geometry.getIndex();
const P=h(M(pp.array)),UV=h(M(uv.array)),E=h(M(ix.array));assert.equal(P,'920c97dfac152913ce2074add5b30cf4a6f9e86f4f16497b0d356a0a48ce2b0d');assert.equal(UV,'5b3a78d0c405710128610029ffed60435870df58bd59dbe8129acf83ef141168');assert.equal(E,'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa');
for(const [k,a]of [['P',pp],['UV',uv],['E',ix]])write(out+'/ground-'+k+'.bin',M(a.array));
lab.addShoreFaces(material,material.clone(),false,undefined,false,undefined,true,true,[material.clone(),material.clone()]);const olds=lab.shoreFaces.filter(o=>o.geometry.getAttribute('position').count===8370&&h(M(o.geometry.getAttribute('position').array))==='044ec5bd8e06296167344e6b40498b7fd7c9189c2df7a5eb0b56fe848165550a');assert.equal(olds.length,1);write(out+'/bank-P.bin',M(olds[0].geometry.getAttribute('position').array));
console.log(JSON.stringify({terrain:{P,UV,E,Etype:ix.array.constructor.name,origin:m.position.toArray(),tile,seam},source:{terrain:ts.sha256,cover:h(cb),coverShape:[cc.height,cc.width],bounds:[terrain.left,terrain.top,terrain.right,terrain.bottom]},bank:{P:h(M(olds[0].geometry.getAttribute('position').array)),UV:h(M(olds[0].geometry.getAttribute('uv').array))}},null,2));

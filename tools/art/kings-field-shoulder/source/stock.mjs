import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const repo=resolve(process.argv[2]),base=pathToFileURL(repo+'/src/').href;
registerHooks({
 resolve(i,c,next){return i==='three'||i.startsWith('three/')?next(i,{...c,parentURL:pathToFileURL(repo+'/package.json').href}):next(i,c);},
 load(u,c,next){const a=next(u,c);return u.startsWith(base)&&a.source?{...a,source:Buffer.from(a.source).toString().replaceAll('import.meta.env.BASE_URL',"'/offline-preflight/'")}:a;}
});
const v=s=>read(repo+'/public/world/'+s),h=a=>createHash('sha256').update(a).digest('hex');
const M=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const imp=s=>import(pathToFileURL(repo+'/src/'+s).href);
const [T,{Terrain},{World},geo,{WORLD_COLS,WORLD_ROWS}]=await Promise.all([import('three'),imp('sim/terrain.ts'),imp('render/world.ts'),imp('sim/geo.ts'),imp('sim/coastal-terrain.ts')]);
assert.equal(T.REVISION,'187');
const ts=JSON.parse(v('terrain.json')),b=gunzipSync(v(ts.file));
assert.equal(h(b),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const terrain=new Terrain(ts,new Int16Array(b.buffer,b.byteOffset,b.length/2));
const tw=(terrain.right-terrain.left)/WORLD_COLS,td=(terrain.bottom-terrain.top)/WORLD_ROWS;
const m=World.prototype.patch.call({terrain,mat:new T.MeshBasicMaterial()},terrain.left+26*tw,terrain.top+14*td,tw,td,112);
const p=m.geometry.getAttribute('position'),uv=m.geometry.getAttribute('uv'),normal=m.geometry.getAttribute('normal'),idx=m.geometry.getIndex();
assert.equal(p.count,12769);assert.equal(idx.count,75264);assert.equal(m.userData.subdiv,112);
const address=(x,z)=>z*113+x;
const cells=[[61,37],[61,38],[62,38],[61,39],[62,39],[60,40],[61,40],[62,40],[63,40]];
const selected=new Set(cells.map(([i,j])=>i+','+j));
const rim=[],external=new Set(),rows=[];
for(const [i,j] of cells){
 const ring=[address(i,j),address(i+1,j),address(i+1,j+1),address(i,j+1)];
 const facesBase=(j*112+i)*6;
 const originalFace=Array.from(idx.array.subarray(facesBase,facesBase+6));
 assert.equal(new Set(originalFace).size,4);
 const xyz=ring.map(k=>[p.getX(k)+m.position.x,p.getY(k),p.getZ(k)+m.position.z]);
 for(const [n,side] of [[[i,j-1],[0,1]],[[i+1,j],[1,2]],[[i,j+1],[2,3]],[[i-1,j],[3,0]]]){
  if(!selected.has(n.join(','))){rim.push({addresses:side.map(s=>ring[s]),xyz:side.map(s=>xyz[s])});side.forEach(s=>external.add(ring[s]));}
 }
 rows.push({cell:[i,j],addresses:ring,xyz,originalFace});
}
const pins=Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,a])=>[k,{sha256:h(M(a.array)),type:a.array.constructor.name,entries:a.count,lanes:a.itemSize}]));
pins.index={sha256:h(M(idx.array)),type:idx.array.constructor.name,entries:idx.count,lanes:1};
pins.rimPNUV=h(Buffer.concat(Array.from(external).sort((a,b)=>a-b).flatMap(k=>[p,normal,uv].map(a=>M(a.array.subarray(k*a.itemSize,(k+1)*a.itemSize))))));
const result={scope:'Three.js r187 World.patch actual decoded stock DEM without optional overlays. Native must authenticate it and all live peers; not held high-resolution data.',tile:'26-14',stockConfiguration:'N112',sgTerrainSha:h(b),three:T.REVISION,origin:m.position.toArray(),geo:{origin:geo.ORIGIN,lonM:geo.METRES_PER_LON,latM:geo.METRES_PER_LAT},span:{w:tw,d:td},lift:p.getY(p.count-1)-terrain.atlasElevation(p.getX(p.count-1)+m.position.x,p.getZ(p.count-1)+m.position.z),pins,rows,rim};
console.log(JSON.stringify(result,null,2));

import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {registerHooks} from 'node:module';
const [root,storage,coordinate='node']=process.argv.slice(2);
const H=a=>createHash('sha256').update(a).digest('hex'),R=n=>read(join(root,n)),
 j=n=>JSON.parse(R('public/world/'+n)), asset=n=>R('public/world/'+n),src=pathToFileURL(root+'/src/').href,
 imp=s=>import(pathToFileURL(join(root,'src',s)).href);
assert(['node','chromium-coordinate-hypothesis'].includes(coordinate));
if(coordinate==='chromium-coordinate-hypothesis')registerHooks({load(u,c,n){
 const r=n(u,c);if(u!==src+'sim/geo.ts'||!r.source)return r;
 const s=Buffer.from(r.source).toString(),k='export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);';
 assert.equal(s.split(k).length,2);
 return{...r,source:s.replace(k,'export const METRES_PER_LON = 76762.59317717305;')};
}});
const [{Buildings},{Terrain},{MONTAGUE_HALL:hall},{MONTAGUE_MACDONALD:croft}]=await Promise.all(
 ['render/buildings.ts','sim/terrain.ts','render/montague-hall.generated.ts','render/montague-macdonald.generated.ts'].map(imp));
const manifest=j('buildings/index.json'),pack=asset(manifest.file? 'buildings/'+manifest.file:'buildings/tiles.pack'),tile=manifest.tiles.find(x=>x.id==='q103301'),
 wire=pack.subarray(tile.offset,tile.offset+tile.bytes),rows=JSON.parse(gunzipSync(wire)).features;
assert.equal(H(pack),hall.atlasSha256);assert.equal(H(wire),'9328d7a65c09a8524cea35200205b08985a3589e2ee137d070e404e774981bfa');
assert.deepEqual(rows[232].footprint,hall.source);assert.deepEqual(rows[350].footprint,croft.source);
const meta=j('terrain.json'),zip=gunzipSync(asset(meta.file));assert.equal(H(zip),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const tr=new Terrain(meta,new Int16Array(zip.buffer,zip.byteOffset,zip.byteLength/2)),s=new T.Scene();
s.environment=new T.Texture();s.environment.mapping=T.EquirectangularReflectionMapping;
const b=new Buildings(s,tr,[tile],undefined,manifest.sha256),m=b.generate(rows,b.tiles[0]);m.updateMatrixWorld(true);
const g=m.geometry,attrs=g.attributes,p=g.getAttribute('position'),tags=g.getAttribute('facadeStyle'),roles=g.getAttribute('topFlag');
assert.equal(p.count,41529); assert.equal(g.index,null);
const XYZ=i=>[p.getX(i),p.getY(i),p.getZ(i)];
const r=hall.ring.map(([u,z])=>new T.Vector2(u+hall.originXZ[0],z+hall.originXZ[1]));
const A=r[hall.frontEdge],B=r[(hall.frontEdge+1)%r.length],axis=B.clone().sub(A).normalize(),normal=new T.Vector2(-axis.y,axis.x);
const dAt=i=>new T.Vector2(p.getX(i)+m.position.x,p.getZ(i)+m.position.z).sub(A).dot(normal);
const shapes={hall:[],croft:[],back:[],bays:[]},lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
for(let i=0;i<p.count;i+=3){
 const V=[i,i+1,i+2]; assert(V.every(k=>tags.getX(k)===tags.getX(i)&&roles.getX(k)===roles.getX(i)));
 const id=tags.getX(i),feature=id===47?'hall':id===48?'croft':undefined;
 if(feature)shapes[feature].push({i,s:V.map(XYZ)});
 if(i>=29136&&i<29196){
  assert.equal(id,48);assert.equal(roles.getX(i),50);shapes.back.push({i,s:V.map(XYZ)});
 }
 // Existing actual emitter: original front low optical pane at .290 m depth;
 // upper front sash is .186m; rear sides .16m. No other source window shares.
 if(id===47&&roles.getX(i)===45&&V.every(k=>Math.abs(dAt(k)-.29)<.0002)){
  shapes.bays.push({i,s:V.map(XYZ)});
 }
}
assert.equal(shapes.hall.length,645);assert.equal(shapes.croft.length,1219);assert.equal(shapes.back.length,20);assert.equal(shapes.bays.length,6);
const spans=q=>{
 const list=[];
 for(const {i}of q){const last=list.at(-1);if(last?.[1]===i)last[1]+=3;else list.push([i,i+3]);}
 return list;
};
const ranges=Object.fromEntries(Object.entries(shapes).map(([k,v])=>[k,spans(v)]));
assert(ranges.bays.length===3&&ranges.bays.every(([a,b])=>b-a===6));
const proof={coordinate,world:m.matrixWorld.toArray(),wire:H(wire),atlas:H(pack),tileId:'q103301',rows:tile.count,byteRange:[tile.offset,tile.bytes],
 geom:{count:p.count,indexed:false},limits:ranges,
 attr:Object.fromEntries(Object.entries(attrs).map(([k,a])=>[k,{width:a.itemSize,tag:a.array.constructor.name,normal:a.normalized,version:a.version,sha256:H(a.array)}])),
 program:{v:H(m.material.vertexShader),f:H(m.material.fragmentShader)},
 plane:{frontEdge:hall.frontEdge,outward:normal.multiplyScalar(-1).toArray(),bayDepth:.29},
 shapes};
write(storage,JSON.stringify(proof)+'\n');
console.log(JSON.stringify({coordinate,ranges,plane:proof.plane,check:proof.program,attrs:proof.attr}));

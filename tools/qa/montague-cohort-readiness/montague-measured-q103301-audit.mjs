/** Exact real authored whole building tile against both existing terrain sources.
 * Unmounted browser-companion CPU only. No product, route, field or source edit. */
import assert from 'node:assert/strict';
import {pathToFileURL as url} from 'node:url';
import {readFileSync as read} from 'node:fs';
import {gunzipSync as unzip} from 'node:zlib';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const [base,stockProfile]=process.argv.slice(2);
const rootUrl=url(base+'/src/').href;
registerHooks({load(u,c,n){
 const r=n(u,c); if(!u.startsWith(rootUrl)||!r.source)return r;
 return {...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")};
}});
const mod=p=>import(url(base+'/'+p).href);
const [T,{Terrain},{loadCoastalSurveys},{loadMontagueFoundation},{Buildings}]=await Promise.all([
 'node_modules/three/build/three.module.js','src/sim/terrain.ts','src/sim/coastal-terrain.ts',
 'src/sim/montague-foundation.ts','src/render/buildings.ts'].map(mod));
assert.equal(T.REVISION,'187');
const H=q=>createHash('sha256').update(q).digest('hex');
const bytes=q=>new Uint8Array(q.buffer,q.byteOffset,q.byteLength), source=f=>read(base+'/public/world/'+f);
const s=JSON.parse(source('terrain.json')),j=JSON.parse(source('buildings/index.json'));
const compressed=source(s.file),raw=unzip(compressed),plan=JSON.parse(read(stockProfile));
assert.equal(H(raw),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(H(read(stockProfile)),'ff24d22c75dfb96d8531bf194be7e13198950a77baf9c0af1723e80d83df1d0f');
const f=async u=>new Response(source(u));
const [regions,alt]=await Promise.all([loadCoastalSurveys('',f),loadMontagueFoundation('',f)]);
assert(alt&&regions.length===2);
const t=[new Terrain(s,new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength/2),regions),
 new Terrain(s,new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength/2),[...regions,alt.ground])];
const pack=source('buildings/tiles.pack'), e=j.tiles.find(q=>q.id==='q103301'), c=pack.subarray(e.offset,e.offset+e.bytes);
assert.equal(H(pack),plan.atlas);assert.equal(H(c),plan.wire);assert.equal(c.length,26654);
const data=JSON.parse(unzip(c)).features;assert.equal(data.length,582);
function renderCompile(terrain){
 const scene=new T.Scene(), sky=new T.Texture();sky.mapping=T.EquirectangularReflectionMapping;scene.environment=sky;
 const b=Reflect.construct(Buildings,[scene,terrain,[e],{read(){throw Error('no network');}},j.sha256]);
 const m=b.generate(data,b.tiles[0],false,undefined,false,e.sha256);
 m.updateMatrixWorld(true);assert(m.geometry.index===null);
 return m;
}
const range=(a,style)=>{
 const indices=Array.from(a).map((c,i)=>c===style?i:-1).filter(i=>i>=0);
 const low=indices[0],max=indices.at(-1)+1;
 assert(indices.length===max-low&&low%3===0&&max%3===0);
 return [low,max];
};
const M=t.map(renderCompile),G=M.map(m=>m.geometry);
const P=G.map(g=>g.getAttribute('position')),F=G.map(g=>g.getAttribute('facadeStyle')),U=G.map(g=>g.getAttribute('uv')),R=G.map(g=>g.getAttribute('topFlag'));
assert(M.every(q=>q.matrixWorld.elements.every((n,i)=>n===plan.world[i])));
assert(G[0].getAttribute('position').count===plan.geom.count);
for(const [k,q] of Object.entries(G[0].attributes))assert.equal(H(bytes(q.array)),plan.attr[k].sha256);
const roles=([a,b],r,arr)=>Object.fromEntries([...new Set(r.slice(a,b))].sort((a,b)=>a-b).map(z=>{
 const ids=[];
 for(let i=a;i<b;i++)if(r[i]===z)ids.push(i);
 const p=Float32Array.from(ids.flatMap(i=>[arr.getX(i),arr.getY(i),arr.getZ(i)]));
 return [z,{v:ids.length,positionSHA:H(bytes(p))}];
}));
const footprints=[47,48].map(s=>{
 const B=F.map(f=>range(f.array,s));const guards=B.map((v,i)=>roles(v,R[i].array,P[i]));
 const parts=B.map((v,i)=>({range:v,positions: H(bytes(P[i].array.subarray(v[0]*3,v[1]*3))),
  uv:H(bytes(U[i].array.subarray(v[0]*2,v[1]*2))),topFlags:H(bytes(R[i].array.subarray(v[0],v[1]))),colors:H(bytes(G[i].getAttribute('color').array.subarray(v[0]*3,v[1]*3))),perRole:guards[i]}));
 return {facade:s,kind:s===47?'567 Town Hall':'571 Croft',parts};
});
const [oldHall,newHall]=footprints[0].parts.map(q=>q.range);
const oldV=plan.limits.bays;const move=([l,u])=>[l-oldHall[0]+newHall[0],u-oldHall[0]+newHall[0]];
const newV=oldV.map(move);
const matched=oldV.map(([l,u],n)=>{
 const [a,b]=newV[n];assert(u-l===6&&b-a===6&&a>=newHall[0]&&b<=newHall[1]);
 const dy=[];
 for(let k=0;k<6;k++){
  assert(P[0].getX(l+k)===P[1].getX(a+k)&&P[0].getZ(l+k)===P[1].getZ(a+k)&&
   R[0].getX(l+k)===45&&R[1].getX(a+k)===45);
  dy.push(P[1].getY(a+k)-P[0].getY(l+k));
 }
 return {stock:[l,u],preview:[a,b],sameXZ:true,yDeltaM:[Math.min(...dy),Math.max(...dy)],
  positionHash:[H(bytes(P[0].array.subarray(l*3,u*3))),H(bytes(P[1].array.subarray(a*3,b*3)))]};
});
console.log(JSON.stringify({scope:'Unmounted real q103301 construction from exact Q675-compatible emitter and local signed both terrain sources; these typed hashes/ranges are Node-origin, not browser ownership, a native optical test, or authorization for a coupled scene.',
 wire:plan.wire, stockAtlas:plan.atlas,nodeReferenceSHA:H(read(stockProfile)),world:M[0].matrixWorld.elements,
 frames:G.map(g=>({count:g.getAttribute('position').count,arrayHashes:Object.fromEntries(Object.entries(g.attributes).map(([k,q])=>[k,H(bytes(q.array))]))})),
 footprints,matchedSixHallBayTriangles:matched},null,2));

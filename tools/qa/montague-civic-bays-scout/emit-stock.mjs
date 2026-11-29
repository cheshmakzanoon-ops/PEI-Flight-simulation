import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
const [root,prelock,native]=process.argv.slice(2), uri=pathToFileURL(root+'/src/').href;
registerHooks({load(u,c,n){const r=n(u,c);if(!u.startsWith(uri)||!r.source)return r;return{...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")};}});
const require=createRequire(join(root,'package.json')), T=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
assert.equal(T.REVISION,'187');
const get=(n)=>import(pathToFileURL(root+'/src/'+n).href);
const [{Terrain},{Cover},{step,spawn,FIXED_STEP,neutral},{runwayAt},{project,geographic},{Buildings},{MONTAGUE_HALL:hall},{MONTAGUE_MACDONALD:croft},{createAircraft},{Vegetation},{ForestStream},{HedgeStream}]=await Promise.all(
 ['sim/terrain.ts','sim/cover.ts','sim/flight.ts','sim/places.ts','sim/geo.ts','render/buildings.ts','render/montague-hall.generated.ts','render/montague-macdonald.generated.ts',
  'render/aircraft.ts','render/vegetation.ts','sim/forest-stream.ts','sim/hedge-stream.ts'].map(get));
const H=q=>createHash('sha256').update(q).digest('hex'),file=f=>read(join(root,'public',f)),j=f=>JSON.parse(file(f));
const ti=j('world/terrain.json'),ci=j('world/cover.json'),he=gunzipSync(file('world/'+ti.file)),cb=gunzipSync(file('world/'+ci.file));
assert.equal(H(he),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(H(cb),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const terra=new Terrain(ti,new Int16Array(he.buffer,he.byteOffset,he.byteLength/2)),cover=new Cover(ci.width,ci.height,cb);
const floor=(x,z)=>{const land=cover.distance(terra,x,z)>=0;return{height:terra.contactHeight(x,z,land),land,runway:!!runwayAt(x,z)}};
const atlas=j('world/buildings/index.json'),pack=file('world/buildings/tiles.pack');
assert.equal(H(pack),atlas.sha256);const ent=atlas.tiles.find(x=>x.id==='q103301'), bytes=pack.subarray(ent.offset,ent.offset+ent.bytes);
assert.equal(H(bytes),ent.sha256);
const rows=JSON.parse(gunzipSync(bytes)).features, s=new T.Scene(), sky=new T.Texture(); sky.mapping=T.EquirectangularReflectionMapping;s.environment=sky;
const b=Reflect.construct(Buildings,[s,terra,[ent],{read(){throw Error('no network')}},atlas.sha256]);
const m=b.generate(rows,b.tiles[0],false,undefined,false,ent.sha256);m.updateMatrixWorld(true);
const g=m.geometry,raw=g.getAttribute('position'),styles=g.getAttribute('facadeStyle'), flags=g.getAttribute('topFlag');
assert.equal(raw.count,41529);assert.equal(g.index,null);assert.equal(styles.count,raw.count);
const unique=[47,48].map(k=>Array.from(styles.array).flatMap((t,i)=>t===k?[i]:[]));
const tri=Array.from({length:raw.count/3},(_,i)=>[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(raw,3*i+j).applyMatrix4(m.matrixWorld).toArray()));
const worldStyle=Array.from(styles.array).filter((_,i)=>i%3===0),faceRole=Array.from(flags.array).filter((_,i)=>i%3===0);
const vraw=JSON.parse(read(prelock)), site=vraw.site, f=spawn(site,floor), x0=f.x,z0=f.z, home={...f};
const c=new T.PerspectiveCamera(53,1080/700,.08,350000), aim=new T.Vector3(), frame=new Map(), path=[];
function cam(k){
 const q=new T.Vector3(f.x,f.y,f.z),front=new T.Vector3(Math.sin(f.heading),0,-Math.cos(f.heading)), eye=q.clone().addScaledVector(front,-16.8),target=q.clone().addScaledVector(front,7.8);
 eye.y=Math.max(eye.y+4.2,floor(eye.x,eye.z).height+.58);target.y+=1.18+Math.sin(f.pitch)*4.5;
 c.position.lerp(eye,k===0?1:1-Math.exp(-FIXED_STEP*7));aim.lerp(target,k===0?1:1-Math.exp(-FIXED_STEP*10)); c.lookAt(aim);c.updateMatrixWorld(true);
}
let centre=[Infinity,-Infinity],swept=Infinity, atMin;
const survey=terra.coastalRefinements ?? [];
for(let k=0;k<=90*15;k++){
 if(k)step(f,neutral,floor,FIXED_STEP);const last=floor(f.x,f.z);
 if(f.status!=='flying')throw Error(f.status);
 cam(k);
 const d=Math.hypot(f.x-x0,f.z-z0), agl=f.y-last.height;
 centre=[Math.min(centre[0],agl),Math.max(centre[1],agl)];
 if(agl===centre[0])atMin=[k,d,f.x,f.y,f.z,last.height];
 let band=-Infinity;
 for(let j=-15;j<=15;j+=5)for(let l=-15;l<=15;l+=5)band=Math.max(band,Math.max(floor(f.x+j,f.z+l).height,terra.meshElevation(f.x+j,f.z+l)));
 swept=Math.min(swept,f.y-band);
 if(k%3===0)path.push([f.x,f.y,f.z,last.height,band,d]);
 for(const [lo,hi] of vraw.windows)if(d>=lo&&d<hi){const a=frame.get(lo)??[];a.push({d,f:{...f},agl,band,eye:c.position.toArray(),P:c.projectionMatrix.toArray(),V:c.matrixWorldInverse.toArray(),cover:cover.distance(terra,f.x,f.z)});frame.set(lo,a);}
}
const selected=[]; const rootData=native==='none'?undefined:JSON.parse(read(native));
for(const k of vraw.windows.map(([lo])=>lo)){
 const a=frame.get(k);const actual=rootData?.cuts[k],v=actual? a.reduce((p,q)=>Math.abs(q.d-actual.d)<Math.abs(p.d-actual.d)?q:p):a[0];
 selected.push({...v,k,actualD:actual?.d??null,dim:[1080,700],span:[a[0].d,a.at(-1).d,a[0].agl,a.at(-1).agl],clips:[a[0],a.at(-1)]});
}
const blank={addColorStop(){}},ctx=new Proxy({},{get:(a,k)=>a[k]??((...xs)=>String(k).startsWith('create')?blank:undefined)});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const aircraft=createAircraft(sky);aircraft.setInterior(false);aircraft.root.updateMatrixWorld(true);
const airTris=[];
aircraft.root.traverseVisible(obj=>{
 if(!obj.isMesh||obj.material.transparent||!obj.material.depthWrite)return;
 const P=obj.geometry.getAttribute('position'),E=obj.geometry.index;
 const tris=E?E.count/3:P.count/3;
 for(let i=0;i<tris;i++){
  airTris.push([0,1,2].map(j=>new T.Vector3().fromBufferAttribute(P,E?E.getX(3*i+j):3*i+j).applyMatrix4(obj.matrixWorld).toArray()));
 }
});
T.TextureLoader.prototype.load=()=>new T.Texture();
const vegetation=new Vegetation(new T.Scene(),terra,cover);
const currentCanopy=selected.map((q)=>{
 const f=q.f;vegetation.lastX=Infinity;vegetation.update(f.x,f.z,f.y);
 const z=vegetation.ordinarySceneryCrownRoster(), all=[];
 for(let i=0;i<z.original;i++){
  const p=[...z.stems.subarray(3*i,3*i+3),...z.shapes.subarray(4*i,4*i+4)];if(Math.hypot(p[0]-q.eye[0],p[2]-q.eye[2])<410)all.push(p);
 }
 return all;
});
const parts=[croft,hall].map((v,i)=>{
 const edge=i===0?2:v.frontEdge, ring=v.outline??v.ring,A=ring[edge],B=ring[(edge+1)%ring.length],dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz),origin=[A[0]+v.originXZ[0],A[1]+v.originXZ[1]];
 return {owner:v.ordinal,origin,outward:[dz/L,-dx/L],frontDistance:selected.map(q=>([q.eye[0]-origin[0],q.eye[2]-origin[1]]).reduce((a,x,j)=>a+x*[dz/L,-dx/L][j],0))};
});
const attrs=Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,H(a.array)]));
console.log(JSON.stringify({scope:'Exact released source, deterministic 90Hz stock CPU, no current native optical, no canopy atlas: geometry capacity only',hash:{atlas:atlas.sha256,wire:ent.sha256,attrs,V:H(m.material.vertexShader),F:H(m.material.fragmentShader)},
 site,home,centre,swept,atMin,path,selected,tri,style:worldStyle,faceRole,unique:unique.map(a=>[a[0],a.at(-1),a.length]),airTris,currentCanopy,parts, survey}));

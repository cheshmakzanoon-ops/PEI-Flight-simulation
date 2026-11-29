import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
const [root]=process.argv.slice(2), uri=pathToFileURL(root+'/src/').href;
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

const fetchLocal=async(input,init)=>{
 const u=new URL(typeof input==='string'?input:input.url,'https://offline.invalid');
 assert.equal(u.hostname,'offline.invalid');
 assert(u.pathname.startsWith('/world/')&&!u.pathname.includes('..'));
 const data=file(u.pathname.slice(1));
 const r=init?.headers?new Headers(init.headers).get('range'):null;
 if(!r)return new Response(new Uint8Array(data),{status:200});
 const match=/^bytes=(\d+)-(\d+)$/.exec(r); assert(match);
 const a=+match[1],b=+match[2];assert(0<=a&&b>=a&&b<data.byteLength);
 return new Response(new Uint8Array(data.subarray(a,b+1)),{status:206,headers:{'Content-Range':'bytes '+a+'-'+b+'/'+data.byteLength}});
};
const oldF=(await get('sim/forest-heights.ts')).loadForestHeights;
const floorHeights=await oldF('/',fetchLocal);
const tStream=new ForestStream('/',fetchLocal), hedges=new HedgeStream('/',fetchLocal);
const [cx,cz]=croft.originXZ;
hedges.move(cx,cz);await hedges.settleCatalogue();await tStream.warm(cx,cz,4000);
for(let i=0;i<80;i++){if(!tStream.state.inflight&&!hedges.state.loading)break;await new Promise(r=>setTimeout(r,18));}
assert(tStream.state.activeReady&&hedges.state.loaded>0);
T.TextureLoader.prototype.load=()=>new T.Texture();
function oldTrees(streamed){
 const v=new Vegetation(new T.Scene(),terra,cover,streamed?floorHeights:undefined,streamed?tStream:undefined,hedges);
 v.update(cx+130,cz+230,100);const a=v.ordinarySceneryCrownRoster(), out=[];
 for(let i=0;i<a.total;i++){const p=[...a.stems.subarray(3*i,3*i+3),...a.shapes.subarray(4*i,4*i+4)];
  if(Math.hypot(p[0]-cx,p[2]-cz)<650)out.push(p.concat(i<a.original?0:1));}
 return out;
}
const forest=[oldTrees(false),oldTrees(true)];
const c=new T.PerspectiveCamera(53,1080/700,.08,350000), aim=new T.Vector3(), up=new T.Vector3(0,1,0), V=new T.Vector3(), E=new T.Vector3(), B=new T.Vector3(), M=new T.Vector3();
const outline=[47,48].map(k=>tri.filter((_,i)=>worldStyle[i]===k).flat().filter((v,i,a)=>i===a.findIndex(t=>t[0]===v[0]&&t[1]===v[1]&&t[2]===v[2])).map(v=>new T.Vector3(...v)));
const back=tri.slice(29136/3,29196/3).map(q=>q.map(v=>new T.Vector3(...v)));
assert(back.length===20);
const [pa,pb]=croft.outline.slice(2);const vx=pb[1]-pa[1],vz=-(pb[0]-pa[0]),edge=[pa[0]+cx,pa[1]+cz];
const frames=[];
let swept=0, poseRejected=0;
const project0=p=>p.clone().project(c);
const inner=(p)=>Math.abs(p.x)<=1-24/1080&&Math.abs(p.y)<=1-24/700&&Math.abs(p.z)<1;
const t0=Date.now();
for(const x of [60,95,130,165,200,250])for(const z of [260,320,380,440])for(const h of [45,49,53])for(const u of [-18,0,18]){
 const site={...geographic(cx+x,cz+z),heading:(360+Math.atan2(u-x,z+6)*180/Math.PI)%360,height:h,id:'montague-heritage-se-prospect'};
 const f=spawn(site,floor), origin=new T.Vector3(f.x,0,f.z), poses=[], all=[];
 let min=Infinity, max=-Infinity, allFlying=true;
 for(let k=0;k<=90*15;k++){
  if(k)step(f,neutral,floor,FIXED_STEP);
  if(f.status!=='flying'){allFlying=false;break;}
  const local=fY(f);
  min=Math.min(min,local); max=Math.max(max,local);
  V.set(Math.sin(f.heading),0,-Math.cos(f.heading)); E.set(f.x,f.y,f.z).addScaledVector(V,-16.8);
  E.y=Math.max(E.y+4.2,floor(E.x,E.z).height+.58);
  B.set(f.x,f.y+1.18+Math.sin(f.pitch)*4.5,f.z).addScaledVector(V,7.8);
  c.position.lerp(E,k?1-Math.exp(-FIXED_STEP*7):1);aim.lerp(B,k?1-Math.exp(-FIXED_STEP*10):1);
  if(k%9)continue;
  if(local<40||local>55)continue;
  if(vx*(c.position.x-edge[0])+vz*(c.position.z-edge[1])<=0)continue;
  c.lookAt(aim);c.updateMatrixWorld();
  if(!outline.every(roof=>roof.every(p=>inner(project0(p)))))continue;
  let a=0;
  for(const q of back){const t=q.map(project0);a+=Math.abs(t[0].x*(t[1].y-t[2].y)+t[1].x*(t[2].y-t[0].y)+t[2].x*(t[0].y-t[1].y))*540*350/2;}
  if(a<90)continue;
  poses.push({k,d:Math.hypot(f.x-origin.x,f.z-origin.z),agl:local,eye:c.position.toArray(),P:c.projectionMatrix.toArray(),V:c.matrixWorldInverse.toArray(),a,flight:{x:f.x,y:f.y,z:f.z,pitch:f.pitch,heading:f.heading}});
 }
 if(!allFlying||min<42){swept++;continue;}
 if(poses.length<7||poses.at(-1).d-poses[0].d<32||poses[0].k>675){poseRejected++;continue;}
 frames.push({site,grid:[x,z,h,u],min,max,poses});
}
function fY(f){return f.y-floor(f.x,f.z).height;}
process.stderr.write(JSON.stringify({q:tri.length,forest:forest.map(x=>x.length),frames:frames.length,cuts:frames.reduce((a,q)=>a+q.poses.length,0),swept,poseRejected,coverReady:tStream.state,hedge:hedges.state,sec:(Date.now()-t0)/1e3})+'\n');
console.log(JSON.stringify({scope:'Source-only exact stock solver/projection and local-file-authenticated optional old terrain/forest. Projective frames without outputs',forestInfo:tStream.state,hedge:hedges.state,q:tri,style:worldStyle,
 forest,frames,swept,poseRejected,prelock:'24d3280642ef0fef788e073f2a73058e4ca484578fc2c5710cee42e3aca6bb89'}));

/** Exact original owner re-emission + stock aircraft, signed old N112 array; no render. */
import { readFileSync as read } from 'node:fs';
import { resolve,join } from 'node:path';
import { gunzipSync as unzip } from 'node:zlib';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import * as T from 'three';
const [rep,w,j]=process.argv.slice(2),base=pathToFileURL(resolve(rep,'src')+'/').href, H=b=>createHash('sha256').update(b).digest('hex');
assert.equal(T.REVISION,'187');
const R=JSON.parse(read('ROUTE.json'));
const J=p=>JSON.parse(read(p)), raw=(p)=>Buffer.from(p.buffer,p.byteOffset,p.byteLength);
const body=JSON.parse(read(join(j,'contact-stock-owner-source/results.json'))).find(x=>x.name==='cornwall-close').diag.oldPhysical;
const shade=JSON.parse(read(join(j,'contact-stock-tree-final/results.json'))).find(x=>x.name==='cornwall-close').diag.oldStockTreeShade;
const F=join(rep,'public','world'),World=p=>read(join(F,p)), js=p=>JSON.parse(World(p));
const bag=js('buildings/index.json'),pk=World('buildings/'+bag.file),dem=js('terrain.json');
assert.equal(H(pk),bag.sha256);
const terra=unzip(World(dem.file));assert.equal(H(terra),dem.sha256);
const shape=J(join(w,'clip-source-report.json.faces.json'));
const originalAnchors=shape.filter(x=>x.tile==='q031111');
assert.deepEqual(originalAnchors.map(x=>x.i),[404,537,554]);
const Tmask={set(){},getContext(){},addColorStop(){}};
global.document={createElement(){return {getContext(){return new Proxy({}, {get:(x,n)=>x[n]??(()=>Tmask),set:(x,n,v)=>{x[n]=v;return true;}})}}}};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b)};
registerHooks({load(u,c,n){const a=n(u,c);if(!u.startsWith(base)||!a.source)return a;
 let s=Buffer.from(a.source).toString().replaceAll('import.meta.env', "({BASE_URL:'/'})");
 if(u===base+'render/buildings.ts'){
  const k='  for(let i=0;i<features.length;i++){\n   if(qaStarts)';
  s=one(s,k,'  const detail=[];\n'+k.replace('   if(qaStarts)','   detail.push(P.length/3);\n   if(qaStarts)'));
  s=one(s,'  return mesh;','  detail.push(P.length/3);mesh.userData.offlineStarts=detail;\n  return mesh;');
 }
 return {...a,source:s};
}});
const L=async s=>import(base+s+'.ts');
const [{Buildings},{Terrain},{project},{createAircraft}]=await Promise.all(['render/buildings','sim/terrain','sim/geo','render/aircraft'].map(L));
const q=new Terrain(dem,new Int16Array(Uint8Array.from(terra).buffer)),scene=new T.Scene();
const B=new Buildings(scene,q,bag.tiles,{read(){throw Error('offline only');}},bag.sha256);
B.enableTignishRoof();B.enableCapitalSourceRoof();
const corners=R.runs.flatMap(r=>r.checkpoints.map(f=>f.eye)).concat(R.roles.flatMap(r=>r.old.flat()));
const box=[Math.min(...corners.map(p=>p[0]))-25,Math.min(...corners.map(p=>p[2]))-25,Math.max(...corners.map(p=>p[0]))+25,Math.max(...corners.map(p=>p[2]))+25];
const near=B.tiles.filter(x=>!(x.x1>box[2]||x.x2<box[0]||x.z1>box[3]||x.z2<box[1]));
assert(near.some(x=>x.id==='q031111'));
const tr=new T.Vector3();
function gather(g,M,xz){
 const p=g.getAttribute('position'),E=g.index;let collect=[];
 const full=g.drawRange.count===Infinity?(E?.count??p.count):g.drawRange.count;
 for(let j=g.drawRange.start;j<g.drawRange.start+full;j+=3){
  const a=[0,1,2].map(k=>tr.fromBufferAttribute(p,E?E.getX(j+k):j+k).applyMatrix4(M).toArray());
  if(xz&&(Math.min(...a.map(p=>p[0]))>box[2]||Math.max(...a.map(p=>p[0]))<box[0]||Math.min(...a.map(p=>p[2]))>box[3]||Math.max(...a.map(p=>p[2]))<box[1]))continue;
  collect.push(...a.flat());
 }
 return collect;
}
const out=[];
for(const t of near){
 const bytes=pk.subarray(t.offset,t.offset+t.bytes);
 const digest=H(bytes);assert.equal(digest,bag.tiles.find(i=>i.id===t.id).sha256);
 const f=JSON.parse(unzip(bytes)).features;
 const m=B.generate(f,t,false,undefined,false,digest);
 m.updateMatrixWorld(true);const a=m.geometry.getAttribute('position').array;
 if(t.id==='q031111'){
  const ranges=m.userData.offlineStarts;
  assert(ranges&&ranges.length===f.length+1);
  for(const g of originalAnchors){
   const r=a.slice(ranges[g.i]*3,ranges[g.i+1]*3);
   assert.equal(raw(r).compare(raw(Float32Array.from(g.old.P))),0,g.i+'/'+ranges[g.i]+' native-like P match');
   assert.deepEqual(m.matrixWorld.toArray(),g.old.M);
  }
  assert.equal(H(raw(a)),body.bodies[0][1].attrs.position.sha);
 }
 out.push({tile:t.id,p:H(raw(a)),matrix:m.matrixWorld.toArray(),typedWorldXYZ:gather(m.geometry,m.matrixWorld,true)});
}
assert.equal(body.lod,112);
const ground=new T.PlaneGeometry(1,1,112,112);assert.equal(H(raw(ground.index.array)),body.receiver.attrs.index.sha);
const N=Float32Array.from(body.receiver.nativeP);assert.equal(H(raw(N)),body.receiver.attrs.position.sha);
ground.setAttribute('position',new T.BufferAttribute(N,3));
const floor=gather(ground,new T.Matrix4().fromArray(body.receiver.matrix),true);
assert(floor.length>180);
const fbox=ground.getAttribute('position');
const A=new T.Box3().setFromBufferAttribute(fbox).applyMatrix4(new T.Matrix4().fromArray(body.receiver.matrix));
assert(box[0]>=A.min.x&&box[1]>=A.min.z&&box[2]<=A.max.x&&box[3]<=A.max.z);
const aero=createAircraft(new T.Texture());
aero.setInterior(false);
const ac=[];
for(const x of R.runs){
 for(const st of x.checkpoints){
  aero.root.position.set(...st.xyzh.slice(0,3));
  aero.root.rotation.set(st.state.pitch,-st.state.heading,-st.state.bank,'YXZ');
  aero.setControls({pitch:0,roll:0},1/x.hz);
  aero.setProp(20+155*st.state.throttle);
  aero.root.updateMatrixWorld(true);
  const xyz=[];
  aero.root.traverseVisible(m=>{if(m.isMesh)xyz.push(...gather(m.geometry,m.matrixWorld,false));});
  assert(xyz.length>5000);
  ac.push({hz:x.hz,cut:st.window[0],worldXYZ:xyz});
 }
}
const b=read(join(j,'contact-stock-tree-final',shade.allActiveFile.split('/').at(-1)));
assert.equal(H(b),shade.allActiveSHA);
console.log(JSON.stringify({scope:'Depth-only planning source. All exact older tree stems plus coarse conservative silhouette; receiver/source not guaranteed native future ownership.',
 cropXZ:box,archivedActualFloor:{P:body.receiver.attrs.position.sha,E:body.receiver.attrs.index.sha,seams:body.edge,mesh:floor},
 archivedTreeShade:{sha:shade.allActiveSHA,rows:shade.total,columns:shade.wholeSlotColumns,binary:b.toString('base64')},
 currentOrdinaryAEB:out,aircraft:ac}));

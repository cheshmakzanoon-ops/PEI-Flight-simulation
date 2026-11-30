import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeMairMuseumRoofCore,MUSEUM_CORE_SIGNATURE,MUSEUM_CORE_ROLES,MUSEUM_ROOF_CORE} from './museum-roof-core.ts';
const h=b=>createHash('sha256').update(b).digest('hex');
const read=f=>readFileSync(new URL(f,import.meta.url));
const P=JSON.parse(read('./PROFILE.json'));
const asset=JSON.parse(read('./ASSET.json'));
const support=JSON.parse(read('./evidence/CORE-SUPPORT.json'));
const frozen=JSON.parse(read('./evidence/MAIR-HISTORICAL-ROOF-FIRST.json'));
const near=(a,b,s)=>assert(Math.abs(a-b)<=s,a+' vs '+b);
const attr=(g,k,i)=>new T.Vector3().fromBufferAttribute(g.getAttribute(k),i);
function checked(f){
 const m=makeMairMuseumRoofCore();assert(m);
 try {return f(m);}finally{m.dispose();}
}
test('literal Q715/2020 provenance, frozen pair HOLD, relative gauge and original exact pitch',()=>{
 assert.equal(h(read('./evidence/CORE-SUPPORT.json')),MUSEUM_CORE_SIGNATURE.support);
 assert.equal(h(read('./evidence/MAIR-HISTORICAL-ROOF-FIRST.json')),MUSEUM_CORE_SIGNATURE.pitch);
 assert.equal(h(read('./evidence/EXTENT-NEGATIVE.json')),MUSEUM_CORE_SIGNATURE.pairedHold);
 for(const [file,wanted] of Object.entries(P.sourcePins)){
  if(file==='COPC-2020'||file==='2026-plan-cage')continue;
  assert.equal(h(read('./evidence/'+file)),wanted);
 }
 assert.equal(frozen.rawSource,P.sourcePins['COPC-2020']);assert.equal(frozen.modernPlanSource,P.sourcePins['2026-plan-cage']);
 assert.equal(support.qualified,false);assert.equal(support.usesRawHeights,false);
 assert.equal(P.studyUnits,'metre');assert.equal(P.planLabel,109783);
 assert.equal(P.georeference,false);assert.equal(P.mountAuthority,false);assert.equal(P.independentNeighborAbsent,true);
 assert.deepEqual(P.selectedCellSpan,[-12,4,-8,9]);
 assert.equal(P.signedCoreRidgeCenterY,frozen.results[109783].pitch.modeledRidgeElevationAtCenter-frozen.results[109784].pitch.modeledRidgeElevationAtCenter);
 assert.deepEqual(P.fallSlopesMagnitude,frozen.results[109783].pitch.twoDownslopes);
 assert.equal(P.signedAlongRise,frozen.results[109783].pitch.alongSlope);
});
test('factory only allows the one detached record; no attempted localization, neighbor, or substituted source',()=>{
 for(const name of ['109784','neighbor-109784','pair','109783','stock:q11220/90',false])
  assert.equal(makeMairMuseumRoofCore(name),undefined);
 assert.equal(makeMairMuseumRoofCore(MUSEUM_ROOF_CORE,{...MUSEUM_CORE_SIGNATURE,position:[1,2,3]}),undefined);
 assert.equal(makeMairMuseumRoofCore(MUSEUM_ROOF_CORE,{...MUSEUM_CORE_SIGNATURE,pairedHold:''}),undefined);
 assert.equal(makeMairMuseumRoofCore(MUSEUM_ROOF_CORE,{...MUSEUM_CORE_SIGNATURE,use:'place-at-world-site'}),undefined);
 checked(({group,parts})=>{
  assert.equal(group.parent,null);assert.equal(group.userData.worldAnchor,false);
  assert.equal(group.userData.independentNearbyAsset,null);assert.equal(group.userData.mountAuthority,false);
  assert.deepEqual(group.matrixWorld.elements,new T.Matrix4().elements);
  assert.equal(group.children.length,2);assert.equal(parts[0].material,parts[1].material);
  for(const m of parts){
   assert.deepEqual(m.matrixWorld.elements,new T.Matrix4().elements);
   assert.equal(m.parent,group);assert.equal(m.userData.sourcePlanLabel,109783);
   assert.equal(m.castShadow,false);assert.equal(m.receiveShadow,false);
   assert.equal(m.material.transparent,false);assert.equal(m.material.side,T.FrontSide);
   assert.equal(m.material.map,null);assert.equal(m.material.roughness,.94);
  }
 });
});
test('actual typed rise, positive finite winding and exact recorded clipping on both slopes',()=>checked(({group,parts})=>{
 const bbox=new T.Box3().setFromObject(group);
 assert.deepEqual([bbox.min.x,bbox.max.x,bbox.min.z,bbox.max.z],[-6,2,-4,4.5]);
 let total=0;
 for(const [k,{geometry:g,userData:d}] of parts.entries()){
  const side=k===0?P.fallSlopesMagnitude[0]:-P.fallSlopesMagnitude[1];
  assert.equal(d.role,MUSEUM_CORE_ROLES[k]);assert.equal(d.fixture.crossRisePerM,side);assert.equal(d.fixture.hasSideOrUndersideSurface,false);
  assert.equal(g.getAttribute('position').count,6);assert.equal(g.index.count,12);
  assert(g.index.array instanceof Uint16Array);
  for(const [key,a] of Object.entries({...g.attributes,index:g.index}))assert.equal(h(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)),asset.typed[d.role][key]);
  let area=0,real=0;
  for(let i=0;i<6;i++){
   const q=attr(g,'position',i);
   assert(Number.isFinite(q.length()));assert(k===0?q.z<=0:q.z>=0);
   near(q.y,P.signedCoreRidgeCenterY+P.signedAlongRise*q.x+side*q.z,1.2e-7);
   const n=attr(g,'normal',i);assert(n.y>.65);near(n.length(),1,5e-8);
  }
  for(let t=0;t<g.index.count;t+=3){
   const ids=[0,1,2].map(x=>g.index.getX(t+x));
   const [x,y,z]=ids.map(i=>attr(g,'position',i));
   const n=y.sub(x).cross(z.sub(x));assert(n.y>0);area+=.5*n.y;real+=.5*n.length();
   assert(n.normalize().dot(attr(g,'normal',ids[0]))>1-5e-8);
  }
  assert.equal(area,k===0?32:36);near(real,d.fixture.slopeAreaM2,1.1e-6);total+=area;
 }
 assert.equal(total,68);
}));
test('ridge duplicates are exact shared Float32 words, continuous with intentionally opposite-side normals',()=>checked(({parts})=>{
 const p0=parts[0].geometry,p1=parts[1].geometry, U=o=>Array.from(o.getAttribute('position').array),
 a=U(p0),b=U(p1);
 assert.deepEqual(a.slice(9),b.slice(0,9));
 assert.deepEqual(a.slice(12,15),[0,Math.fround(P.signedCoreRidgeCenterY),0]);
 assert(attr(p0,'normal',4).z<0&&attr(p1,'normal',1).z>0);
 const edges=[p0,p1].map(g=>{
  const w=g.index.array,count=new Map();
  const key=(i,j)=>[i,j].sort().join(',');
  for(let t=0;t<w.length;t+=3)for(let a=0;a<3;a++){
   const k=key(w[t+a],w[t+(a+1)%3]);count.set(k,(count.get(k)??0)+1);
  }
  return [...count.values()];
 });
 for(const e of edges){assert.equal(e.filter(v=>v===1).length,6);assert.equal(e.filter(v=>v===2).length,3);}
}));
test('actual local mesh owns and disposes its two geometries and one material once',()=>{
 const a=makeMairMuseumRoofCore(),b=makeMairMuseumRoofCore();assert(a&&b);
 const E=[];a.parts[0].material.addEventListener('dispose',()=>E.push('mat'));
 for(const m of a.parts)m.geometry.addEventListener('dispose',()=>E.push(m.userData.role));
 assert.notEqual(a.parts[0].material,b.parts[0].material);
 const s=new T.Scene();s.add(a.group);a.dispose();a.dispose();
 assert.equal(s.children.length,0);assert.equal(a.group.children.length,0);
 assert.deepEqual(E,[...MUSEUM_CORE_ROLES,'mat']);assert.equal(b.group.children.length,2);b.dispose();
});
test('actual self-contained binary reparses in the stock Three glTF loader without a renderer',async()=>{
 const b=read('./museum-roof-core.glb');assert.equal(h(b),asset.sha256);assert.equal(b.length,asset.bytes);
 assert.equal(b.toString('utf8',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
 const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 assert.equal(j.nodes.length,3);assert.equal(j.meshes.length,2);assert.equal(j.materials.length,1);
 assert(j.nodes.every(x=>!x.translation&&!x.rotation&&!x.matrix&&!x.scale));
 assert(!j.images&&!j.textures&&!j.buffers[0].uri);
 const gltf=await new Promise((yes,no)=>new GLTFLoader().parse(Uint8Array.from(b).buffer,'',yes,no));
 const [root]=gltf.scene.children;
 assert.equal(root.userData.worldAnchor,false);assert.equal(root.userData.independentNeighborAbsent,true);
 assert.deepEqual(root.children.map(m=>m.userData.role),MUSEUM_CORE_ROLES);
 for(const m of root.children){assert.equal(m.geometry.index.count,12);assert.equal(m.geometry.getAttribute('position').count,6);}
});

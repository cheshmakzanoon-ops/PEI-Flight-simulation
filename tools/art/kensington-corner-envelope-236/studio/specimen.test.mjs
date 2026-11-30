import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {Vector3,PerspectiveCamera,Raycaster,REVISION,SRGBColorSpace,NoColorSpace,LinearMipmapLinearFilter} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SHELL as S} from './exact-shell.generated.ts';
import {shellControl,TOP,EDGES,ROAD_EDGE,cap,rel,toe} from './shell.ts';
import {finishedCorner,OPENINGS,RECESS,MAX_PAD,support} from './specimen.ts';
import {PLINTH,mineralWall,mineralCap,surfaces} from './material.ts';
import {lenses,lensSpec} from './lenses.ts';
import {raw} from './pack-glb.mjs';
import {readRGB} from './png.mjs';
const H=b=>createHash('sha256').update(b).digest('hex'),near=(a,b,d=3e-6)=>assert(Math.abs(a-b)<=d,a+' vs '+b);
const eq=(a,b)=>assert(raw(a).equals(raw(b))),between=(x,a,b,t=2.8e-6)=>x>=a-t&&x<=b+t;
const by=(m,k)=>m.geometry.groups.find(g=>g.materialIndex===k);
const P=(m,i)=>new Vector3().fromBufferAttribute(m.geometry.attributes.position,i);
const points=(m,g={start:0,count:m.geometry.attributes.position.count})=>Array.from({length:g.count},(_,i)=>P(m,g.start+i));
const lanes=(m,k,n)=>{const g=by(m,k),a=m.geometry.attributes[n];return a.array.subarray(a.itemSize*g.start,a.itemSize*(g.start+g.count));};
const key=p=>JSON.stringify(p.toArray());
function checkNormal(m){
 const n=m.geometry.attributes.normal,q=new Vector3(),l=m.geometry.attributes.position.count;
 for(let i=0;i<l;i+=3){
  const [a,b,c]=[P(m,i),P(m,i+1),P(m,i+2)],p=b.sub(a).cross(c.sub(a));
  assert(p.lengthSq()>1e-16);p.normalize();
  assert(p.dot(q.fromBufferAttribute(n,i))>.99991);
 }
}
function totalIntervals(a,target){
 assert(a.length);let end=0;
 for(const [l,r]of a.sort((a,b)=>a[0]-b[0])){assert(l<=end+3e-6);end=Math.max(end,r);}
 near(end,target);
}
test('one exact source owner, real Broadway clearance and no special building or roof role reuse',()=>{
 const k=JSON.parse(read('dry/OWNER-LOCK.json')),r=JSON.parse(read('dry/RIGID.json'));
 assert.equal(k.tile,'q032122');assert.equal(k.ordinal,236);assert.deepEqual(k.stockRange,[15333,15417]);
 assert(k.nearestOldRoadTriangleM>10.644&&k.nearestOtherOldAEBRows[0].distanceM>5.8&&k.nearestOtherOldAEBRows[0].ordinal===192);
 assert(k.roadSides[ROAD_EDGE].NRNOutwardCos>.999&&k.roadSides[ROAD_EDGE].NRNMidpointDistanceM<14.40);
 assert(k.onlyAEBProjectedTrials[0].AEBOnlyFiveWitnessByClosedSide['5']>2700);
 assert(k.onlyAEBProjectedTrials[1].AEBOnlyFiveWitnessByClosedSide['5']>4300);
 assert(k.onlyAEBProjectedTrials[2].allExactTargetTrisOffOneHomogeneousSide&&!k.pureNativeRolesEstablished);
 assert.equal(k.stockWholeNativeP,S.signedNativePosition);assert.equal(r.exactRigidRawVertices,84);assert.equal(r.maxUnquantizedCoordinateErrorM,0);
 assert.equal(r.selectedSHA256,S.selectedPosition);assert(!r.originEmitted);
});
test('control retains exact physical loop, original 28 triangle order and closed outward base',()=>{
 const d=shellControl(),m=d.group.children[0],p=points(m);
 assert.equal(REVISION,'187');assert.equal(m.geometry.attributes.position.count/3,36);
 const keys=new Map();
 for(let i=0;i<p.length;i+=3){
  for(let j=0;j<3;j++){
   const a=key(p[i+j]),b=key(p[i+(j+1)%3]),k=[a,b].sort().join('~');
   const n=keys.get(k)??[0,0];n[+(a>b)]++;keys.set(k,n);
  }
 }
 assert.equal(keys.size,54);assert([...keys.values()].every(k=>k[0]===1&&k[1]===1));checkNormal(m);
 const v=(q,i)=>q[i].toArray();
 for(let i=0;i<10;i++){
  const j=(i+1)%10;
  assert.deepEqual([toe(i),cap(i),cap(j),toe(i),cap(j),toe(j)].map(a=>a.map(Math.fround)),
   [0,1,2,3,4,5].map(k=>v(p,i*6+k)));
 }
 const roof=points(m,by(m,1));let area=0;
 for(let i=0;i<roof.length;i+=3){assert(roof.slice(i,i+3).every(p=>p.y===TOP));area+=roof[i+1].clone().sub(roof[i]).cross(roof[i+2].clone().sub(roof[i])).y/2;}
 near(area,S.areaM2,1e-5);assert.equal(roof.length/3,8);
 assert.deepEqual(roof.map(p=>p.toArray()),S.sourceRoofTri.flat().map(x=>cap(x).map(Math.fround)));
 assert.equal(m.parent,d.group);d.dispose();
});
test('finish keeps all physical top and toe contact, with atlas UV only on existing support',()=>{
 const d=finishedCorner(false),m=d.mesh,ref=shellControl(),w=points(m,by(m,0));
 for(const id of [1,2])for(const a of ['position','normal'])eq(lanes(m,id,a),lanes(ref.group.children[0],id,a));
 const amounts=new Set();
 for(const e of EDGES){
  const top=[],down=[];
  for(let i=0;i<w.length;i+=3){
   const a=w.slice(i,i+3).map(t=>rel(e,t.toArray()));
   if(!a.every(p=>Math.abs(p[2])<2.3e-6&&between(p[0],0,e.length)))continue;
   for(let k=0;k<3;k++){
    const x=a[k],y=a[(k+1)%3],ab=[x[0],y[0]].sort((a,b)=>a-b);
    if(ab[1]-ab[0]<1e-8)continue;
    if(x[1]===TOP&&y[1]===TOP)top.push(ab);
    if(Math.abs(x[1]-e.toe(x[0]))<2e-6&&Math.abs(y[1]-e.toe(y[0]))<2e-6)down.push(ab);
   }
  }
  totalIntervals(top,e.length);totalIntervals(down,e.length);amounts.add(e.toeB);
 }
 assert.equal(amounts.size,10);
 assert(points(m).every(x=>x.y>=0&&x.y<=TOP));checkNormal(m);d.dispose();ref.dispose();
});
test('every author geometry and new opaque reveal stays within a complete owning wall prism',()=>{
 const d=finishedCorner(false),m=d.mesh;assert.equal(d.pads.length,138);
 for(const p of d.pads){
  const e=EDGES[p.side],z=p.z[0]<0?p.z[0]:p.z[1];
  assert(support(e,...p.x,z));assert(!support(e,0,e.length,z));assert(!support(e,...p.x,MAX_PAD+1e-5));
  assert(p.y[0]>Math.max(e.toe(p.x[0]),e.toe(p.x[1]))+.039&&p.y[1]<TOP-.017);
  assert(p.z[0]>=-RECESS&&p.z[1]<=MAX_PAD);
 }
 for(const g of m.geometry.groups)if(g.materialIndex>=3)for(let i=g.start;i<g.start+g.count;i+=3){
  const p=[P(m,i),P(m,i+1),P(m,i+2)];
  assert(d.pads.some(k=>p.map(z=>rel(EDGES[k.side],z.toArray())).every(([x,y,z])=>
   between(x,...k.x)&&between(y,...k.y)&&between(z,...k.z))),'authored element escaped all exact closed pads');
 }
 const a=OPENINGS.filter(o=>o.style==='entry');assert.equal(a.length,1);assert.equal(a[0].side,ROAD_EDGE);
 assert.equal(OPENINGS.length,35);assert.equal(new Set(OPENINGS.filter(x=>x.side===5).map(x=>x.w)).size,8);
 const roof=points(m,by(m,1));assert(roof.every(p=>p.y===TOP));
 d.dispose();
});
test('literal geometry creates depth; flat control, display panes and custom entry survive local rays',()=>{
 const d=finishedCorner(false),m=d.mesh;d.group.updateMatrixWorld(true);
 const shot=(e,x,y)=>new Raycaster(new Vector3(...e.point(x,y,.10)),new Vector3(-e.out[0],0,-e.out[1]),0,.4).intersectObject(m)[0];
 const shades=new Set();
 for(const o of OPENINGS){
  const e=EDGES[o.side],x=o.x-o.w*.239,y=o.style==='entry'?o.t-.49:o.b+(o.t-o.b)*.854;
  const h=shot(e,x,y);assert(h);
  if(o.style==='entry'){assert.equal(h.face.materialIndex,8);assert(h.distance>.25&&h.distance<.33);}
  else{
   assert([9,10,11].includes(h.face.materialIndex));near(h.distance,.10+RECESS);shades.add(h.face.materialIndex);
   const lower=shot(e,x,o.b+(o.t-o.b)*.361);
   assert(lower&&[9,10,11].includes(lower.face.materialIndex));near(lower.distance,.10+RECESS);
   assert.notEqual(lower.face.materialIndex,h.face.materialIndex);shades.add(lower.face.materialIndex);
  }
  const at=shot(e,o.x-o.w*.5-.143,y);assert(at);assert.equal(at.face.materialIndex,0);near(at.distance,.10);
 }
 assert(shades.size>=2);
 for(const k of ['front','street','roof']){
  const a=lenses[k],c=new PerspectiveCamera(lensSpec.fov,1200/760,.15,170);
  c.position.set(...a.eye);c.lookAt(new Vector3(...a.look));c.updateMatrixWorld(true);
  for(const p of points(m)){
   p.project(c);assert(Math.max(Math.abs(p.x),Math.abs(p.y))<.949&&Math.abs(p.z)<1,'whole view clipped '+k+' '+p.toArray());
  }
 }
 d.dispose();
});
test('meter-authored matte render, foot and cap keep bounded palette and texture guard',()=>{
 const X=Array.from({length:1000},(_,i)=>mineralWall(EDGES[i%10],(i*71%881)*.001*EDGES[i%10].length,1.7+(i*43%852)*.01));
 const Y=Array.from({length:1000},(_,i)=>mineralCap((i*67%1253)*.019,(i*83%861)*.014));
 for(const a of [X,Y])assert(a.every(c=>c.every(Number.isFinite)&&c[3]>=-.002&&c[3]<=.006&&c[4]>=.79&&c[4]<=1&&c[5]>=.90&&c[5]<=1));
 assert(X.every(c=>c[0]>c[1]&&c[1]>c[2]&&c[0]>135&&c[0]<200));
 assert(Y.every(c=>c[1]>c[2]&&c[2]>45&&c[1]<109));
 for(const a of [X,Y])assert(new Set(a.map(c=>Math.floor(c[1]))).size>=20);
 assert(mineralWall(EDGES[5],6,PLINTH-.16)[0]<129);assert.equal(surfaces(false,new Map()).layout.guard,12);
});
test('portable Three r187 Loader opens same issued opaque roles and six real embedded original maps',async()=>{
 const oldself=globalThis.self,old=globalThis.createImageBitmap;globalThis.self=globalThis;
 const decoded=[];
 globalThis.createImageBitmap=async blob=>{
  const a=new Uint8Array(await blob.arrayBuffer()),q=readRGB(a);decoded.push({png:H(a),rgb:H(q.data),width:q.width,height:q.height});
  return {...q,close(){}};
 };
 try{
  for(const [name,ref]of [['broadway-236-control',shellControl()],['broadway-236-corner',finishedCorner(false)]]){
   decoded.length=0;
   const f=read('dist/models/'+name+'.glb'),receipt=JSON.parse(read('dist/models/'+name+'.json','utf8'));
   assert.equal(H(f),receipt.sha256);assert.equal(f.length,receipt.byteLength);assert(!receipt.worldAnchor&&!receipt.native);
   const j=JSON.parse(f.toString('utf8',20,20+f.readUInt32LE(12)));
   const art=name.endsWith('corner'),images=j.images??[];assert.equal(images.length,art?6:0);
   assert(j.nodes.every(x=>!x.translation&&!x.rotation&&!x.scale&&!x.matrix));
   assert(j.buffers.every(x=>!x.uri)&&j.materials.every(x=>x.alphaMode==='OPAQUE'&&x.doubleSided===false));
   assert(images.every(x=>!x.uri&&x.mimeType==='image/png'));assert(f.length<3_520_000);
   assert.equal(receipt.triangles,art?5236:36);
   const sc=(await new GLTFLoader().parseAsync(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),'')).scene;
   const all=[];sc.traverse(m=>{assert.equal(m.position.lengthSq(),0);if(m.isMesh)all.push(m);});
   assert.equal(all.length,receipt.primitives);
   const m=ref.group.children[0];assert.equal(all.length,m.geometry.groups.length);
   for(const [i,g]of m.geometry.groups.entries()){
    const q=all[i];assert(q.material.isMeshStandardMaterial&&!q.material.transparent);
    for(const name of ['position','normal','uv','color']){
     const a=m.geometry.attributes[name],w=a.itemSize;
     eq(a.array.subarray(g.start*w,(g.start+g.count)*w),q.geometry.attributes[name].array);
    }
    if(q.material.map)assert(q.material.map.colorSpace===SRGBColorSpace&&q.material.normalMap.colorSpace===NoColorSpace&&
      q.material.roughnessMap.colorSpace===NoColorSpace&&q.material.map.minFilter===LinearMipmapLinearFilter&&!q.material.map.flipY);
    q.geometry.dispose();q.material.dispose();
   }
   assert.equal(decoded.length,receipt.materials.length);
   for(const a of receipt.materials)assert(decoded.some(b=>b.png===a.png&&b.rgb===a.raw&&b.width===a.width&&b.height===a.height));
   ref.dispose();
  }
 }finally{
  if(old===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=old;
  if(oldself===undefined)delete globalThis.self;else globalThis.self=oldself;
 }
});
test('revision keeps the genuine door station, head and width; whole local foot emerges from the old virtual floor',()=>{
 const r=JSON.parse(read('THRESHOLD-LOCK.json')),f=JSON.parse(read('dry/CONTINUOUS-FIT.json'));
 const q=finishedCorner(false),e=OPENINGS.find(x=>x.style==='entry');
 assert.deepEqual([e.side,e.x,e.w,e.b,e.t],[8,r.openingStationM,r.openingWidthM,r.newSillM,r.unchangedHeadM]);
 const b=q.pads.find(p=>p.kind.startsWith('integral cast threshold'));
 for(const [a,v]of [[b.x[0],r.padStationM[0]],[b.x[1],r.padStationM[1]],[b.y[1],r.newSillM],
   [b.y[0],r.newSillM-r.baseUnderFaceM],[b.z[1],r.outsetM]])near(a,v,1e-10);
 assert.equal(f.overlap.length,6);
 for(const g of f.overlap){
  assert.deepEqual(g.physicalFloorTriangles,[12196]);
  assert(g.newTopEnvelopeClearanceM[0]>.102&&g.newTopEnvelopeClearanceM[1]<.147);
  assert(g.oldTopRangeMinusGroundM.every(x=>x<-.013)&&g.lowestExternalFaceBurialM>.019);
 }
 q.dispose();
});

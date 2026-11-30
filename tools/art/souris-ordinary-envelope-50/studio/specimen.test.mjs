import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {Vector3,PerspectiveCamera,Raycaster,REVISION,SRGBColorSpace,NoColorSpace,LinearMipmapLinearFilter,FrontSide} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SHELL as S} from './exact-shell.generated.ts';
import {shellControl,TOP,EDGES,ROAD_EDGE,cap,rel,toe} from './shell.ts';
import {finishSouris,OPENINGS,RECESS,MAX_PAD,support} from './specimen.ts';
import {mineralWall,mineralCap,PLINTH,surfaces} from './material.ts';
import {ENTRY} from './entry.ts';
import {lenses,lensSpec,studioGradeM} from './lenses.ts';
import {raw} from './pack-glb.mjs';
import {readRGB} from './png.mjs';
const H=b=>createHash('sha256').update(b).digest('hex');
const json=x=>JSON.parse(read(x,'utf8')),near=(a,b,d=3e-6)=>assert(Math.abs(a-b)<=d,a+' vs '+b);
const eq=(a,b)=>assert(raw(a).equals(raw(b))),within=(x,a,b,d=2.95e-6)=>x>=a-d&&x<=b+d;
const role=(m,k)=>m.geometry.groups.find(g=>g.materialIndex===k);
const P=(m,i)=>new Vector3().fromBufferAttribute(m.geometry.attributes.position,i);
const points=(m,g={start:0,count:m.geometry.attributes.position.count})=>Array.from({length:g.count},(_,i)=>P(m,g.start+i));
const lanes=(m,k,n)=>{const g=role(m,k),a=m.geometry.attributes[n];return a.array.subarray(a.itemSize*g.start,a.itemSize*(g.start+g.count));};
const paths=mode=>'dist/models/souris-50-'+(mode==='finish'?'envelope':'control');
function normals(m){
 const n=m.geometry.attributes.normal,q=new Vector3(),l=m.geometry.attributes.position.count;
 for(let i=0;i<l;i+=3){
  const [a,b,c]=[P(m,i),P(m,i+1),P(m,i+2)],p=b.sub(a).cross(c.sub(a));
  assert(p.lengthSq()>1e-16);p.normalize();assert(p.dot(q.fromBufferAttribute(n,i))>.999907);
 }
}
function bands(list,target){
 assert(list.length);let end=0;
 for(const [l,r]of list.sort((a,b)=>a[0]-b[0])){assert(l<=end+3e-6);end=Math.max(end,r);}
 near(end,target);
}
test('authenticated ordinary source seat; past camera support not native wall qualification',()=>{
 const k=json('dry/OWNER-GRADE-LOCK.json'),b=json('dry/BODY-RIGID.json'),s=json('DESIGN-SCOPE.json');
 assert.equal(s.tile,'q130331');assert.equal(k.row,50);assert.deepEqual(s.oldSpan,[3501,3549]);
 assert.equal(H(read('old/q.position')),k.nativeAebP);assert.equal(H(read('old/q.index')),k.nativeAebE);
 assert.equal(H(read('old/q.topFlag')),k.nativeAebRoof);assert.equal(k.nativeAebP,S.signedNativePosition);
 const E=new Uint16Array(Uint8Array.from(read('old/q.index')).buffer);
 assert.equal(E.length,34203);assert(E.every((x,i)=>x===(i<6957?i:i+48)));
 assert(k.distanceOldSourceRoadTriM>6.97&&k.closestOtherSourceRowMAndOrdinal[0]>14.28&&k.closestOtherSourceRowMAndOrdinal[1]===273);
 assert.equal(ROAD_EDGE,3);assert(k.frontAndReturnGeometry[3].outwardAlignmentToNRN>.90);
 assert(k.fourArchivedEyeForecasts.slice(0,2).every(x=>x.wallsFive['4']>2200&&x.wallsFive['3']>220&&x.notNativeRole));
 assert.equal(b.relativeNativeSignedP,48);assert.equal(b.maxRigidityErrorM,0);assert.equal(b.recenterFloat32ErrorM,7.548422900072183e-7);
 assert.equal(H(read("old/q.position").subarray(3501*12,3549*12)),S.selectedPosition);
 assert(!b.worldPlacement&&s.neverMount&&k.noFreshBrowser);
});
test('neutral signed 16 structural triangles and separately labeled unmeasured underside',()=>{
 const m=shellControl(),x=m.group.children[0],p=points(x),keys=new Map();
 assert.equal(REVISION,'187');assert.equal(p.length/3,20);normals(x);
 for(let i=0;i<p.length;i+=3)for(let j=0;j<3;j++){
  const a=JSON.stringify(p[i+j].toArray()),b=JSON.stringify(p[i+(j+1)%3].toArray()),k=[a,b].sort().join('~');
  const n=keys.get(k)??[0,0];n[+(a>b)]++;keys.set(k,n);
 }
 assert.equal(keys.size,30);assert([...keys.values()].every(k=>k[0]===1&&k[1]===1));
 for(let i=0;i<EDGES.length;i++){
  const j=(i+1)%EDGES.length;
  assert.deepEqual([toe(i),cap(i),cap(j),toe(i),cap(j),toe(j)].map(a=>a.map(Math.fround)),p.slice(6*i,6*i+6).map(p=>p.toArray()));
 }
 const roof=points(x,role(x,1));assert.equal(roof.length,12);assert(roof.every(p=>p.y===TOP));
 assert.deepEqual(roof.map(p=>p.toArray()),S.roofTri.flat().map(i=>cap(i).map(Math.fround)));
 let area=0;for(let i=0;i<roof.length;i+=3)area+=roof[i+1].clone().sub(roof[i]).cross(roof[i+2].clone().sub(roof[i])).y/2;
 near(area,S.areaM2,3.5e-5);
 assert.equal(m.group.position.lengthSq(),0);m.dispose();
});
test('finished shell holds all six source wall toe and top intervals and exact Float32 cap/underlay',()=>{
 const d=finishSouris(false),m=d.mesh,c=shellControl(),w=points(m,role(m,0));
 for(const id of [1,2])for(const a of ['position','normal'])eq(lanes(m,id,a),lanes(c.group.children[0],id,a));
 const seq=[];
 for(const e of EDGES){
  const top=[],bottom=[];
  for(let i=0;i<w.length;i+=3){
   const v=w.slice(i,i+3).map(p=>rel(e,p.toArray()));
   if(!v.every(p=>Math.abs(p[2])<2.85e-6&&within(p[0],0,e.length)))continue;
   for(let k=0;k<3;k++){
    const a=v[k],b=v[(k+1)%3],l=[a[0],b[0]].sort((a,b)=>a-b);
    if(l[1]-l[0]<1e-8)continue;
    if(a[1]===TOP&&b[1]===TOP)top.push(l);
    if(Math.abs(a[1]-e.toe(a[0]))<2.8e-6&&Math.abs(b[1]-e.toe(b[0]))<2.8e-6)bottom.push(l);
   }
  }
  bands(top,e.length);bands(bottom,e.length);seq.push(e.toeB);
 }
 assert.equal(new Set(seq).size,6);assert(points(m).every(x=>x.y>=0&&x.y<=TOP));normals(m);
 assert(!d.group.userData.worldAnchor&&!d.group.userData.realMaterialVerified);
 d.dispose();c.dispose();
});
test('every literal trim and joinery triangle is completely bounded by a finite owning wall prism',()=>{
 const d=finishSouris(false),m=d.mesh;
 assert.equal(d.pads.length,45);
 for(const p of d.pads){
  const e=EDGES[p.side],z=p.z[0]<0?p.z[0]:p.z[1];
  assert(support(e,...p.x,z));assert(!support(e,0,e.length,z));assert(!support(e,...p.x,MAX_PAD+1e-5));
  assert(p.y[0]>Math.max(e.toe(p.x[0]),e.toe(p.x[1]))+.039&&p.y[1]<TOP-.017);
  assert(p.z[0]>=-RECESS&&p.z[1]<=MAX_PAD);
 }
 for(const g of m.geometry.groups)if(g.materialIndex>=3)for(let i=g.start;i<g.start+g.count;i+=3){
  const q=[P(m,i),P(m,i+1),P(m,i+2)];
  assert(d.pads.some(k=>q.map(z=>rel(EDGES[k.side],z.toArray())).every(([x,y,z])=>
     within(x,...k.x)&&within(y,...k.y)&&within(z,...k.z))),'authored triangle escaped the exact closed pads');
 }
 assert.equal(OPENINGS.length,11);
 assert.equal(new Set(OPENINGS.map(x=>x.style)).size,6);
 assert.deepEqual(EDGES.map(e=>OPENINGS.filter(x=>x.side===e.i).length),[1,0,2,3,3,2]);
 const pad=d.pads.find(x=>x.kind.startsWith('true virtual-grade'));
 assert.equal(pad.side,ENTRY.side);
 d.dispose();
});
test('ray-traced portfolio has actual 24cm matte and dielectric depths, no stamped repeated entrance grid',()=>{
 const d=finishSouris(false),m=d.mesh;d.group.updateMatrixWorld(true);
 const shot=(e,x,y)=>new Raycaster(new Vector3(...e.point(x,y,.110)),new Vector3(-e.out[0],0,-e.out[1]),0,.38).intersectObject(m)[0];
 const names=new Set(),mi=new Set();
 for(const o of OPENINGS){
  const e=EDGES[o.side], x=o.x-o.w*.208;
  const at=shot(e,o.x-o.w*.5-.10,o.b+(o.t-o.b)*.577);
  assert.equal(at?.face.materialIndex,0);near(at.distance,.110);
  let deep=0,opaque=0;
  for(let j=1;j<11;j++)for(let i=1;i<11;i++){
   const h=shot(e,o.x+o.w*(i/12-.5),o.b+(o.t-o.b)*j/12);
   assert(h&&h.distance>.19&&h.distance<.36001,'recess missed '+o.side+' '+o.style+' '+(h?.distance));
   if(h.face.materialIndex>=9&&h.face.materialIndex<=11){
    near(h.distance,.110+RECESS);mi.add(h.face.materialIndex);deep++;
   }
   if((o.style==='entry'&&h.face.materialIndex===7)||(o.style==='louvre'&&h.face.materialIndex===8))opaque++;
  }
  if(o.style!=='louvre')assert(deep>12,o.style+' failed glass role');
  if(o.style==='entry'||o.style==='louvre')assert(opaque>23);
  names.add(o.style);
 }
 assert.equal(mi.size,3);assert.equal(names.size,6);
 for(const k of ['front','street','roof']){
  const a=lenses[k],c=new PerspectiveCamera(lensSpec.fov,1200/760,.15,150);
  c.position.set(...a.eye);c.lookAt(new Vector3(...a.look));c.updateMatrixWorld(true);
  for(const p of points(m)){
   p.project(c);assert(Math.max(Math.abs(p.x),Math.abs(p.y))<.955&&Math.abs(p.z)<1,'whole view clipped '+k+' '+p.toArray());
  }
 }
 d.dispose();
});
test('material fields stay non-repeating and weathered without clipping, photo pixels or overly vivid paint',()=>{
 const X=Array.from({length:1500},(_,i)=>mineralWall(EDGES[i%6],(i*61%941)*.001*EDGES[i%6].length,1.7+(i*31%372)*.01));
 const Y=Array.from({length:1500},(_,i)=>mineralCap((i*67%1253)*.025,(i*83%861)*.025));
 for(const a of [X,Y])assert(a.every(c=>c.every(Number.isFinite)&&c[3]>=-.002&&c[3]<=.003&&c[4]>=.82&&c[4]<=1&&c[5]>=.92&&c[5]<=1));
 assert(X.every(c=>c[1]>c[2]&&c[1]>130&&c[1]<189));
 assert(Y.every(c=>c[1]>c[2]&&c[2]>49&&c[1]<120));
 for(const a of [X,Y])assert(new Set(a.map(c=>Math.floor(c[1]))).size>=24);
 assert(mineralWall(EDGES[4],17,PLINTH-.19)[0]<130);assert.equal(surfaces(false,new Map()).layout.guard,12);
});
function readModel(mode){
 const p=paths(mode),b=read(p+'.glb'),r=json(p+'.json'),j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 assert.equal(H(b),r.sha256);assert.equal(b.length,r.byteLength);assert(!r.worldAnchor&&!r.native&&!r.approvedGameplay);
 const body=20+b.readUInt32LE(12)+8;
 function readA(acc){
  const q=j.accessors[acc],v=j.bufferViews[q.bufferView],d={VEC2:2,VEC3:3}[q.type];
  assert(q.componentType===5126&&v.byteLength===q.count*d*4&&v.target===34962);
  return Float32Array.from(Array.from({length:q.count*d},(_,i)=>b.readFloatLE(body+v.byteOffset+4*i)));
 }
 return {b,j,r,readA};
}
test('actual issued GLB cast foot stays over one faithful signed source facet, no nominal-only raised plate',()=>{
 const D=readModel('finish'),e=EDGES[ENTRY.side],k=json('dry/OWNER-GRADE-LOCK.json').virtualGrade;
 assert.equal(H(read('old/floor.position')),k.P);assert.equal(H(read('old/floor.index')),k.E);assert.equal(H(read('old/floor.uv')),k.UV);
 const p=D.j.meshes[0].primitives.find(p=>p.material===4);assert(p);
 const l=ENTRY.station-ENTRY.width/2-ENTRY.overX,r=ENTRY.station+ENTRY.width/2+ENTRY.overX,
       b=ENTRY.b-ENTRY.footHeight,top=ENTRY.b;
 const f=D.readA(p.attributes.POSITION),found=[];
 for(let i=0;i<f.length;i+=9){
  const V=Array.from({length:3},(_,j)=>rel(e,[f[i+j*3],f[i+j*3+1],f[i+j*3+2]]));
  if(V.some(p=>p[2]>.023)&&V.every(p=>within(p[0],l,r)&&within(p[1],b,top)&&within(p[2],0,ENTRY.maxOut)))found.push(...V);
 }
 assert.equal(found.length,30);
 const outer=found.filter(p=>p[2]>.023);
 assert(outer.length===18&&outer.every(p=>within(p[0],l+ENTRY.bevel,r-ENTRY.bevel)));
 const minY=Math.min(...outer.map(p=>p[1])),maxY=Math.max(...outer.map(p=>p[1])),maxZ=Math.max(...outer.map(p=>p[2]));
 near(minY,b+ENTRY.bevel);near(maxY,top-ENTRY.bevel);near(maxZ,ENTRY.maxOut);
 assert.equal(k.checks.length,8);assert.equal(k.lockedSillM,ENTRY.b);assert.equal(k.thresholdFaceHeightM,ENTRY.footHeight);
 for(const g of k.checks){
  const [exact,reserve]=g.entirePadAndF32Reserve;
  assert.deepEqual(exact.faces,[3119]);assert.deepEqual(reserve.faces,[3119]);assert.deepEqual(g.includingDoorRecess.faces,[3119]);
  assert(reserve.areaM2>exact.areaM2&&g.includingDoorRecess.areaM2>exact.areaM2);
  assert(b+.001<reserve.Y[0]&&reserve.Y[0]-minY>.0272&&maxY-reserve.Y[1]>.0971);
 }
 assert(studioGradeM>minY&&studioGradeM<maxY);
});
test('portable r187 GLTFLoader opens all opaque roles and standard KHR selective glare with exact embedded maps',async()=>{
 const oldself=globalThis.self,old=globalThis.createImageBitmap;globalThis.self=globalThis;
 const decoded=[];
 globalThis.createImageBitmap=async blob=>{
  const a=new Uint8Array(await blob.arrayBuffer()),q=readRGB(a);
  decoded.push({png:H(a),rgb:H(q.data),width:q.width,height:q.height});return {...q,close(){}};
 };
 try{
  for(const [mode,ref]of [['control',shellControl()],['finish',finishSouris(false)]]){
   decoded.length=0;
   const {b,j,r}=readModel(mode),art=mode==='finish',images=j.images??[];
   assert.equal(images.length,art?6:0);
   assert(j.nodes.every(x=>!x.translation&&!x.rotation&&!x.scale&&!x.matrix));
   assert(j.buffers.every(x=>!x.uri)&&j.materials.every(x=>x.alphaMode==='OPAQUE'&&x.doubleSided===false));
   assert(images.every(x=>!x.uri&&x.mimeType==='image/png'));assert(b.length<2_700_000);
   assert.deepEqual(j.extensionsUsed,art?['KHR_materials_ior','KHR_materials_specular']:undefined);assert(!j.extensionsRequired);
   assert.equal(j.materials.filter(x=>x.extensions).length,art?3:0);
   const sc=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
   const all=[];sc.traverse(m=>{assert.equal(m.position.lengthSq(),0);if(m.isMesh)all.push(m);});
   assert.equal(all.length,r.primitives);
   const m=ref.group.children[0];assert.equal(all.length,m.geometry.groups.length);
   assert.equal(m.geometry.attributes.position.count/3,r.triangles);
   for(const [i,g]of m.geometry.groups.entries()){
    const q=all[i],M=q.material,o=m.material[g.materialIndex];
    assert(M.isMeshStandardMaterial&&!M.transparent&&M.opacity===1&&M.depthWrite&&M.depthTest&&M.side===FrontSide);
    for(const name of ['position','normal','uv','color']){
     const a=m.geometry.attributes[name],w=a.itemSize;
     eq(a.array.subarray(g.start*w,(g.start+g.count)*w),q.geometry.attributes[name].array);
    }
    if(o.isMeshPhysicalMaterial){
     assert(M.isMeshPhysicalMaterial&&M.transmission===0&&M.metalness===0&&M.emissive.getHex()===0);
     near(M.ior,o.ior,1e-12);near(M.specularIntensity,o.specularIntensity,1e-12);near(M.roughness,o.roughness,1e-12);
    }else assert(!M.isMeshPhysicalMaterial);
    if(M.map)assert(M.map.colorSpace===SRGBColorSpace&&M.normalMap.colorSpace===NoColorSpace&&
       M.roughnessMap.colorSpace===NoColorSpace&&M.map.minFilter===LinearMipmapLinearFilter&&!M.map.flipY);
    q.geometry.dispose();M.dispose();
   }
   assert.equal(decoded.length,r.materials.length);
   for(const a of r.materials)assert(decoded.some(b=>b.png===a.png&&b.rgb===a.raw&&b.width===a.width&&b.height===a.height));
   ref.dispose();
  }
 }finally{
  if(old===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=old;
  if(oldself===undefined)delete globalThis.self;else globalThis.self=oldself;
 }
});

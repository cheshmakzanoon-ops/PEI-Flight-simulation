import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {Vector3,Raycaster,REVISION,SRGBColorSpace,NoColorSpace,LinearMipmapLinearFilter,PerspectiveCamera} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {closedSourceMeshes,EDGES,FRONT,EAVE,RIDGE,ROOF_SLOPES,GABLE_INFILL,from3,gableOf,capPoint} from './envelope-core.ts';
import {finishedEnvelope,exactPrism,INSET,RETURN_JOINERY,RETURN_MAX_OUTSET} from './envelope.ts';
import {formFinishedFacade} from './finished-face.ts';
import {authoredReturn,authoredRoof,CEDAR_COURSE,ROOF_TAB,BASE_CAP,makeSurfaceBank} from './return-materials.ts';
import {raw} from './pack-glb.mjs';
import {cameras,lensSpec} from './lenses.ts';
import {readRGB} from './png.mjs';
const sha=a=>createHash('sha256').update(a).digest('hex');
const near=(a,b,t=2.4e-6)=>assert(Math.abs(a-b)<=t, a+' vs '+b);
const equal=(a,b)=>assert(raw(a).equals(raw(b)));
const between=(x,a,b,t=2.1e-6)=>x>=a-t&&x<=b+t;
const P=(m,i)=>new Vector3().fromBufferAttribute(m.geometry.attributes.position,i);
const points=(m,g={start:0,count:m.geometry.attributes.position.count})=>Array.from({length:g.count},(_,i)=>P(m,g.start+i));
const by=(m,k)=>m.geometry.groups.find(g=>g.materialIndex===k);
const line=(m,k,name='position')=>{
 const g=by(m,k),a=m.geometry.attributes[name];return a.array.subarray(g.start*a.itemSize,(g.start+g.count)*a.itemSize);
};
const key=p=>JSON.stringify(p.toArray());
function normal(m){
 const {position:p,normal:n}=m.geometry.attributes,q=new Vector3();
 for(let i=0;i<p.count;i+=3){
  const t=[P(m,i),P(m,i+1),P(m,i+2)],a=t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0]));
  assert(a.lengthSq()>1e-15);a.normalize();assert(a.dot(q.fromBufferAttribute(n,i))>.9999);
 }
}
function coverage(ranges,goal){
 ranges.sort((a,b)=>a[0]-b[0]);let end=0;assert(ranges.length>0);
 for(const [a,b] of ranges){assert(a<=end+3e-6);end=Math.max(b,end);}
 near(end,goal,2.6e-6);
}
test('original signed gable and nonuniform toes form a closed outward shell',()=>{
 const s=closedSourceMeshes(),b=s.group.children[0];
 assert.equal(REVISION,'187');
 assert.deepEqual(S.oldSpan,[10371,10413]);assert.equal(EDGES.length,4);assert.equal(ROOF_SLOPES.length,4);
 assert.equal(GABLE_INFILL.length,2);assert.equal(S.preservedPlanAreaM2,212.49760665209033);
 assert.equal(EAVE,4.357661247253418);assert.equal(RIDGE,7.327661514282227);assert.equal(by(b,1).count,12);
 assert.equal(b.geometry.attributes.position.count/3,16);
 assert.deepEqual(S.renderRosterTri,S.rawRosterTri.map(([a,b,c])=>[a,c,b]));
 normal(b);
 const p=points(b),counts=new Map();
 for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){
  const a=key(p[i+k]),b=key(p[i+(k+1)%3]),id=[a,b].sort().join('~');
  const v=counts.get(id)??[0,0];v[+(a>b)]++;counts.set(id,v);
 }
 assert.equal(counts.size,24);assert([...counts.values()].every(v=>v[0]===1&&v[1]===1));
 const r=points(b,by(b,1));
 let area=0;
 for(let i=0;i<r.length;i+=3){
  const n=r[i+1].clone().sub(r[i]).cross(r[i+2].clone().sub(r[i]));assert(n.y>100);area+=n.length()*.5;
 }
 near(area,S.preservedRoofAreaM2,1e-5);
 assert.equal(new Set(r.map(q=>q.y)).size,2);
 const floor=new Set(points(b,by(b,2)).map(q=>q.y));
 assert.deepEqual([...floor].sort((a,b)=>a-b),S.corners.map(q=>Math.fround(q.toe)).sort((a,b)=>a-b));
 s.dispose();
});
test('the older panel is seated only by one reflection; all signed lower rails/cap remain closed',()=>{
 const s=finishedEnvelope(false),ref=closedSourceMeshes(),q=formFinishedFacade(177,false),f=s.front;
 assert.equal(f.openings.length,5);
 assert.deepEqual(f.openings,q.openings.map(b=>({...b,xl:q.width-b.xr,xr:q.width-b.xl})));
 assert.deepEqual(f.base,[q.base[1],q.base[0]]);assert.deepEqual(f.mesh.geometry.groups,q.mesh.geometry.groups);
 for(const name of ['position','normal','uv','color']){
  const a=q.mesh.geometry.attributes[name],b=f.mesh.geometry.attributes[name];
  assert.equal(a.count,b.count);assert.equal(a.itemSize,b.itemSize);
  for(let i=0;i<a.count;i+=3)for(const [j,u] of [0,2,1].entries())for(let k=0;k<a.itemSize;k++){
   const p=a.array[(i+u)*a.itemSize+k];
   const expected=!k&&name==='position'?(p===Math.fround(q.width)?0:Math.fround(q.width-p)):!k&&name==='normal'?-p:p;
   assert(Object.is(b.array[(i+j)*a.itemSize+k],expected));
  }
 }
 for(const k of [1,2])for(const name of ['position','normal'])equal(line(s.body,k,name),line(ref.group.children[0],k,name));
 const pts=points(s.body,by(s.body,0)),prior=points(f.mesh);
 for(const e of EDGES){
  const p=e.index===FRONT?prior:pts,top=[],toe=[];
  for(let i=0;i<p.length;i+=3){
   const v=p.slice(i,i+3).map(q=>from3(e,q.toArray()));
   if(!v.every(q=>Math.abs(q[2])<1.9e-6&&between(q[0],0,e.length)))continue;
   for(let k=0;k<3;k++){
    const a=v[k],b=v[(k+1)%3],range=[a[0],b[0]].sort((x,y)=>x-y);
    if(range[1]-range[0]<1e-8)continue;
    if(a[1]===EAVE&&b[1]===EAVE)top.push(range);
    if(Math.abs(a[1]-e.toe(a[0]))<2.5e-6&&Math.abs(b[1]-e.toe(b[0]))<2.5e-6)toe.push(range);
   }
  }
  coverage(top,e.length);coverage(toe,e.length);
 }
 assert.equal(s.group.position.lengthSq(),0);assert.equal(s.group.rotation.x,0);assert.equal(s.group.scale.x,1);
 normal(s.body);normal(f.mesh);s.dispose();q.dispose();ref.dispose();
});
test('authored returns only occupy complete protected prisms or exact underlying gable-side faces',()=>{
 const s=finishedEnvelope(false);
 assert.equal(s.pads.length,55);
 const gablePads=s.pads.filter(p=>p.support==='gable');assert.equal(gablePads.length,20);
 const rakes=gablePads.filter(p=>p.kind.startsWith('rake'));assert.equal(rakes.length,4);
 for(const p of s.pads){
  const e=EDGES[p.side],d=p.z[0]<0?p.z[0]:p.z[1];assert(exactPrism(e,...p.x,d));
  assert(!exactPrism(e,0,e.length,d));assert(!exactPrism(e,...p.x,.083));assert(!exactPrism(e,...p.x,-.22001));
  assert(p.z[0]>=-INSET&&p.z[1]<=RETURN_MAX_OUTSET);
  if(p.support==='gable'){
   const g=gableOf(e);
   assert(p.exactFace?.every(([x,y])=>y>EAVE+.052&&g.ceiling(x)-y>.078&&!Number.isNaN(g.offset)));
  }else{
   assert(p.y[1]<EAVE-.015&&p.y[0]>Math.max(e.toe(p.x[0]),e.toe(p.x[1]))+.0319);
  }
 }
 // Full new triangle extent: box tests suffice for convex wall supports; above
 // eave every emitted point must additionally remain in the actual gable polygon.
 for(const g of s.body.geometry.groups)if(g.materialIndex>=3)for(let i=g.start;i<g.start+g.count;i+=3){
  const p=[P(s.body,i),P(s.body,i+1),P(s.body,i+2)];
  if(g.materialIndex===4&&p.every(q=>(q.x===0||q.x===Math.fround(EDGES[FRONT].length))&&
   between(q.y,BASE_CAP-.13,BASE_CAP)&&between(q.z,0,.07)))continue;
  assert(s.pads.some(b=>{
   const e=EDGES[b.side],r=b.support==='gable'?gableOf(e):null;
   return p.map(q=>from3(e,q.toArray())).every(([x,y,z])=>
    between(x,...b.x)&&between(y,...b.y)&&between(z-(r?r.offset*(y-EAVE)/r.dy:0),...b.z)&&(!r||y<r.ceiling(x)-.077));
  }),'return material role '+g.materialIndex+' left its attached support');
 }
 s.dispose();
});
test('unclipped opaque wall and nonuniform physical entry/window depths in the original support',()=>{
 const s=finishedEnvelope(false);s.group.updateMatrixWorld(true);
 for(const b of RETURN_JOINERY){
  const e=EDGES[b.side],x=b.x-b.width*.224,y=b.profile==='entry'?b.b+1.43:b.b+.761*(b.t-b.b);
  const at=(x,y,d)=>new Raycaster(new Vector3(...e.to3(x,y,.095)),new Vector3(-e.out[0],0,-e.out[1]),0,d).intersectObject(s.body)[0];
  const h=at(x,y,.38);assert(h);assert.equal(h.face.materialIndex,b.profile==='entry'?8:7);
  near(h.distance,.095+(b.profile==='entry'?.168:.22));
  const plain=at(b.x-b.width*.5-.131,y,.13);assert(plain);assert.equal(plain.face.materialIndex,0);near(plain.distance,.095);
 }
 const f=EDGES[FRONT];
 for(const b of s.front.openings){
  const x=b.xl+(b.xr-b.xl)*.32,y=b.lo+(b.hi-b.lo)*.753;
  const r=new Raycaster(new Vector3(...f.to3(x,y,.136)),new Vector3(0,0,-1),0,.41);
  const h=r.intersectObject(s.front.mesh)[0];assert(h);assert.equal(h.face.materialIndex,4);near(h.distance,.356);
 }
 for(const [k,v]of Object.entries(cameras))if(k!=='detail'){
  const c=new PerspectiveCamera(lensSpec.fov,lensSpec.width/lensSpec.height,lensSpec.near,lensSpec.far);
  c.position.set(...v.eye);c.lookAt(new Vector3(...v.look));c.updateMatrixWorld(true);
  for(const p of [...points(s.body),...points(s.front.mesh)]){
   p.project(c);
   assert(Math.max(Math.abs(p.x),Math.abs(p.y))<.945&&Math.abs(p.z)<1,'studio exterior clipped '+k+': '+p.toArray());
  }
 }
 // Exact roof slopes are not an appearance-only pseudo-gable: real rays hit well
 // above the eave and an intervening normal test follows each signed pitch.
 for(const z of [-1.2,-3.0,-8.6,-12.2]){
  const r=new Raycaster(new Vector3(7.7,10,z),new Vector3(0,-1,0),0,10).intersectObject(s.body)[0];
  assert.equal(r.face.materialIndex,1);assert(r.point.y>EAVE+.46&&r.point.y<RIDGE-.46);
  assert(r.face.normal.y>.91&&r.face.normal.y<.93);
 }
 s.dispose();
});
test('authored metre shingles and old-shape roof have bounded matte materials with texture guard',()=>{
 assert.equal(CEDAR_COURSE,.161);assert.deepEqual(ROOF_TAB,[.312,.163]);
 const a=Array.from({length:900},(_,i)=>authoredReturn(EDGES[1+i%3],(i*73%1293)*.01,1+(i*43%521)*.01));
 const b=Array.from({length:900},(_,i)=>authoredRoof((i*11%941)*.016,(i*41%897)*.017));
 for(const x of [a,b])assert(x.every(c=>c.every(Number.isFinite)&&c[3]>=-.001&&c[3]<.005&&c[4]>=.74&&c[4]<=.98&&c[5]>.89&&c[5]<1));
 assert(a.every(t=>t[0]<t[1]&&t[1]<t[2]&&t[0]>83&&t[2]<181));
 assert(b.every(t=>t[1]>t[2]&&t[2]>t[0]&&t[0]>44&&t[1]<101));
 for(const m of [a,b])assert(new Set(m.map(t=>Math.round(t[1]))).size>=21);
 for(const e of EDGES)if(e.index!==FRONT)for(const x of [0,e.length])assert(authoredReturn(e,x,e.toe(x))[0]<127);
 const atlas=makeSurfaceBank(new Map(),false);
 assert.deepEqual(atlas.layout,{wall:[1771,329],roof:[560,541],padding:16});
 assert(!atlas.wallMaps&&!atlas.roofMaps);
});
test('portable zero-placement GLBs go through Three r187 GLTFLoader with all bytes and opaque roles',async()=>{
 const oldSelf=globalThis.self,oldDecode=globalThis.createImageBitmap;globalThis.self=globalThis;
 const stores=[];
 globalThis.createImageBitmap=async(blob)=>{
  const b=new Uint8Array(await blob.arrayBuffer()),d=readRGB(b);stores.push({png:sha(b),raw:sha(d.data),width:d.width,height:d.height});
  return {...d,close(){}};
 };
 try {
  for(const [name,ref]of [['cedar-177-control',closedSourceMeshes()],['cedar-177-envelope',finishedEnvelope(false)]]){
   stores.length=0;
   const b=read('dist/models/'+name+'.glb'),r=JSON.parse(read('dist/models/'+name+'.json','utf8'));
   assert.equal(b.length,r.byteLength);assert.equal(sha(b),r.sha256);
   const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
   assert(j.nodes.every(n=>!n.translation&&!n.rotation&&!n.matrix&&!n.scale));
   assert(!j.buffers[0].uri&&j.materials.every(x=>x.alphaMode==='OPAQUE'&&x.doubleSided===false));
   if(name.endsWith('envelope')){
    assert.equal(j.images.length,9);assert(r.triangles<1800&&r.byteLength<2_000_000);
    const u=JSON.parse(read('ancestry/old-finish-177.json','utf8'));
    for(const a of u.materials)assert(r.materials.some(m=>m.png===a.sha256&&m.raw===a.unencodedRGB));
   }
   assert((j.images??[]).every(t=>!t.uri&&t.mimeType==='image/png'));
   const sc=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene,roles=[];
   sc.traverse(o=>{if(o.isMesh)roles.push(o);assert.equal(o.position.lengthSq(),0);});
   assert.equal(roles.length,r.primitives);
   let ptr=0,total=0;
   for(const m of ref.group.children)for(const g of m.geometry.groups){
    const q=roles[ptr++];assert(!q.material.transparent&&q.material.isMeshStandardMaterial);
    for(const a of ['position','normal','uv','color']){
     const o=m.geometry.attributes[a],n=o.itemSize;equal(o.array.subarray(n*g.start,n*(g.start+g.count)),q.geometry.attributes[a].array);
    }
    if(q.material.map){
     assert(q.material.map.colorSpace===SRGBColorSpace&&q.material.normalMap.colorSpace===NoColorSpace&&
      q.material.roughnessMap.colorSpace===NoColorSpace&&q.material.map.minFilter===LinearMipmapLinearFilter);
     assert.equal(q.material.map.flipY,false);
    }
    total+=g.count/3;
   }
   assert.equal(total,r.triangles);assert.equal(stores.length,r.materials.length);
   for(const d of r.materials)assert(stores.some(s=>JSON.stringify(s)===JSON.stringify({png:d.png,raw:d.raw,width:d.width,height:d.height})),d.name);
   ref.dispose();for(const m of roles){m.geometry.dispose();m.material.dispose();}
  }
 } finally {
  if(oldSelf===undefined)delete globalThis.self;else globalThis.self=oldSelf;
  if(oldDecode===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=oldDecode;
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {Vector3,Raycaster,REVISION,SRGBColorSpace,NoColorSpace,LinearMipmapLinearFilter,PerspectiveCamera} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {closedSourceMeshes,EDGES,FRONT,TOP} from './envelope-core.ts';
import {finishedEnvelope,exactPrism,INSET,RETURN_JOINERY,RETURN_MAX_OUTSET} from './envelope.ts';
import {formFinishedFacade} from './finished-face.ts';
import {authoredReturn,authoredRoof,BRICK_METRES,makeSurfaceBank} from './return-materials.ts';
import {raw} from './pack-glb.mjs';
import {cameras,lensSpec} from './lenses.ts';
import {readRGB} from './png.mjs';
const sha=a=>createHash('sha256').update(a).digest('hex');
const near=(a,b,t=2.4e-6)=>assert(Math.abs(a-b)<=t, a+' vs '+b);
const equal=(a,b)=>assert(raw(a).equals(raw(b)));
const between=(x,a,b,t=2.4e-6)=>x>=a-t&&x<=b+t;
const pAt=(m,i)=>new Vector3().fromBufferAttribute(m.geometry.attributes.position,i);
const points=(m,g)=>Array.from({length:g.count},(_,i)=>pAt(m,g.start+i));
const byRole=(m,k)=>m.geometry.groups.find(g=>g.materialIndex===k);
const lane=(m,k,name='position')=>{
 const g=byRole(m,k),a=m.geometry.attributes[name];return a.array.subarray(g.start*a.itemSize,(g.start+g.count)*a.itemSize);
};
const local=(e,p)=>{
 const x=p.x-e.a[0],z=p.z-e.a[1],nx=e.out[0],nz=e.out[1];
 return [x*nz-z*nx,p.y,x*nx+z*nz];
};
const vKey=p=>JSON.stringify(p.toArray());
const tri=(arr,i)=>arr.slice(i,i+3);
function coverage(runs,goal){
 runs.sort((a,b)=>a[0]-b[0]);let end=0;assert(runs.length>0);
 for(const [a,b] of runs){assert(a<=end+3e-6);end=Math.max(b,end);}
 near(end,goal,2.6e-6);
}
test('literal initial roof triangulation and exact toes close the unadorned reference',()=>{
 const m=closedSourceMeshes(),g=m.group.children[0];assert.equal(REVISION,'187');
 assert.equal(S.corners.length,10);assert.equal(S.roofTriangles.length,8);assert.equal(g.geometry.attributes.position.count/3,36);
 assert.equal(EDGES[FRONT].length,32.961791213903666);assert.equal(TOP,10.702981948852539);
 const P=points(g,{start:0,count:108}),edges=new Map(),axis=new Vector3();
 for(let i=0;i<P.length;i+=3){
  const a=P[i],b=P[i+1],c=P[i+2];
  const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();const old=axis.fromBufferAttribute(g.geometry.attributes.normal,i);
  assert(n.dot(old)>.999998);
  for(let k=0;k<3;k++){
   const s=vKey(P[i+k]),t=vKey(P[i+(k+1)%3]);assert(s!==t);
   const key=[s,t].sort().join('~'),entry=edges.get(key)??[0,0];entry[+(s<t)]++;edges.set(key,entry);
  }
 }
 assert([...edges.values()].every(v=>v[0]===1&&v[1]===1));assert.equal(edges.size,54);
 const roof=points(g,byRole(g,1));let a=0;
 for(let i=0;i<roof.length;i+=3)a+=roof[i+1].clone().sub(roof[i]).cross(roof[i+2].clone().sub(roof[i])).y/2;
 near(a,S.preservedPlanAreaM2,1e-5);
 assert(roof.every(x=>x.y===TOP));m.dispose();
});
test('finished retains the actual old geometry bytes and every continuous top/toe support seam',()=>{
 const f=finishedEnvelope(false),ctrl=closedSourceMeshes(),old=formFinishedFacade(17,false),body=f.body;
 for(const attr of ['position','normal','uv','color'])equal(old.mesh.geometry.attributes[attr].array,f.front.mesh.geometry.attributes[attr].array);
 for(const id of [1,2])for(const attr of ['position','normal'])equal(lane(body,id,attr),lane(ctrl.group.children[0],id,attr));
 assert.deepEqual(old.openings,f.front.openings);assert.equal(old.openings.length,27);
 const returnTerr=points(body,byRole(body,0)),frontTerr=points(f.front.mesh,{start:0,count:f.front.mesh.geometry.attributes.position.count});
 for(const e of EDGES){
  const front=e.index===FRONT,A=front?frontTerr:returnTerr;
  const toe=[],top=[];
  for(let i=0;i<A.length;i+=3){
   const v=tri(A,i).map(a=>local(e,a));if(!v.every(p=>Math.abs(p[2])<2.9e-6&&between(p[0],0,e.length)))continue;
   for(let j=0;j<3;j++){
    const p=v[j],q=v[(j+1)%3],range=[p[0],q[0]].sort((x,y)=>x-y);if(range[1]-range[0]<1e-9)continue;
    if(p[1]===TOP&&q[1]===TOP)top.push(range);
    if(Math.abs(p[1]-e.toe(p[0]))<3e-6&&Math.abs(q[1]-e.toe(q[0]))<3e-6)toe.push(range);
   }
  }
  coverage(top,e.length);coverage(toe,e.length);
 }
 assert.equal(f.group.position.lengthSq(),0);assert.equal(f.group.rotation.x,0);
 old.dispose();f.dispose();ctrl.dispose();
});
test('all new physical returns keep their bounded pads; apertures genuinely reveal a recessed pane',()=>{
 const s=finishedEnvelope(false),o=s.body.geometry.attributes.position;
 s.group.updateMatrixWorld(true);
 checkNormals(s.body);checkNormals(s.front.mesh);
 for(const p of s.pads){
  const e=EDGES[p.side],z=p.z[0]<0?p.z[0]:p.z[1];assert(exactPrism(e,...p.x,z));
  assert(p.z[0]>=-INSET&&p.z[1]<=RETURN_MAX_OUTSET&&p.y[1]<TOP-.017);
  assert(p.y[0]>Math.max(e.toe(p.x[0]),e.toe(p.x[1]))+.039);
  assert(!exactPrism(e,0,e.length,z));assert(!exactPrism(e,...p.x,.93));
 }
 for(const g of s.body.geometry.groups)if(g.materialIndex>=3){
  for(let i=g.start;i<g.start+g.count;i+=3){
   const P=[pAt(s.body,i),pAt(s.body,i+1),pAt(s.body,i+2)];
   // Only the thin explicit end closure reaches the existing front edge of its .07m foot.
   if(g.materialIndex===4&&P.every(p=>(p.x===0||p.x===Math.fround(EDGES[FRONT].length))&&
    between(p.y,.870804328918457-.13,.870804328918457)&&between(p.z,0,.07)))continue;
   assert(s.pads.some(b=>P.map(p=>local(EDGES[b.side],p)).every(([x,y,z])=>
     between(x,...b.x)&&between(y,...b.y)&&between(z,...b.z))),'authored triangle escaped declared painted support');
  }
 }
 assert(RETURN_JOINERY.length===25&&s.pads.length===152);
 const arches=s.pads.filter(p=>p.kind==='jointed segmental crown relief');
 assert.equal(arches.length,5);assert(arches.every(p=>p.z[1]===.071&&p.y[1]-p.y[0]>.29&&p.y[1]-p.y[0]<.35));
 for(const b of RETURN_JOINERY){
  const e=EDGES[b.side],x=b.x-b.width*.215,y=b.b+.703*(b.t-b.b);
  const a=new Vector3(...e.to3(x,y,.099));const r=new Raycaster(a,new Vector3(-e.out[0],0,-e.out[1]),0,.38);
  const h=r.intersectObject(s.body)[0];assert(h,'missing physically seated return pane');
  assert.equal(h.face.materialIndex,7);near(h.distance,.099+INSET);
 }
 const f=EDGES[FRONT];
 for(const b of s.front.openings){
  const x=b.xl+(b.xr-b.xl)*.36,y=b.lo+(b.hi-b.lo)*.701;
  const r=new Raycaster(new Vector3(...f.to3(x,y,.132)),new Vector3(0,0,-1),0,.40);
  const h=r.intersectObject(s.front.mesh)[0]; assert(h); assert.equal(h.face.materialIndex,4);near(h.distance,.132+.22);
 }
 for(const [k,v] of Object.entries(cameras))if(k!=='detail'){
  const c0=new PerspectiveCamera(lensSpec.fov,lensSpec.width/lensSpec.height,lensSpec.near,lensSpec.far);
  c0.position.set(...v.eye);c0.lookAt(new Vector3(...v.look));c0.updateMatrixWorld(true);
  const f=points(s.front.mesh,{start:0,count:s.front.mesh.geometry.attributes.position.count});
  for(const p of [...points(s.body,{start:0,count:o.count}),...f]){
   p.project(c0);assert(Math.max(Math.abs(p.x),Math.abs(p.y))<.915&&Math.abs(p.z)<1,'studio exterior clipped '+k+': '+p.toArray());
  }
 }
 s.dispose();
});
function checkNormals(m){
 const {position:p,normal:n}=m.geometry.attributes,q=new Vector3();
 for(let i=0;i<p.count;i+=3){
  const t=[pAt(m,i),pAt(m,i+1),pAt(m,i+2)];
  const a=t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0]));
  assert(a.lengthSq()>1e-15);a.normalize(); assert(a.dot(q.fromBufferAttribute(n,i))>.99985);
 }
}
test('honest brick bond, restrained matte roof and weathered base',()=>{
 const A=Array.from({length:600},(_,i)=>authoredReturn(EDGES[9],(i*73%773)*.01,2.1+(i*61%661)*.011));
 const B=Array.from({length:600},(_,i)=>authoredRoof((i*73%797)*.023,(i*61%449)*.024));
 assert.deepEqual(BRICK_METRES,[.219,.074]);
 for(const Q of [A,B])assert(Q.every(c=>c.every(Number.isFinite)&&c[3]>=-.002&&c[3]<.010&&c[4]>.65&&c[4]<=1&&c[5]>.89&&c[5]<=1));
 assert(A.every(c=>c[0]>c[1]&&c[1]>c[2]));assert(A.filter(c=>c[0]-c[1]>36).length>=260);
 assert(B.every(c=>c[0]>=55&&c[0]<105&&Math.abs(c[1]-c[0])<6&&c[0]>c[2]));

 assert(new Set(A.map(c=>Math.round(c[1]))).size>=21&&new Set(B.map(c=>Math.round(c[1]))).size>=18);
 for(const e of EDGES)if(e.index!==FRONT)for(const x of [0,e.length])assert(authoredReturn(e,x,e.toe(x))[0]<135);
 assert.equal(makeSurfaceBank(new Map(),false).layout.padding,16);
});
test('actual Three r187 loader accepts all roles, custody, embedded maps and zero world transforms',async()=>{
 const prevSelf=globalThis.self,prevDecode=globalThis.createImageBitmap;globalThis.self=globalThis;
 const stores=[];
 globalThis.createImageBitmap=async(blob)=>{
  const b=new Uint8Array(await blob.arrayBuffer()),d=readRGB(b);stores.push({png:sha(b),raw:sha(d.data),width:d.width,height:d.height});return {...d,close(){}};
 };
 try{
  for(const [name,ref]of [['brick-17-control',closedSourceMeshes()],['brick-17-envelope',finishedEnvelope(false)]]){
   stores.length=0;
   const b=read('dist/models/'+name+'.glb'),r=JSON.parse(read('dist/models/'+name+'.json','utf8'));
   assert.equal(b.length,r.byteLength);assert.equal(sha(b),r.sha256);
   const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
   assert(j.nodes.every(n=>!n.translation&&!n.rotation&&!n.matrix&&!n.scale));
   assert(!j.buffers[0].uri&&j.materials.every(x=>x.alphaMode==='OPAQUE'&&x.doubleSided===false));
   if(name.endsWith('envelope')){
    assert.equal(j.images.length,9);
    const prior=JSON.parse(read('ancestry/old-finish-17.json','utf8'));
    for(const a of prior.materials)assert(r.materials.some(m=>m.png===a.sha256&&m.raw===a.unencodedRGB));
   }
   assert((j.images??[]).every(t=>!t.uri&&t.mimeType==='image/png'));
   const geom=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
   const roles=[];geom.traverse(q=>{if(q.isMesh)roles.push(q);assert.equal(q.position.lengthSq(),0);});
   assert.equal(roles.length,r.primitives);
   let ptr=0,total=0;
   for(const m of ref.group.children){
    for(const g of m.geometry.groups){
     const q=roles[ptr++];assert(!q.material.transparent&&q.material.isMeshStandardMaterial);
     for(const name of ['position','normal','uv','color']){
      const a=m.geometry.attributes[name],w=a.itemSize;equal(a.array.subarray(w*g.start,w*(g.start+g.count)),q.geometry.attributes[name].array);
     }
     if(q.material.map){
      assert(q.material.map.colorSpace===SRGBColorSpace&&q.material.normalMap.colorSpace===NoColorSpace&&
       q.material.roughnessMap.colorSpace===NoColorSpace&&q.material.map.minFilter===LinearMipmapLinearFilter);
      assert.equal(q.material.map.flipY,false);
     }
     total+=g.count/3;
    }
   }
   assert.equal(total,r.triangles);
   assert.equal(stores.length,r.materials.length);
   for(const t of r.materials){const {name,...data}=t;assert(stores.some(s=>JSON.stringify(s)===JSON.stringify({png:data.png,raw:data.raw,width:data.width,height:data.height})),name);}
   ref.dispose();
   for(const m of roles){m.geometry.dispose();m.material.dispose();}
  }
 }finally{
  if(prevSelf===undefined)delete globalThis.self;else globalThis.self=prevSelf;
  if(prevDecode===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=prevDecode;
 }
});

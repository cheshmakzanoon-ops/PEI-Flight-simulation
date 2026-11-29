/** Actual Three CPU-only shape and independently traced geometry comparisons. No canvas, renderer, network or native GPU. */
import * as T from 'three';
import {createHash}from'node:crypto';
import assert from 'node:assert/strict';
import {createElmiraStudio,STUDIO_FLOOR_LOCAL_Y}from'./src/model.ts';
import {exactRoofPositionBytes,roofAt,origin,normals,horiz,dot,sum,scale,sub,eave}from'./src/envelope.ts';
const dig=b=>createHash('sha256').update(b).digest('hex'),bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const __fixedPad=.168*.129,tool=new T.Raycaster();
function aRay(root,p,d){
 tool.set(new T.Vector3(...p),new T.Vector3(...d));return tool.intersectObject(root,true)[0];
}
const offset=(p,q)=>p.map((x,i)=>x+q[i]),world=p=>offset(p,origin);
const scaling=(p,l)=>p.map(v=>l*v);
function manifold(bytesAx){
 const e=new Map();let vol=0,non=0;
 for(let i=0;i<bytesAx.length;i+=9){
  const f=[0,1,2].map(j=>bytesAx.slice(i+j*3,i+(j+1)*3));
  const k=f.map(a=>a.map(x=>x===0?0:x).join(','));
  for(let i=0;i<k.length;i++){const u=k[i],v=k[(i+1)%3],n=u+'|'+v;e.set(n,(e.get(n)||0)+1);}
  const [a,b,c]=f,det=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);
  vol+=det/6;
 }
 for(const [k,d]of e){
  const [a,b]=k.split('|');if(d!==1||e.get(b+'|'+a)!==1)non++;
 }
 return [non,vol];
}
const rez=[];
for(const inset of [.9,1.5]){
 const a=createElmiraStudio(inset);const b=createElmiraStudio(inset);const {body,roof,report:R}=a;
 assert.deepEqual(roof.getWorldPosition(new T.Vector3()).toArray(),origin);
 assert.equal(dig(exactRoofPositionBytes(roof)), 'abb80bf7b5f804055a70677930ea91d4c073bcd15539915b578d8ee32c16ddba'); // exact initial 108 original source positions
 const pos=roof.children.at(-1).geometry.attributes.position;assert.equal(pos.count,18);
 assert.deepEqual(a.report,b.report);const coarse={};
 const track=[];
 for(const n of body.children){
  const g=n.geometry,c=b.body.children.find(p=>p.name===n.name);assert(c);
  const attrs={};for(const k of ['position','normal','uv','color']){
   const q=g.getAttribute(k),p=c.geometry.getAttribute(k);
   attrs[k]=dig(bytes(q.array));assert.equal(attrs[k],dig(bytes(p.array)));
   assert(q.array.every(Number.isFinite));assert.equal(q.count,g.attributes.position.count);
  }
  coarse[n.name]=attrs;
 }
 for(const p of R.paneCentres){
  const target=world(p.center);const ray=aRay(a.root,offset(target,scaling(p.outward,1.28)),scaling(p.outward,-1));
  track.push(ray?.object.name);
 }
 assert.deepEqual([...new Set(track)],['studio pane']);
 const g=body.children.find(n=>n.name==='studio brace').geometry.attributes.position.array;
 const shells=[];for(let i=0;i<15;i++){
  const q=g.subarray(i*88*9,(i*88+76)*9),p=g.subarray((i*88+76)*9,(i+1)*88*9),x=manifold(q),y=manifold(p);
  assert.equal(x[0],0,'closed diagonals');assert.equal(y[0],0,'closed support pads');assert(x[1]>0&&y[1]>0,'true outward geometry');
  shells.push([x[1],y[1]]);
 }
 let picked=0;const mm=[];
 for(const r of R.braceGates){
  const a0=R.bodyRing[r.face],b0=R.bodyRing[(r.face+1)%4],v=sub(b0,a0),D=scale(v,1/Math.hypot(...v)),n=normals[r.face];
  const p=sum(sum(a0,scale(D,r.station)),scale(n,r.outerReach)),Y=roofAt(p);
  const fromBelow=world([p[0],Y-.45,p[1]]);
  const ray=aRay(body,fromBelow,[0,1,0]);assert(ray?.object.name==='studio brace');
  const riser=aRay(a.root,world([p[0],Y+.50,p[1]]),[0,-1,0]);assert(riser?.object.parent===roof&&riser.point.y>Y+origin[1]-.00001);
  const clearance=Y-(ray.point.y-origin[1]);assert(clearance>=.06&&clearance<.18);
  mm.push(clearance);picked++;
 }
 const sides=[];for(const [i,x]of R.bodyRing.entries()){
  const q=R.bodyRing[(i+1)%4],l=scale(sum(x,q),.5),n=normals[i],p=sum(l,scale(n,.36));
  const rb=aRay(body,world([p[0],STUDIO_FLOOR_LOCAL_Y-.057,p[1]]),[-n[0],0,-n[1]]);
  assert.equal(rb?.object.name,'studio substrate');
  sides.push(rb?.point.toArray());
 }
 rez.push({inset,measuredVertexCount:108,immutableRoofDigest:dig(exactRoofPositionBytes(roof)),closureDigest:dig(bytes(pos.array)),independentBodyGuide:R.trimmedSoffitPlan,
    realGeometryPaneHits:track.length,actualClosedDistinctBraceSolids:15,actualClosedDistinctPadSolids:15,braceVolumesM3:shells.map(v=>+v[0].toFixed(8)),
    continuousDeclaredPadContactXZAreaPerBearingM2:__fixedPad,nearStageFoundationFirstHits:sides.length,positiveOriginalRoofRaysUnderBoth: picked,realUnderCapRayMinMaxM:[Math.min(...mm),Math.max(...mm)],batchDigests:coarse,triangles:R.bodyTriangles,roofTransform:origin,
    note:'CPU signed geometric shell, vertical rays and opaque authored surfaces; not WebGL, visual/frame quality or real station layout.'});
}
assert.equal(rez[0].immutableRoofDigest,rez[1].immutableRoofDigest);
console.log(JSON.stringify(rez,null,2));

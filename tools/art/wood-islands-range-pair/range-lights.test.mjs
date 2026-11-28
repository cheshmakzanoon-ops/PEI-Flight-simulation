import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {
 makeWoodIslandsRangeLight as make,makeWoodIslandsRangePair,makeRangeStudioFloor,rangePaint,composition,rangeAuthority
} from './range-lights.ts';

const f=make('front'),r=make('rear'),d=makeWoodIslandsRangePair();
const at=(o,n)=>o.geometry.attributes[n];
const vec=(a,i)=>new T.Vector3(a.getX(i),a.getY(i),a.getZ(i));
const mag=(a,b,t=3e-5)=>assert(Math.abs(a-b)<t,`${a} ≠ ${b}`);
const sha=x=>createHash('sha256').update(x).digest('hex');
const dat=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const from=n=>readFileSync(new URL('./'+n,import.meta.url));
const read=n=>JSON.parse(from(n));
function hit(obj,origin,direction){
 obj.mesh.updateMatrixWorld();
 return new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction)).intersectObject(obj.mesh,false);
}
const role=(o,p)=>at(o,'paintRole').getX(p.face.a);

test('distinct local footprints and roles; no current lighting, geometry or world registration is simulated',()=>{
 assert.equal(r.geometry.attributes.position.count/3,1256);assert.equal(f.geometry.attributes.position.count/3,749);
 assert.equal(d.geometry.attributes.position.count/3,2005);assert.throws(()=>make('keeper'),TypeError);
 for(const [g,h,id]of [[f,rangeAuthority.front.scaleM,1],[r,rangeAuthority.rear.scaleM,2]]){
  assert.equal(g.mesh.parent,null);assert.equal(g.mesh.children.length,0);assert.equal(g.mesh.position.lengthSq(),0);
  assert.equal(g.geometry.boundingBox.min.y,0);mag(g.geometry.boundingBox.max.y,h,.04);
  assert(at(g,'rangeOwner').array.every(x=>x===id));
  assert(!g.material.transparent&&g.material.depthWrite);
  assert.deepEqual(Object.keys(g.material.uniforms).sort(),['rangeProof','rangeSun']);
  assert.equal(g.material.uniforms.rangeProof.value,0);
 }
 const sea=makeRangeStudioFloor();assert.equal(sea.attributes.position.count,6);assert(sea.attributes.rangeOwner.array.every(x=>x===0));sea.dispose();
 for(const [o,offset,start] of [[f,composition.front,0],[r,composition.rear,at(f,'position').count]]){
  const raw0=at(o,'grainPoint'),raw1=at(d,'position'),raw2=at(d,'grainPoint');
  for(let i=0;i<raw0.count;i++)for(let j=0;j<3;j++){
   assert.equal(raw0.array[i*3+j],raw2.array[(start+i)*3+j]);
   mag(raw1.array[(start+i)*3+j],raw0.array[i*3+j]+offset[j],1e-6);
  }
 }
});

test('every packed face has nonzero area, agrees with its normal and belongs to exactly one modeled owner/paint',()=>{
 for(const o of [f,r,d]){
  const a=at(o,'position'),n=at(o,'normal'),p=at(o,'paintRole'),own=at(o,'rangeOwner');
  assert(a.array.every(Number.isFinite)&&n.array.every(Number.isFinite));
  for(let i=0;i<a.count;i+=3){
   const t=vec(a,i+1).sub(vec(a,i)).cross(vec(a,i+2).sub(vec(a,i)));
   assert(t.length()>1e-6,`tiny packed face ${i}`);
   t.normalize();
   for(let j=0;j<3;j++){
    assert.equal(p.getX(i+j),p.getX(i));assert.equal(own.getX(i+j),own.getX(i));
    const q=vec(n,i+j);mag(q.length(),1,2e-7);assert(t.dot(q)>.53);
   }
  }
 }
});

test('front cut-in cross gable really replaces the lower roof; opposite wall is conservatively blank',()=>{
 const q=hit(f,[1.81,8,-.72],[0,-1,0]);
 assert(q.length>=1);assert.equal(role(f,q[0]),rangePaint.roof);
 mag(q[0].point.y,2.523+.67*.697);
 const old=3.824-(3.824-2.523)/2.085*1.81;
 assert(!q.some(p=>role(f,p)===rangePaint.roof&&Math.abs(p.point.y-old)<.01));
 const y=1.82,t=(y-.25)/(2.54-.25),d=2.075+(1.901-2.075)*t;
 const side=hit(f,[12,y,-.31*d],[ -1,0,0])[0];
 assert(side&&role(f,side)===rangePaint.glass);
 const opp=hit(f,[-12,y,-.31*d],[1,0,0])[0];
 assert(opp&&role(f,opp)===rangePaint.wood);
 assert(opp.point.x<0&&side.point.x>0);
});

test('rear windows are true set-back, unequal and not transplanted to an unseen side',()=>{
 const a=hit(r,[-.14,7.88,10],[0,0,-1])[0],b=hit(r,[10,7.86,-.15],[-1,0,0])[0];
 const c=hit(r,[.39,7.86,-10],[0,0,1])[0],bW=hit(r,[10,7.86,-.63],[-1,0,0])[0];
 assert(a&&b&&c&&bW);
 assert.equal(role(r,a),rangePaint.glass);assert.equal(role(r,b),rangePaint.glass);mag(a.point.z,1.008-.102);
 mag(b.point.x,1.008-.102);assert.equal(role(r,c),rangePaint.whiteFrame);assert.equal(role(r,bW),rangePaint.whiteFrame);
 const below=hit(r,[.15,1.76,10],[0,0,-1])[0];assert(below&&role(r,below)===rangePaint.glass);
});

test('gallery deck, red posts and underlying braces are physically seated in the generated part',()=>{
 const p=at(r,'position'),col=at(r,'paintRole');
 const atFace=(y,z)=>Array.from({length:p.count},(_,i)=>i).some(i=>
  col.getX(i)===rangePaint.deck&&Math.abs(p.getY(i)-y)<2e-6&&Math.abs(p.getZ(i)-z)<2e-6);
 assert(atFace(5.846,1.722)&&atFace(5.846,1.070));
 // Every bracket has the authored buried local Y≈5.011 heel and an upper cap around the deck underside.
 const buckets={lo:0,hi:0};
 for(let i=0;i<p.count;i++)if(col.getX(i)===rangePaint.red){
  const a=Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i))),y=p.getY(i);
  if(y>4.93&&y<5.096&&a>1.145&&a<1.36)buckets.lo++;
  if(y>5.66&&y<5.795&&a>1.54&&a<1.74)buckets.hi++;
 }
 assert(buckets.lo>=64&&buckets.hi>=64);
});

test('locked physical/native 4× cameras, original device masks, exact prior positions through material polish',()=>{
 const q=read('studio/receipt.json'),p=read('FIRST-LIGHT-RECEIPT.json');
 assert.deepEqual(q.frame,[1200,760]);assert.equal(q.r187,'187');
 assert.equal(q.sampleCount,4);assert.equal(q.modelDraws,1);assert.equal(q.artTextureCount,0);
 assert.deepEqual(q.actualSubmissionDigests,p.actualSubmissionDigests);
 assert.equal(q.planSHA,p.planSHA);assert.equal(q.planSHA,sha(from('CAMERA-REGISTER.json')));
 assert.notEqual(q.shaderSHA.fragment,p.shaderSHA.fragment);
 for(const [name,value]of Object.entries(d.geometry.attributes))assert.equal(sha(dat(value.array)),q.actualSubmissionDigests.subject[name]);
 for(const [i,v]of q.views.entries()){
  assert(v.exactColorRepeat&&v.actualFrontPixels>800&&v.actualRearPixels>1400);
  if(i>=2){assert(v.view.physicalFlightScale&&v.view.rangeM>120&&v.view.rangeM<140);}
  assert.deepEqual(v.markerFiles,p.views[i].markerFiles);
  if(i>=2)assert.equal(v.imageSHA256,sha(from('studio/'+v.image)));
  assert.equal(v.oneToOneCropSHA256,sha(from('studio/'+v.oneToOneCrop)));
  for(const z of v.markerFiles)assert.equal(z.sha,sha(from('studio/'+z.file)));
 }
 f.dispose();r.dispose();d.dispose();d.dispose();
});

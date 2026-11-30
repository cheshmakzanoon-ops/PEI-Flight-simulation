import assert from 'node:assert/strict';
import test from 'node:test';
import {ordinaryWallMesh as mesh} from './wall-mesh.ts';
import {ordinaryFacadePlan as plan} from '../facade-plan.ts';
const wall={leftXZ:[0,0],rightXZ:[7.2,5.4],toeL:1.2,toeR:1.54,eaveL:7.12,eaveR:7.51,outward:1};
const eligible={mapped:true,outwardCosine:.91,distanceM:12};
const openings=plan({widthM:9,eaveM:5.51,key:677311,frontage:eligible}).openings;
test('true plane retained and recess construction never protrudes or adds physics',()=>{
 assert(openings.length>1);
 for(const outward of [1,-1]){
  const r=mesh({wall:{...wall,outward},openings});assert(r);
  assert(Math.abs(r.originalAreaM2-r.outerAreaM2-r.apertureAreaM2)<1e-8);
  const [nx,_,nz]=r.unitOutward;
  const signed=p=>p[0]*nx+p[2]*nz;
  let far=0;
  for(const {role,position:a,normal:n}of r.roles){
   assert.equal(n.length,a.length);
   for(let i=0;i<n.length;i+=3)assert(Math.abs(Math.hypot(...n.subarray(i,i+3))-1)<1e-7);
   for(let i=0;i<a.length;i+=9){
    const pts=[a.slice(i,i+3),a.slice(i+3,i+6),a.slice(i+6,i+9)];assert(pts.every(p=>signed(p)<1e-6));
    far=Math.max(far,...pts.map(p=>-signed(p)));
    if(role==='skin')assert(pts.every(p=>Math.abs(signed(p))<1e-6));
    if(role==='sash'||role==='door')assert(pts.every(p=>signed(p)<-.059));
   }
  }
  assert(far>.059&&far<.141);
 }
});
test('foreign or out-of-bounds old shape and an overlapping hole fail without an exterior cut',()=>{
 assert.equal(mesh({wall,openings:[...openings,{...openings[0]}]}),undefined);
 assert.equal(mesh({wall,openings:openings.map(x=>({...x,recessM:.5}))}),undefined);
 assert.equal(mesh({wall:{...wall,eaveR:2},openings}),undefined);
 assert.equal(mesh({wall,openings:openings.map(x=>({...x,top:12}))}),undefined);
});

import {test} from 'node:test';
import {ok,equal} from 'node:assert/strict';
import {terrainLookout} from './lookout-view.ts';
const base={x:-33761.32,y:94.7,z:6525.3,heading:.42};
const ground=(_x,_z)=>28;
test('all attitudes allowed by a conservative sphere clear the whole native camera halfspace',()=>{
 for(const side of ['port','starboard'])for(const aspect of [.48,.7,1,1.58,1.77,3.0])
 for(const heading of Array.from({length:32},(_,i)=>i*Math.PI/16))for(const radius of [4,8,15,28]){
  const airframe={...base,heading},hit=terrainLookout({airframe,side,aspect,radius,groundAt:ground});ok(hit);
  const c=[airframe.x,airframe.y,airframe.z].map((v,i)=>v-hit.eye[i]);
  const front=c.reduce((s,v,i)=>s+v*hit.unit[i],radius);
  ok(front<=-2.2);
  ok(hit.eye[1]>=28.65&&hit.target[1]<hit.eye[1]);
 }
});
test('cliff floor correction still preserves both physical clearances or fails without moving the plane',()=>{
 const p={airframe:base,side:'port',aspect:1.5,radius:8,groundAt:()=>122};
 const r=terrainLookout(p);ok(r);ok(r.eye[1]>=122.65);ok(r.airframeBackPlaneMargin>=2.2);
 equal(terrainLookout({...p,groundAt:()=>430}),undefined);
 equal(terrainLookout({...p,groundAt:()=>NaN}),undefined);
 equal(terrainLookout({...p,side:'other'}),undefined);
 equal(terrainLookout({...p,radius:999}),undefined);
});

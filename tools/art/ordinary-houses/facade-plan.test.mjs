import assert from 'node:assert/strict';
import test from 'node:test';
import {ordinaryFacadePlan as f} from './facade-plan.ts';
const road={mapped:true,distanceM:13,outwardCosine:.82};
test('massive dimensional sweep preserves physical wall margins and robust door restrictions',()=>{
 let total=0,doors=0;
 for(let j=0;j<12000;j++){
  const w=2.25+(j%130)*.18,h=2.8+(j%79)*.10,key=j*945325;
  const front=j%2===0, q=f({widthM:w,eaveM:h,key,frontage:front?road:undefined});
  assert(q);assert.equal(q.front,front);assert.deepEqual(q,f({widthM:w,eaveM:h,key,frontage:front?road:undefined}));
  for(const [i,u]of q.openings.entries()){
   assert(u.left>=.48&&u.right<=w-.48&&u.right-u.left>=.46);
   assert(u.bottom>=q.baseM&&u.top<=h-.4&&u.top-u.bottom>=.43);
   assert(u.recessM>=.06&&u.recessM<=.14);
   for(const v of q.openings.slice(i+1))assert(u.right+.189<=v.left||v.right+.189<=u.left||u.top+.169<=v.bottom||v.top+.169<=u.bottom);
   if(u.role==='panel-door'){assert(front&&w>4.4);doors++;}
   total++;
  }
 }
 assert(total>26000&&doors>5000);
});
test('unknown or sideways map edges cannot infer a door',()=>{
 const common={widthM:8.6,eaveM:4.8,key:1066};
 for(const frontage of [undefined,{...road,mapped:false},{...road,distanceM:0},{...road,distanceM:32},
  {...road,outwardCosine:.34},{...road,outwardCosine:NaN}]){
  const x=f({...common,frontage});assert(x&&!x.front);assert(x.openings.every(r=>r.role!=='panel-door'));
 }
 assert.equal(f({...common,frontage:road}).openings.filter(r=>r.role==='panel-door').length,1);
});
test('near equal walls still get structural variety without spamming wide panes',()=>{
 const q=Array.from({length:500},(_,key)=>f({widthM:9.2,eaveM:6.85,key:key*817711,frontage:road}));
 assert.equal(new Set(q.map(x=>x.skin)).size,4);
 assert(new Set(q.map(x=>JSON.stringify(x.openings))).size>=450);
 assert(q.every(x=>x.floors===2&&x.openings.filter(o=>o.role==='panel-door').length===1));
});

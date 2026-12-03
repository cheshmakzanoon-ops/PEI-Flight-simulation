import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ST_MARYS_COURT} from '../src/render/st-marys-hardstand/court.seed.ts';
import {Terrain} from '../src/sim/terrain.ts';
import {parkingGeometry,seatParking} from '../src/render/parking-surfaces.ts';
const lot=ST_MARYS_COURT;
const terrain=new Terrain({width:2,height:2,bounds:[-64.47,45.94,-61.93,47.1]},new Int16Array([10,10,10,10]));
test('the mapped parking core stays inside its bounds and fades at the edge',()=>{
 assert.equal(lot.id,'70,15');assert.equal(lot.lots.length,1);
 const [style,core,rim]=lot.lots[0];assert.equal(style,5);
 assert.equal(core.length,1);assert.equal(rim.length,1);assert.equal(rim[0].length,2);
 assert.deepEqual(new Set(rim[0][0].map(q=>q[2])),new Set([0]));
 assert.deepEqual(new Set(rim[0][1].map(q=>q[2])),new Set([255]));
 const mesh=parkingGeometry(lot,terrain,()=>true);
 const old=(x:number,z:number)=>10+.01*x-.01*z;
 seatParking(mesh,lot,old);
 try{
  const p=mesh.geometry.getAttribute('position'),L=mesh.geometry.getAttribute('parkLayer');
  assert(p.count>=12&&p.count<8000&&p.count===L.count&&p.count%3===0);
  const [x0,z0,x1,z1]=lot.box;
  for(let i=0;i<p.count;i++){
   const x=lot.ox+p.getX(i),z=lot.oz+p.getZ(i);
   assert(x>=x0-.002&&x<=x1+.002&&z>=z0-.002&&z<=z1+.002);
   assert(L.getX(i)===5&&L.getY(i)>=0&&L.getY(i)<=1);
   const Dy=p.getY(i)-old(x,z);assert(Dy>=.016&&Dy<=.041);
  }
 }finally{mesh.geometry.dispose();}
});
test('water or an incompatible inland donor produces no private court triangles',()=>{
 for(const q of [parkingGeometry(lot,terrain,()=>false),parkingGeometry(lot,terrain,()=>true,()=>true)]){
  try{assert.equal(q.geometry.getAttribute('position').count,0);}
  finally{q.geometry.dispose();}
 }
});

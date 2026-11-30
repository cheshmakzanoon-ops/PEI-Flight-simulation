import assert from 'node:assert/strict';
import {test} from 'node:test';
import {originalRoadBevel as bevel} from './bevel.ts';
const f=Math.fround;
const edge=(outer,side=1,y=44,c=[0,0])=>({center:c,outer,side,endY:y});
test('positive Y winding and zero changes to input edges; mirror obeys signed road coordinate',()=>{
 for(const dir of [-1,1]){
  const a=edge([0,4*dir],dir),b=edge([4,0],dir);
  const g=bevel(a,b);
  assert.equal(g.area,8);
  const P=g.positions;
  assert.equal((P[5]-P[2])*(P[6]-P[0])-(P[3]-P[0])*(P[8]-P[2]),16);
  assert.deepEqual([...g.roadSurface],[0,64,dir*127,64,dir*127,64]);
  const pts=[[P[3],P[5]],[P[6],P[8]]];
  assert.ok(pts.some(c=>c.join()===a.outer.join())&&pts.some(c=>c.join()===b.outer.join()));
 }
});
test('do not add paving over elevation disagreements, drifted local edges or a sub-threshold corner',()=>{
 assert.equal(bevel(edge([0,4]),edge([4,0],1,45)),undefined);
 assert.equal(bevel(edge([0,4]),edge([4,0],-1)),undefined);
 assert.equal(bevel(edge([0,4]),edge([4,0],1,44,[f(.0001),0])),undefined);
 assert.equal(bevel(edge([0,4]),edge([f(.001),4])),undefined);
 assert.equal(bevel(edge([0,4]),edge([5,0])),undefined);
 assert.equal(bevel(edge([0,4],1,NaN),edge([4,0],1,NaN)),undefined);
 assert.equal(bevel(edge([0,4],1,44,[-3001,0]),edge([4,0],1,44,[-3001,0])),undefined);
 assert.equal(bevel(edge([0,4],1,44.2),edge([4,0],1,44.2)),undefined);
});

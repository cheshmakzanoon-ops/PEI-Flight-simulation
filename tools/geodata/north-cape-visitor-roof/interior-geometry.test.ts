import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {northCapeVisitorSurveyReference} from './interior-geometry.ts';
import measured from './interior-support.json' with {type:'json'};
import validation from './held-evaluation.json' with {type:'json'};

test('held data certify only the narrow eight fitted support regions',()=>{
 assert.equal(validation.accepted,8);
 assert.equal(validation.allTested,8);
 assert.equal(validation.authorPlaneSHA256,measured.sourceFitSHA256);
 assert.ok(validation.planes.every(q=>q.held>=12&&q.heldCells>=4&&q.p90<=.25&&q.p90<=q.p90OldNumericFlatY/2&&q.p90<q.bestAnyFlat90M*.25));
 assert.equal(measured.verticalSceneOffset,null);
 assert.deepEqual(new Set(measured.rings.map(r=>r.region)),new Set(validation.planes.map(v=>v.name)));
 assert.equal(new Set(measured.rings.map(r=>r.cell.join(','))).size,measured.rings.length);
});
test('reference mesh stays in measured cells, produces only finite upward faces, and does not fill the roof',()=>{
 const {geometry:g,supportAreaM2}=northCapeVisitorSurveyReference(),p=g.getAttribute('position'),i=g.getIndex()!;
 assert.ok(g.boundingBox&&g.boundingSphere);
 assert.equal(p.count,measured.rings.reduce((sum,r)=>sum+r.xyz.length,0));
 let j=0;
 for(const {cell,xyz} of measured.rings)for(let a=0;a<xyz.length;a++,j++){
  const x=p.getX(j),y=p.getY(j),z=-p.getZ(j);
  assert.ok(x>=cell[0]&&x<=cell[0]+1&&z>=cell[1]&&z<=cell[1]+1&&Number.isFinite(y));
 }
 const A=new Vector3(),B=new Vector3(),C=new Vector3();let area=0;
 for(let j=0;j<i.count;j+=3){
  A.fromBufferAttribute(p,i.getX(j));B.fromBufferAttribute(p,i.getX(j+1)).sub(A);C.fromBufferAttribute(p,i.getX(j+2)).sub(A);
  const a=B.cross(C).y*.5;assert.ok(Number.isFinite(a)&&a>0);area+=a;
 }
 assert.ok(Math.abs(area-supportAreaM2)<.01&&supportAreaM2>60&&supportAreaM2<300);
 g.dispose();
});

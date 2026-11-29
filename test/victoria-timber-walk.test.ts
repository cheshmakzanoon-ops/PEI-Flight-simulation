import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {victoriaTimberWalk,WALK} from '../src/render/victoria-light/timber-walk.ts';

test('the observed timber path is locally dry-seated and has outward faces',()=>{
 const sample=(t:number,u:number)=>.0019*t+.00073*u;
 const obj=victoriaTimberWalk(sample)!;
 assert.equal(obj.material.transparent,false);
 const g=obj.geometry,n=g.getAttribute('normal'),p=g.getAttribute('position'),t=g.getAttribute('timberCoord'),ix=g.index!;
 assert.equal(ix.count/3,420);
 let interior=0,ramp=0;
 for(let i=0;i<p.count;i++){
  const x=-p.getX(i),z=p.getZ(i),relative=p.getY(i)-sample(x,z);
  assert.ok(x>=WALK.start-1e-6&&x<=WALK.end+1e-6);
  assert.ok(Math.abs(z)<=WALK.hallHalf+WALK.edge+1e-6);
  assert.ok(relative>=-.075001&&relative<=.115001);
  if(t.getZ(i)===0&&x<WALK.end-.43){assert.ok(relative>.0449);interior++;}
  if(t.getZ(i)===0&&Math.abs(x-WALK.end)<1e-6){assert.ok(relative<-.0339);ramp++;}
  assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<2e-6);
 }
 assert.ok(interior>200&&ramp>0);
 for(let i=0;i<ix.count;i+=3){
  const pt=(k:number)=>new T.Vector3().fromBufferAttribute(p,ix.getX(i+k));
  const a=pt(0),normal=pt(1).sub(a).cross(pt(2).sub(a)),k=ix.getX(i);
  assert.ok(normal.length()>1e-6);
  const role=t.getZ(k);
  assert.ok(role<2?normal.y>0:Math.sign(normal.z)===Math.sign(p.getZ(k)));
 }
 g.dispose();obj.material.dispose();
});
test('unknown grades, steep crossfall and broken longitudinal seats have no mesh',()=>{
 assert.equal(victoriaTimberWalk(()=>NaN),undefined);
 assert.equal(victoriaTimberWalk((_,u)=>.13*u),undefined);
 assert.equal(victoriaTimberWalk(t=>t<4?-.1:.1),undefined);
 assert.equal(victoriaTimberWalk(()=>1),undefined);
});

test('a missing deck ground owner does not remove the independently qualified lighthouse',async()=>{
 const {victoriaMuseum}=await import('../src/render/victoria-light/mount.ts');
 const {buildVictoriaExterior}=await import('../src/render/victoria-light/exterior.ts');
 const {project}=await import('../src/sim/geo.ts');
 const origin=project(-63.488801871,46.214155380),tile=new T.PlaneGeometry();
 let walkPresent=false;
 const model=victoriaMuseum(new T.Scene(),{
  terrain:{isLand:()=>true},
  cover:{legacyDistance:()=>17},
  rollingCanopyOwner:(b:readonly number[])=>b[0]<origin.x-5&&!walkPresent?undefined:{key:'12-16',geometry:tile},
  visualGroundHeight:()=>2.009
 } as never,async()=>buildVictoriaExterior);
 const eye={x:origin.x+80,y:63,z:origin.z+60};
 model.update(eye,true);await Promise.resolve();model.update(eye,true);
 assert.equal(model.state.mounted,true);
 const name='Victoria Seaport Museum · timber approach';
 assert.equal(model.object!.getObjectByName(name),undefined);
 walkPresent=true;model.update(eye,false);model.update(eye,true);
 assert.ok(model.object!.getObjectByName(name));
 model.update(eye,false);tile.dispose();
});

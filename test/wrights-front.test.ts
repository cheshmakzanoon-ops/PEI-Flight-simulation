import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createWrightsFrontTower} from '../src/render/wrights-front-art.ts';
import {wrightsFront,WRIGHTS_FRONT_SITE} from '../src/render/wrights-front-seat.ts';
import {project} from '../src/sim/geo.ts';

test('Wrights is its own short tower with roof, narrow eave and capped smoke head, not another 10m lighthouse',()=>{
 for(const [near,count] of [[true,220],[false,108]] as const){
  const m=createWrightsFrontTower(near),g=m.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal');
  assert.equal(m.material.transparent,false);
  assert.equal(p.count/3,count);
  assert.ok(Math.abs(g.boundingBox!.max.y-3.6905)<2e-6);
  assert.ok(Math.abs(g.boundingBox!.min.y+.22)<2e-6);
  assert.ok(Math.abs(g.boundingBox!.max.x-1.205)<2e-6);
  for(let i=0;i<p.count;i+=3){
   const P=(j:number)=>new T.Vector3().fromBufferAttribute(p,i+j);
   const a=P(0),a1=P(1).sub(a),a2=P(2).sub(a),cross=a1.cross(a2);
   const outward=new T.Vector3().fromBufferAttribute(n,i);
   assert.ok(cross.length()>1e-8&&Math.abs(outward.length()-1)<2e-6&&outward.dot(cross)>0);
  }
  assert.equal(m.castShadow,false);assert.equal(m.material.map,null);
  g.dispose();m.material.dispose();
 }
});
test('Paul’s Bluff art requires its actual local dry geometry, vacated building owner, and only loads near flight',async()=>{
 const tile=new T.PlaneGeometry(), scene=new T.Scene();
 const eye=project(WRIGHTS_FRONT_SITE.lon,WRIGHTS_FRONT_SITE.lat);
 const p={...eye,y:42};let loads=0,land=true,key='12-16',ground=2.039;
 const w={
  terrain:{isLand:()=>land},cover:{legacyDistance:()=>22},
  rollingCanopyOwner:()=>({key,geometry:tile}),visualGroundHeight:()=>ground
 } as never;
 const art=wrightsFront(scene,w,async()=>{loads++;return createWrightsFrontTower;});
 art.update(p,false);art.update({...p,z:p.z+1400},true);assert.equal(loads,0);
 land=false;art.update(p,true);assert.equal(loads,0);
 land=true;key='12-17';art.update(p,true);assert.equal(loads,0);
 key='12-16';ground=2.9;art.update(p,true);assert.equal(loads,0);
 ground=2.039;art.update(p,true);
 await Promise.resolve();art.update(p,true);
 assert.equal(loads,1);assert.equal(art.state.mounted,true);
 assert.equal(art.object!.parent,scene);assert.equal(art.object!.position.y,2.039);
 art.update(p,false);assert.equal(art.object!.parent,null);
 art.update({...p,x:NaN},true);assert.equal(art.object!.parent,null);
});

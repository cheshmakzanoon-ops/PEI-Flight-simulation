import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {landmarkGroundShadow,landmarkPenumbra,projectedLandmarkSilhouette} from '../src/render/landmark-sun-shadow.ts';
import {wrightsFront,WRIGHTS_FRONT_SITE} from '../src/render/wrights-front-seat.ts';
import {createWrightsFrontTower} from '../src/render/wrights-front-art.ts';
import {project} from '../src/sim/geo.ts';
const sun=new T.Vector3(-.60,.74,-.31).normalize(),flat={height:0,xSlope:0,zSlope:0};
const near=(x:number,y:number,tol=2e-6)=>assert.ok(Math.abs(x-y)<tol,`${x} != ${y}`);

test('sun projection uses actual emitted vertices and a complete soft perimeter on the plane',()=>{
 const solid=new T.BoxGeometry(2,2,2).translate(0,1,0).toNonIndexed();
 const src=solid.getAttribute('position') as T.BufferAttribute;
 const hull=projectedLandmarkSilhouette(src,0,sun,flat);
 const x=hull.map(p=>p[0]),z=hull.map(p=>p[1]);
 near(Math.min(...x),-1);near(Math.min(...z),-1);
 near(Math.max(...x),1+2*.60/.74);near(Math.max(...z),1+2*.31/.74);
 const slope={height:2,xSlope:.01,zSlope:-.05};
 const projected=projectedLandmarkSilhouette(src,.5,sun,slope);
 const edge=landmarkPenumbra(projected,.11);
 assert.equal(edge.length,projected.length);
 const m=landmarkGroundShadow(projected,slope,.11)!;
 const g=m.geometry,pos=g.getAttribute('position'),weight=g.getAttribute('shadowCoverage'),ix=g.index!;
 assert.ok(m.material.transparent&&!m.material.depthWrite&&g.boundingSphere!.radius<5);
 assert.equal(ix.count/3,projected.length*3);
 for(let j=0;j<pos.count;j++){
  near(pos.getY(j),2+.01*pos.getX(j)-.05*pos.getZ(j)+.0068);
  assert.equal(weight.getX(j),Number(j<=projected.length));
 }
 for(let j=0;j<ix.count;j+=3){
  const v=(k:number)=>new T.Vector3().fromBufferAttribute(pos,ix.getX(j+k));
  const a=v(0),normal=v(1).sub(a).cross(v(2).sub(a));assert.ok(normal.y>0);
 }
 const tooLow=new T.Vector3(-0.99,.09,0).normalize();
 assert.deepEqual(projectedLandmarkSilhouette(src,0,tooLow,flat),[]);
 solid.dispose();g.dispose();m.material.dispose();
});

test('wrong terrain facet or sun preserves the visible tower without its projected cast',async()=>{
 const T0=project(-63.49679560590062,46.204465749774684),
  sw=project(-64.47,45.94),ne=project(-61.93,47.10),base=2.0412647637;
 const eye={...project(WRIGHTS_FRONT_SITE.lon,WRIGHTS_FRONT_SITE.lat),y:45};
 const tile=new T.PlaneGeometry();
 let light=sun.clone(),supported=true;
 const w={
  terrain:{isLand:()=>true,uv:(x:number,z:number)=>[(x-sw.x)/(ne.x-sw.x),(z-ne.z)/(sw.z-ne.z)]},
  cover:{legacyDistance:()=>22},
  rollingCanopyOwner:(b:readonly number[])=>!supported&&b[2]>T0.x+2?undefined:{key:'12-16',geometry:tile},
  visualGroundHeight:(x:number,z:number)=>base-.00787786657*(x-T0.x)-.05050144862*(z-T0.z),
  get sun(){return light}
 };
 async function launch(){
  const scene=new T.Scene(),a=wrightsFront(scene,w as never,async()=>createWrightsFrontTower);
  a.update(eye,true);await Promise.resolve();a.update(eye,true);return {a,scene};
 }
 const name='Wrights Front Range · sun cast';
 supported=false;
 const a=await launch();assert.ok(a.a.state.mounted&&!a.scene.getObjectByName(name));
 supported=true;light=new T.Vector3(-.8,.6,0);
 const b=await launch();assert.ok(b.a.state.mounted&&!b.scene.getObjectByName(name));
 light=sun.clone();
 const c=await launch();assert.ok(c.a.state.mounted&&c.scene.getObjectByName(name));
 light=new T.Vector3(-.8,.6,0);c.a.update(eye,true);assert.ok(c.a.state.mounted&&!c.scene.getObjectByName(name)!.visible);
 light=sun.clone();c.a.update(eye,true);assert.ok(c.scene.getObjectByName(name)!.visible);
 supported=false;c.a.update(eye,true);assert.ok(c.a.state.mounted&&!c.scene.getObjectByName(name)!.visible);
 c.a.update(eye,false);assert.ok(!c.a.state.mounted&&!c.scene.getObjectByName(name));
 tile.dispose();
});

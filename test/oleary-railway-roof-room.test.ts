import test from 'node:test';import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene} from 'three';
import {optionalRoofChild} from '../src/render/oleary-inboard/roof-finish/child.ts';
import {OlearyTwoExteriorSeat} from '../src/render/oleary-inboard/lifecycle.ts';
import {worldRoofGain,gainOnCurrentChase} from '../src/render/oleary-inboard/roof-finish/world-room.ts';
import {ROOM} from '../src/render/oleary-inboard/roof-finish/room-plan.generated.ts';
const tick=()=>new Promise(res=>setImmediate(res));
function deferred(){let resolve;const promise=new Promise(r0=>{resolve=r0;});return {resolve,promise};}
const rad=x=>x*Math.PI/180;
const [cx,cz]=ROOM.originXZ, [ax,az]=ROOM.travel, [lx,lz]=ROOM.across;
const azimuth=Math.atan2(...ROOM.viewYawXZ);
function eye(s,y=106.90,lateral=0,pitch=6.045,offsetYaw=0){
 const a=azimuth+rad(offsetYaw),b=rad(pitch);
 return {x:cx+s*ax+lateral*lx,y,z:cz+s*az+lateral*lz,fx:Math.sin(a)*Math.cos(b),fy:-Math.sin(b),fz:Math.cos(a)*Math.cos(b)};
}
test('world rail zero shoulders, exact native full gain, C2 monotone and off-profile collars',()=>{
 const values=Array.from({length:3001},(_,i)=>worldRoofGain(eye(-17+i*.021)));
 assert.equal(worldRoofGain(eye(-16.01)),0);assert.equal(worldRoofGain(eye(44.01)),0);
 assert.equal(worldRoofGain(eye(-12)),Math.fround((4/17)**3*(10+4/17*(6*4/17-15))));
 assert.equal(worldRoofGain(eye(2.2724003555875747)),1);assert.equal(worldRoofGain(eye(24.417360097346297)),1);
 let prev=0;
 for(let a=-16.01;a<=1.;a+=.021){const x=worldRoofGain(eye(a));assert(x>=prev);prev=x;}
 prev=1;
 for(let a=26.;a<=44.01;a+=.021){const x=worldRoofGain(eye(a));assert(x<=prev);prev=x;}
 assert(values.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
 assert(worldRoofGain(eye(6,106.9,.62))<1&&worldRoofGain(eye(6,106.9,.62))>0);
 assert.equal(worldRoofGain(eye(6,106.9,1.16)),0);assert.equal(worldRoofGain(eye(6,106.9,0,6.05,.236)),0);
 assert.equal(worldRoofGain(eye(6,107.34)),0);assert.equal(worldRoofGain(eye(6,106.9,0,5.86)),0);
 assert.equal(worldRoofGain({...eye(1),fy:NaN}),0);
 assert.equal(worldRoofGain(eye(106)),0);
});
test('read real normal r187 camera without mutation; new aspect, parent, roll, or unupdated pose remains old A',()=>{
 const p=eye(3.4),c=new PerspectiveCamera(53,1200/760,.08,350000);
 c.position.set(p.x,p.y,p.z);c.lookAt(p.x+p.fx*40,p.y+p.fy*40,p.z+p.fz*40);c.updateMatrixWorld();
 const before=[...c.matrixWorld.elements,...c.matrixWorldInverse.elements,...c.projectionMatrix.elements];
 assert.equal(gainOnCurrentChase(c),1);
 assert.deepEqual([...c.matrixWorld.elements,...c.matrixWorldInverse.elements,...c.projectionMatrix.elements],before);
 c.position.x+=.01;assert.equal(gainOnCurrentChase(c),0);c.updateMatrixWorld();assert.equal(gainOnCurrentChase(c),1);
 c.rotateZ(.01);c.updateMatrixWorld();assert.equal(gainOnCurrentChase(c),0);
 c.lookAt(c.position.x+p.fx*40,c.position.y+p.fy*40,c.position.z+p.fz*40);c.updateMatrixWorld();
 c.aspect=1208/760;c.updateProjectionMatrix();assert.equal(gainOnCurrentChase(c),0);
 c.aspect=1200/760;c.updateProjectionMatrix();new Scene().add(c);
 assert.equal(gainOnCurrentChase(c),0);
});
test('early actual Begin with already warm A retires only pending child and never latches it after',async()=>{
 const c=new AbortController(),child=optionalRoofChild(c.signal,()=>true),d=deferred();
 let disposed=0,started=0,aDisposed=0,body=0,stage='A';
 child.warm(()=>true,async()=>{started++;return d.promise;});
 const a=new OlearyTwoExteriorSeat(()=>true);
 a.warm({current:()=>true,prepare:async()=>({alive:()=>true,reserveChild:child.reserve,dispose(){aDisposed++;child.close();},
  draw(f,p){stage=child.forDraw(f)??'A';p();return true;}})},true);
 await tick();assert.ok(a.prepared);assert.equal(started,1);
 const f={},begin=a.begin(true,true,()=>true);assert.ok(begin?.(f));assert.equal(begin(f),false);
 d.resolve({value:'B',alive:()=>true,dispose(){disposed++;}});await tick();
 a.paint(f,true,()=>body++);assert.equal(stage,'A');assert.equal(body,1);assert.equal(aDisposed,0);assert.equal(disposed,1);
 assert.equal(a.active,true);a.reset();assert.equal(aDisposed,1);
});
test('one fresh child can bind the actual new F, never rebind old object or regain after loss',async()=>{
 const p=new AbortController(),c=optionalRoofChild(p.signal,()=>true);let disposed=0,prepared=0;
 assert(c.warm(()=>true,async()=>{prepared++;return {value:'B',alive:()=>true,dispose(){disposed++;}};}));
 assert.equal(prepared,0);await tick();assert.equal(c.state(),'ready');
 const f={},q=c.reserve();assert.ok(q?.(f));assert.equal(q(f),false);assert.equal(c.forDraw(f),'B');
 assert.equal(c.forDraw({}),undefined);assert.equal(disposed,1);
 assert.equal(c.forDraw(f),undefined);assert.equal(c.warm(()=>true,async()=>{throw Error('never reload')}),false);
 p.abort();assert.equal(disposed,1);
});
test('404, forbidden prep, and rejected trusted old Start leave optional unsubmitted',async()=>{
 const ch=optionalRoofChild(new AbortController().signal,()=>true);let loaded=0;
 assert.equal(ch.warm(()=>false,async()=>{loaded++;}),false);
 assert(ch.warm(()=>true,async()=>{loaded++;throw Error('404 optional ES module');}));await tick();
 assert.equal(loaded,1);assert.equal(ch.state(),'closed');assert.equal(ch.reserve(),undefined);
 const a=new OlearyTwoExteriorSeat(()=>true);let attempted=0;
 a.warm({current:()=>true,prepare:async()=>({alive:()=>true,draw(){throw Error('no dispatch')},dispose(){},reserveChild(){attempted++;return ()=>true}})},true);
 await tick();assert.equal(a.begin(false,true,()=>true),undefined);assert.equal(attempted,0);
});

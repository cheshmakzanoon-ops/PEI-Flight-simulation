import {test} from 'node:test';
import A from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {branchedCrown} from '../upstream/woodland-volume-geometry.ts';
import {normalizeFreshCrown} from '../upstream/bounded-crown.mts';
import {leafFragment} from '../upstream/stock-crown-program.ts';
import {literalTri,treeRay,shadeSite,sprig,type V} from '../src/physics.ts';
import {subtractDirect,oldResponseBlock,invACES,outACES} from '../src/albedo.ts';
const path=(f:string)=>new URL('../'+f,import.meta.url),hash=(p:ArrayBufferView)=>createHash('sha256').update(new Uint8Array(p.buffer,p.byteOffset,p.byteLength)).digest('hex');
test('all P/E/N/UV and original synthetic source surface records match the four already frozen templates',()=>{
 const metadata=JSON.parse(readFileSync(path('upstream/template-seal.json'),'utf8'));
 for(let i=0;i<4;i++){
  const a=branchedCrown(i);normalizeFreshCrown(a);
  const roles=[a.getAttribute('position').array,a.index!.array,a.getAttribute('normal').array,a.getAttribute('uv').array,a.getAttribute('branchDetail').array];
  roles.forEach((v,j)=>{A.equal(hash(v),metadata[i][j].sha);A.equal(v.byteLength,metadata[i][j].bytes)});
  a.dispose();
 }
});
test('exact actual signed pose/camera roster, original control role 11 remains forbidden',()=>{
 const a=readFileSync(path('EXACT-BASELINE.json')),d=JSON.parse(a.toString());
 A.equal(hash(a),'57fd3b9c9406351f85cbdd8bad41e486daa0f9403ab1bb83747be199375d3a1a');
 A.equal(d.frozen_roster.length,13);A.deepEqual(d.views.map(v=>v.admitted.map(p=>p.id)),[[2,3,5,6,8,10],[1,4,7,9,12,13]]);
 A.deepEqual(d.views.map(v=>v.rows),[45227,29556]);A.ok(d.views.every(v=>v.nativeOld.calls===151));
});
const leaf=(z:number,id=5,kind=1)=>literalTri([-1,-1,z],[1,-1,z],[0,1,z],[0,.63,0,.63,0,.63],id,kind,.5);
const blocker=(role:number)=>literalTri([-1,2,-2],[1,2,-2],[0,2,0],[0,.63,0,.63,0,.63],role,1,.5);
const testRay=(a:ReturnType<typeof treeRay>,sun:V=[0,1,0])=>shadeSite(a,[0,0,-5],[0,0,1],5,sun);
test('known front leaf and separately seated forward-sun occluder, no procedural alpha invented',()=>{
 A.equal(sprig(0,.63,false,.5),1);
 A.deepEqual(testRay(treeRay([leaf(-1),blocker(6)])),{front:5,blocker:6,before:1,depth:2});
 A.equal(testRay(treeRay([leaf(+.5),blocker(6)])),undefined);
 A.equal(testRay(treeRay([leaf(-.14),blocker(6)])),undefined);
 A.equal(testRay(treeRay([leaf(-1),blocker(5)])),undefined);
 A.equal(testRay(treeRay([leaf(-1),blocker(6)]),[0,-1,0]),undefined);
 A.equal(testRay(treeRay([leaf(-2,4,0),leaf(-1),blocker(6)])),undefined);
});
test('fixed response may only remove original excess, exact source apart from single statement',()=>{
 A.equal(subtractDirect(.930,1),.930);A.equal(subtractDirect(1.05,0),1.05);
 A.ok(Math.abs(subtractDirect(1.084,1)-.95772)<1e-11);
 A.ok(subtractDirect(1.084,2)===subtractDirect(1.084,1));
 const f=oldResponseBlock('princeOldPureReady');
 A.equal(f.replace('\n response-=max(0.,response-.930)*.82*clamp(princeOldPureReady,0.,1.);',''),leafFragment);
 A.throws(()=>oldResponseBlock('bad;'));
 for(const x of [[64,85,46],[94,129,55],[135,181,91]]){
  const q=invACES(x);A.ok(q);A.deepEqual(outACES(q),x);
  A.ok(outACES(q.multiplyScalar(.95)).every((v,k)=>v<=x[k]+1));
 }
});
test('literal prelocked CPU screen correctly records insufficient coherent and per-root material coverage',()=>{
 const o=JSON.parse(readFileSync(path('DIRECTIONAL-RECESS-CPU.json'),'utf8'));
 A.equal(o.passesScreen,false);
 A.deepEqual(o.modes.map(v=>v.samePhysicalLobesInAllFive),[95,133]);
 A.deepEqual(o.modes.map(v=>v.rimFreeStrongAllFive),[8,19]);A.deepEqual(o.modes.map(v=>v.rootsAt96AllFive),[0,0]);
});

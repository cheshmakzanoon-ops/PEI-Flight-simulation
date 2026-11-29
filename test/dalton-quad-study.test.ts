import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import {makeQuadSurfaces} from '../tools/art/dalton-hall/quad/quad-ground.ts';
import {makeStudioApron} from '../tools/art/dalton-hall/quad/quad-context-apron.ts';
import {quadCanopy} from '../tools/art/dalton-hall/quad/quad-canopy.ts';
import {useQuadRelief} from '../tools/art/dalton-hall/quad/quad-relief.ts';
import {makeDaltonMaterials} from '../tools/art/dalton-hall/dalton-material.ts';

const studio='../tools/art/dalton-hall/quad/',pedestrian='../data/odbl/dalton-heritage-quad/';
const bytes=(relative:string)=>readFileSync(new URL(relative,import.meta.url));
const json=(relative:string)=>JSON.parse(bytes(relative).toString('utf8'));
const r=json(studio+'ground.json'),raw=bytes(studio+'ground.f32'),packet=json(pedestrian+'draped-walkway.json');
const input=new Float32Array(Uint8Array.from(raw).buffer);
const get=()=>makeQuadSurfaces(r,input,packet.geometry);
test('Heritage Quad pavers sit on the exact measured triangulation without closing any actual holes',()=>{
 assert.equal(createHash('sha256').update(raw).digest('hex'),r.dtmHash);
 assert.deepEqual(r.size,[95,88]);assert.equal(input.length,8360);
 assert.deepEqual(Object.keys(packet.widthsModelM).sort(),['1568338914','1568338915','1568692025','258637450']);
 assert.equal(json(pedestrian+'ways.json').license,'ODbL 1.0');
 const q=get(),a=q.path.geometry.getAttribute('position');
 assert.equal(a.count/3,1240);assert.equal(q.turf.geometry.index!.count/3,16356);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,250);
 const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3();
 let projected=0;
 for(let i=0;i<a.count;i+=3){
  X.fromBufferAttribute(a,i);Y.fromBufferAttribute(a,i+1);Z.fromBufferAttribute(a,i+2);
  projected+=Y.clone().sub(X).cross(Z.clone().sub(X)).y*.5;
  const p=X.clone().add(Y).add(Z).multiplyScalar(1/3);
  ray.ray.origin.set(p.x,85,p.z);const ground=ray.intersectObject(q.turf)[0];
  assert.ok(ground&&Math.abs(p.y-ground.point.y-.052)<.0001);
 }
 assert.ok(Math.abs(projected-packet.sourceUnionAreaM2)<.001);
});
test('unsurveyed context starts with the complete exact 362-word DTM edge',()=>{
 const q=get(),a=makeStudioApron(r,input,q.turf.material);
 const N=a.geometry.getAttribute('position'),P=q.turf.geometry.getAttribute('position');
 const [row,col]=r.size;
 const edge:number[]=[];
 for(let x=0;x<col-1;x++)edge.push(x);
 for(let y=0;y<row-1;y++)edge.push(y*col+col-1);
 for(let x=col-1;x>0;x--)edge.push((row-1)*col+x);
 for(let y=row-1;y>0;y--)edge.push(y*col);
 assert.equal(edge.length,362);assert.equal(a.geometry.index!.count/3,2896);
 for(const [i,k]of edge.entries()){
  assert.equal(N.getX(i),P.getX(k));assert.equal(N.getY(i),P.getY(k));assert.equal(N.getZ(i),P.getZ(k));
 }
 for(let i=N.count-edge.length;i<N.count;i++)assert.equal(N.getY(i),Math.fround(27.58));
});
test('interpreted canopy has seated future-facing branches and optional material relief',()=>{
 const scenario=json(studio+'canopy.json'),g=quadCanopy(scenario.peaks,new T.Texture());
 const core=g.getObjectByName('Continuous buttress and tapered trunks') as T.Mesh,
  members=g.getObjectByName('Connected canopy members') as T.InstancedMesh;
 const v=core.geometry.getAttribute('position'),m=new T.Matrix4(),base=new T.Vector3();
 assert.equal(members.count,68);
 for(let j=0;j<members.count;j++){
  const k=Math.floor(j/17),points:T.Vector3[]=[];
  members.getMatrixAt(j,m);base.set(0,-.5,0).applyMatrix4(m);
  for(let h=0;h<8;h++){
   const n=new T.Vector3();
   for(let r=0;r<12;r++)n.add(new T.Vector3().fromBufferAttribute(v,k*104+h*13+r));
   points.push(n.multiplyScalar(1/12));
  }
  const i=points.findIndex(p=>p.y>=base.y);assert.ok(i>0);
  const A=points[i-1],B=points[i];
  const p=A.clone().lerp(B,(base.y-A.y)/(B.y-A.y));
  assert.ok(Math.hypot(base.x-p.x,base.z-p.z)<.006);
 }
 const m0=makeDaltonMaterials(),m1=makeDaltonMaterials();useQuadRelief(m1);
 assert.ok(!m0.brick.customProgramCacheKey().includes('surface-depth'));
 assert.ok(m1.brick.customProgramCacheKey().includes('surface-depth'));
 const {vertexShader,fragmentShader}=T.ShaderLib.standard,s={vertexShader,fragmentShader,uniforms:{}};
 m1.brick.onBeforeCompile(s,undefined as never);
 assert.ok(s.fragmentShader.includes('quadFinishNormal(normal,dtMatGrad*faceDirection)'));
});

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import {emitDaltonSurveyBody} from '../tools/art/dalton-hall/dalton-geometry.ts';
import {daltonQuadDetails} from '../tools/art/dalton-hall/dalton-quad-detail.ts';
import {makeDaltonMaterials} from '../tools/art/dalton-hall/dalton-material.ts';

type XYZ=readonly [number,number,number];
type XZ=readonly [number,number];
type Data={origin:XZ;localXZ:XZ[];footingM:number[];absolutePlanes:XYZ[];heldWorld:XYZ[]};
const data:Data=JSON.parse(readFileSync(new URL('../tools/art/dalton-hall/study-data.json',import.meta.url),'utf8'));
const geometry=()=>emitDaltonSurveyBody({corners:data.localXZ.map(([x,z],i)=>({xz:{x,z},toe:data.footingM[i]})),planes:data.absolutePlanes});
const heldP90=(meshes:THREE.Object3D[])=>{
 const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0),0,100);
 for(const o of meshes)o.updateMatrixWorld();
 const scores=data.heldWorld.map(([x,z,y])=>{
  ray.ray.origin.set(x-data.origin[0],85,z-data.origin[1]);
  const hit=ray.intersectObjects(meshes)[0];
  assert.ok(hit);
  return Math.abs(hit.point.y-y);
 }).sort((a,b)=>a-b);
 assert.equal(scores.length,86);
 return (scores[76]+scores[77])*.5;
};
test('Dalton study: exact lower toes and closed measured footprint',()=>{
 const g=geometry(),pos=g.slate.getAttribute('position'),side=g.side.getAttribute('position');
 assert.equal(pos.count,219);
 assert.equal(side.count,210);
 const toes=new Set(Array.from({length:side.count},(_,i)=>[side.getX(i),side.getY(i),side.getZ(i)].join('/')));
 for(const [i,[x,z]] of data.localXZ.entries())assert.ok(toes.has([Math.fround(x),Math.fround(data.footingM[i]),Math.fround(z)].join('/')));
 let total=0;
 for(let i=0;i<pos.count;i+=3){
  const x=(j:number)=>pos.getX(i+j),z=(j:number)=>pos.getZ(i+j);
  const cross=(x(1)-x(0))*(z(2)-z(0))-(x(2)-x(0))*(z(1)-z(0));
  assert.ok(cross<0,'roof orientation must point up');total-=cross*.5;
 }
 const plan=Math.abs(data.localXZ.reduce((s,[x,z],i)=>{
  const [u,v]=data.localXZ[(i+1)%data.localXZ.length];return s+x*v-z*u;
 },0))*.5;
 assert.ok(Math.abs(plan-total)<.0002);
 assert.ok(heldP90([new THREE.Mesh(g.slate)])<.75);
});
test('Dalton study: open-data roof remains inside its error ceiling after architectural details',()=>{
 const g=geometry(),m=makeDaltonMaterials(),d=daltonQuadDetails(data.localXZ,data.absolutePlanes,data.footingM,m);
 assert.equal(d.children.length,5);
 let pictureTriangles=0;
 d.traverse(o=>{
  if(!(o instanceof THREE.Mesh))return;
  assert.ok(o.material instanceof THREE.MeshStandardMaterial);
  assert.equal(o.material.transparent,false);
  const p=o.geometry.getAttribute('position'),uv=o.geometry.getAttribute('uv');
  assert.ok(p&&uv&&p.count===uv.count);pictureTriangles+=(o.geometry.index?.count??p.count)/3;
 });
 assert.ok(pictureTriangles>4000&&pictureTriangles<6000);
 const p90=heldP90([new THREE.Mesh(g.slate,m.slate),d]);
 assert.ok(p90>.75&&p90<.87);
 for(const key of ['slate','brick'] as const){
  const {vertexShader,fragmentShader}=THREE.ShaderLib.standard;
  const shader={vertexShader,fragmentShader,uniforms:{}};
  m[key].onBeforeCompile(shader,undefined as never);
  assert.ok(shader.vertexShader.includes('dtUV=uv;'));
  assert.ok(shader.fragmentShader.includes('fwidth(dtUV)'));
 }
 assert.notEqual(m.slate.customProgramCacheKey(),m.brick.customProgramCacheKey());
});

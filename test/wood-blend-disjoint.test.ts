import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {aperturePlanes,disjointWoodBox,rigidWoodBlendDisjoint} from '../src/render/wood-blend-disjoint.ts';
const camera=new T.PerspectiveCamera(53,1200/760,.08,350000);
camera.updateMatrixWorld();
const active={left:-.22,right:-.14,bottom:-.20,top:-.07};
const g=new T.PlaneGeometry(1,1),m=new T.MeshBasicMaterial({transparent:true});
const mesh=new T.Mesh(g,m);
test('clip evidence refuses any unproved blended overlap, but admits a strictly disjoint original rigid draw',()=>{
 mesh.position.set(5,5,-10);mesh.updateMatrixWorld();
 assert(rigidWoodBlendDisjoint(mesh,g,m,camera,active));
 mesh.position.set(-1.41,-.7,-10);mesh.updateMatrixWorld();
 assert(!rigidWoodBlendDisjoint(mesh,g,m,camera,active));
 mesh.position.set(5,5,-10);mesh.updateMatrixWorld();
 mesh.onBeforeRender=()=>null;
 assert(!rigidWoodBlendDisjoint(mesh,g,m,camera,active));
 mesh.onBeforeRender=T.Object3D.prototype.onBeforeRender;
 m.onBeforeCompile=()=>null;
 assert(!rigidWoodBlendDisjoint(mesh,g,m,camera,active));
});
test('homogeneous box testing rejects partly clipped geometry whose support can still touch the aperture',()=>{
 const p=aperturePlanes(camera.projectionMatrix,active);
 assert(!disjointWoodBox(p,[-1.,-1.,-6.,1.,1.,.1]));
 assert(disjointWoodBox(p,[4.,4.,-11.,6.,6.,-9.]));
 assert(!disjointWoodBox(p,[0,0,0,NaN,9,9]));
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {Matrix4,PerspectiveCamera} from 'three';
import {waterShadowAperture as rect} from '../src/render/water-shadow-aperture.ts';
const out=(r?:{toArray:()=>number[]})=>r?.toArray();
test('clip the observed bounds and pad in device pixels',()=>{
 const m=new Matrix4().set(1,0,0,0,0,0,1,0,0,1,0,0,0,0,0,1);
 assert.deepEqual(out(rect([[-.4,-.2],[.3,-.2],[.3,.7],[-.4,.7]],0,m,100,100)),[26,36,43,53]);
 assert.equal(rect([[2,-.2],[3,-.2],[3,.7],[2,.7]],0,m,100,100),undefined);
 assert.deepEqual(out(rect([[-2,-2],[2,-2],[2,2],[-2,2]],0,m,100,100)),[0,0,100,100]);
 assert.equal(rect([[NaN,0],[1,0],[1,1],[0,1]],0,m,100,100),undefined);
});
test('clip a bridge footprint straddling the camera near plane without nonfinite scissor',()=>{
 const c=new PerspectiveCamera(72,1.5,.15,1000);c.position.set(0,2,5);c.lookAt(0,0,-3);c.updateMatrixWorld();
 const m=new Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
 const r=rect([[-2,-6],[2,-6],[2,10],[-2,10]],0,m,900,600);
 assert(r&&r.z>0&&r.w>0&&r.x>=0&&r.y>=0&&r.x+r.z<=900&&r.y+r.w<=600);
 assert.equal(rect([[-2,11],[2,11],[2,22],[-2,22]],0,m,900,600),undefined);
});

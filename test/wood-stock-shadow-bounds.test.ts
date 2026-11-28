import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {WoodStockShadowBounds} from '../src/render/wood-stock-shadow-bounds.ts';
const camera=new T.PerspectiveCamera(53,1200/760,.08,350000);camera.updateMatrixWorld();
const ap={left:-.22,right:-.14,bottom:-.2,top:-.07};
function fixture(){
 const base=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry(),{index}=base;
 g.setIndex(index);g.setAttribute('position',base.getAttribute('position'));
 const root=new T.InstancedBufferAttribute(new Float32Array([10,-2,-10,11,-2,-10]),3);
 const shape=new T.InstancedBufferAttribute(new Float32Array([1,.15,0,1,1,.15,0,1]),4);
 const hedge=new T.InstancedBufferAttribute(new Float32Array(8),4);
 g.setAttribute('stem',root);g.setAttribute('shape',shape);g.setAttribute('hedgeGround',hedge);g.instanceCount=2;
 return {g,root,shape,hedge,c:new WoodStockShadowBounds()};
}
test('conservative instanced CPU shadow raster scope rejects an overlap, and invalidates a stale upload',()=>{
 const {g,root,c}=fixture();
 assert(c.disjoint(g,camera,ap));
 root.setXYZ(0,-1.86,-1.16,-10.21);root.needsUpdate=true;
 assert(!c.disjoint(g,camera,ap));
 root.setX(0,NaN);root.needsUpdate=true;
 assert(!c.disjoint(g,camera,ap));
});
test('refuses mutated normalized attributes, unseen instances and non-physical sizes',()=>{
 const {g,shape,c}=fixture();
 assert(c.disjoint(g,camera,ap));g.instanceCount=3;assert(!c.disjoint(g,camera,ap));
 g.instanceCount=2;
 shape.setY(0,Infinity);shape.needsUpdate=true;assert(!c.disjoint(g,camera,ap));
 shape.setY(0,.15);shape.normalized=true;shape.needsUpdate=true;assert(!c.disjoint(g,camera,ap));
});

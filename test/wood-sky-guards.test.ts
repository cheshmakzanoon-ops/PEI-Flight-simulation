import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {woodSkyQueue} from '../src/render/wood-sky-owner-guards.ts';
function make(){
 const m=(opts,renderOrder=0)=>{
  const object=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial(opts));object.renderOrder=renderOrder;
  return {object,geometry:object.geometry,material:object.material,group:null};
 };
 const sky=m({depthTest:false,depthWrite:false},-10),underlay=m({depthTest:false,depthWrite:false,blending:T.NoBlending},-9);
 const ground=m({}),curtain=m({}),water=m({}),peer=m({});
 return [{sky,underlay,ground,curtain,water},[sky,underlay,peer,water,curtain,ground]];
}
test('only the real sky / new depth-free cell can lead ordinary opaque old rendering',()=>{
 const [roles,o]=make();
 const ok=opaque=>woodSkyQueue({opaque,transmissive:[],transparent:[]},roles);
 assert(ok(o));assert(!ok([o[1],o[0],...o.slice(2)]));assert(!ok([...o,o[3]]));assert(!ok(o.slice(0,-1)));
 assert(!woodSkyQueue({opaque:o,transmissive:[{}],transparent:[]},roles));
 roles.underlay.material.depthWrite=true;assert(!ok(o));roles.underlay.material.depthWrite=false;
 o[2].material.opacity=.99;assert(!ok(o));o[2].material.opacity=1;
 o[2].material.depthTest=false;assert(!ok(o));
});
test('putting an unrelated shader or group in the named owner slot is not accepted',()=>{
 const [roles,o]=make();const check=opaque=>woodSkyQueue({opaque,transmissive:[],transparent:[]},roles);
 assert(!check([...o.slice(0,-1),{...o.at(-1),group:{start:0,count:100}}]));
 assert(!check([...o.slice(0,-1),{...o.at(-1),material:new T.MeshStandardMaterial()}]));
 assert(!check([...o.slice(0,-1),{...o.at(-1),geometry:new T.BufferGeometry()}]));
});

test('pin ordinary sea, sky blending and all later transparent peers',()=>{
 const [roles,opaque]=make();
 const ok=(list=opaque,transparent=[],disjoint)=>woodSkyQueue({opaque:list,transmissive:[],transparent},roles,disjoint);
 assert(ok());assert(!ok(opaque.filter(q=>q!==roles.water)));
 assert(!ok(opaque,[opaque[2]]));assert(ok(opaque,[opaque[2]],q=>q===opaque[2]));
 roles.sky.material.blending=T.MultiplyBlending;assert(!ok());roles.sky.material.blending=T.NormalBlending;
 const cf=opaque[2].material;
 cf.blending=T.CustomBlending;cf.blendEquation=T.AddEquation;cf.blendSrc=T.OneFactor;cf.blendDst=T.ZeroFactor;
 cf.blendEquationAlpha=T.AddEquation;cf.blendSrcAlpha=T.ZeroFactor;cf.blendDstAlpha=T.OneFactor;
 assert(ok());
 cf.blendSrcAlpha=T.OneFactor;cf.blendDstAlpha=T.ZeroFactor;assert(!ok());
});

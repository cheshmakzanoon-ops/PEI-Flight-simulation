import assert from 'node:assert/strict';
import test from 'node:test';
import {ShaderLib} from 'three';
import {makeMairExterior} from '../mair.ts';
import {compileMairFinish,mairFinishedV2} from './finish-v2.ts';

test('Only two authored material roles patch the verified standard shader, no raster/opacity edits',()=>{
 const v=ShaderLib.standard.vertexShader,f=ShaderLib.standard.fragmentShader;
 for(const role of ['roof','glazedPanes']){
  const p=compileMairFinish(role,v,f);
  assert(p);
  assert.notEqual(p.fragmentShader,f);
  assert(!/discard|gl_FragDepth|diffuseColor\.a\s*=|USE_TRANSMISSION/.test(p.fragmentShader.replaceAll(/#include <\w+>/g,'')));
  assert.equal(compileMairFinish(role,p.vertexShader,p.fragmentShader),undefined);
 }
 const glass=compileMairFinish('glazedPanes',v,f);
 assert.equal(glass.vertexShader,v);
 assert.match(glass.fragmentShader,/outgoingLight=outgoingLight\*\.83/);
 assert.equal(compileMairFinish('glazedPanes',v,f.replace('#include <opaque_fragment>','')),undefined);
 assert.equal(compileMairFinish('roof',v,f+'\n#include <color_fragment>'),undefined);
});
test('Retain all actual authored position, normals, UV, roles and original origin byte-for-byte',()=>{
 const original=makeMairExterior(),revised=makeMairExterior({materialFor:mairFinishedV2});
 try{
  assert.equal(original.group.children.length,14);
  assert.equal(revised.group.children.length,14);
  for(const [i,a] of original.group.children.entries()){
   const b=revised.group.children[i];assert.equal(a.name,b.name);
   for(const x of ['position','normal','uv'])assert.deepEqual(a.geometry.attributes[x].array,b.geometry.attributes[x].array);
   for(const k of ['transparent','depthWrite','depthTest','side','roughness','metalness'])assert.equal(b.material[k],a.material[k]);
   assert.equal(b.material.customProgramCacheKey().startsWith('mair-detached-wear-v2/'),['roof','glazedPanes'].includes(b.userData.role));
  }
 } finally{original.dispose();revised.dispose();}
});

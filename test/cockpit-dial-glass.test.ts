import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {cockpitDialGlassGeometry,makeCockpitDialGlass,cockpitGlassDimensions} from '../src/render/cockpit-dial-glass.ts';
test('four convex covers seat behind the gauge rim without crossing a needle hub',()=>{
 const g=cockpitDialGlassGeometry();
 const p=g.getAttribute('position'), edge=cockpitGlassDimensions.rimZ;
 assert.equal(p.count,260);assert.equal(g.index?.count,1152);
 for(let c=0;c<4;c++){
  const init=c*65,C=(c-1.5)*.175;
  assert(p.getZ(init)>-1.169+0.002);
  for(let i=0;i<65;i++){
   assert(Math.hypot(p.getX(init+i)-C,p.getY(init+i)-.416)<.070);
   if(i>=33)assert(Math.abs(p.getZ(init+i)-edge)<1e-6);
  }
 }
 const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial());
 o.updateMatrixWorld(true);
 const cast=new THREE.Raycaster(),down=new THREE.Vector3(0,0,-1);
 let clear=Infinity;
 for(let dial=0;dial<4;dial++)for(let angle=0;angle<720;angle++)for(const radius of [0,.007,.025,.05,Math.hypot(.063,.0014)]){
  const a=angle*Math.PI/360,x=(dial-1.5)*.175+radius*Math.cos(a),y=.416+radius*Math.sin(a);
  cast.set(new THREE.Vector3(x,y,0),down);
  const z=cast.intersectObject(o,false)[0]?.point.z;
  assert(Number.isFinite(z));
  const nearestNeedle=radius<=.007?-1.169:-1.178;
  clear=Math.min(clear,z-nearestNeedle);
 }
 assert(clear>.00060);
});
test('the layer borrows the loaded sky and neither writes depth nor adds a shadow caster',()=>{
 const sky=new THREE.Texture(),m=makeCockpitDialGlass(sky);
 assert.equal(m.material.uniforms.dialSky.value,sky);
 assert.equal(m.material.depthWrite,false);assert.equal(m.material.depthTest,true);
 assert.equal(m.castShadow,false);assert.equal(m.receiveShadow,false);
 assert.equal(m.material.transparent,true);
 assert(m.material.fragmentShader.includes('min(.092,'));
 assert(m.material.vertexShader.includes('<logdepthbuf_pars_vertex>'));
 assert(m.material.vertexShader.includes('<logdepthbuf_vertex>'));
 assert(m.material.fragmentShader.includes('<logdepthbuf_pars_fragment>'));
 assert(m.material.fragmentShader.includes('<logdepthbuf_fragment>'));
 m.material.dispose();m.geometry.dispose();sky.dispose();
});
test('the real aircraft hides the covers outside Cockpit and never adds them to runway shadows',async()=>{
 const {createAircraft}=await import('../src/render/aircraft.ts');
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'document');
 const context=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)})},{
  get(target,key){return Reflect.get(target,key)??(()=>{});}
 });
 Object.defineProperty(globalThis,'document',{configurable:true,value:{
  createElement:(tag:string)=>{assert.equal(tag,'canvas');return {width:256,height:256,getContext:()=>context};}
 }});
 try{
  const aircraft=createAircraft(new THREE.Texture());
  const cover=aircraft.cockpit.getObjectByName('Survey cockpit instrument glass');
  assert(cover instanceof THREE.Mesh);
  assert(!aircraft.runwayCasters.includes(cover));
  aircraft.setInterior(false);assert.equal(aircraft.cockpit.visible,false);
  aircraft.setInterior(true);assert.equal(aircraft.cockpit.visible,true);
  aircraft.setInterior(false);assert.equal(aircraft.cockpit.visible,false);
 }finally{
  if(descriptor)Object.defineProperty(globalThis,'document',descriptor);
  else Reflect.deleteProperty(globalThis,'document');
 }
});
test('glazing exposes both real bezel planes in the shader and a local coordinate per vertex',()=>{
 const sky=new THREE.Texture(),m=makeCockpitDialGlass(sky),g=m.geometry;
 assert.equal(g.getAttribute('dialAperture').count,260);
 assert.equal(g.getAttribute('dialAperture').itemSize,2);
 const body=m.material.fragmentShader;
 assert.match(body,/-1\.189-glassSeat\.z/);
 assert.match(body,/-1\.177-glassSeat\.z/);
 assert.match(body,/smoothstep\(0\.,\.00115,\.0688-radius\)/);
 assert(m.material.vertexShader.includes('dot(eye,modelMatrix[2].xyz)'));
 for(let i=0;i<260;i++){
  const a=g.getAttribute('dialAperture');
  const h=Math.hypot(a.getX(i),a.getY(i));
  assert(h<=.069201);
 }
 m.geometry.dispose();m.material.dispose();sky.dispose();
});

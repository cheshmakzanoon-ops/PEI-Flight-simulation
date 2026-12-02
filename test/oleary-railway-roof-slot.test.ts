import test from 'node:test';import assert from 'node:assert/strict';
import {BufferGeometry,Mesh,PerspectiveCamera,Scene,ShaderMaterial} from 'three';
import {drawTwoExteriors} from '../src/render/oleary-inboard/sorted.ts';
import {ART} from '../src/render/oleary-inboard/asset.generated.ts';
function fixture(){
 const scene=new Scene(),c=new PerspectiveCamera(),s=new BufferGeometry(),g=new BufferGeometry(),
   naked=new ShaderMaterial(),A=new ShaderMaterial(),B=new ShaderMaterial(),a=new Mesh(s,naked),sorted=[];
 const r={renderLists:{get:(z,i)=>{assert.equal(z,scene);assert.equal(i,0);return{opaque:sorted,transparent:[],transmissive:[]};}}};
 for(const x of [a])scene.add(x);
 const peers=[new Mesh(),new Mesh()];peers.forEach(v=>scene.add(v));
 const calls=[], gain={value:0},extra={value:0};
 let err,throwsAt,putForeign;
 const direct=(cam,room,shape,mat,o,k)=>{
  calls.push({cam,room,shape,mat,o,k,originalGain:gain.value,roofGain:extra.value,range:shape.drawRange.count});
  if(o===throwsAt)throw err;
  if(o===a&&putForeign)Object.defineProperty(r,'renderBufferDirect',{value:putForeign,configurable:true,writable:true});
 };
 Object.defineProperty(r,'renderBufferDirect',{value:direct,configurable:true,writable:true,enumerable:false});
 const owned={geometry:g,ready:prefix=>a.geometry===(prefix?g:s)&&g.drawRange.count===(prefix?ART.oldIndexed:Infinity),
   matchesOriginal:(q,v)=>q===a&&v===s};
 let bodies=0;
 const run=(get,ok=()=>true)=>drawTwoExteriors({renderer:r,camera:c,scene},a,naked,{owned,material:A,gain,live:()=>true,roof:get},ok,()=>{
  bodies++;
  sorted.splice(0);sorted.push({geometry:a.geometry,material:a.material,object:a,group:null});
  r.renderBufferDirect(c,scene,peers[0].geometry,peers[0].material,peers[0],null);
  r.renderBufferDirect(c,scene,a.geometry,a.material,a,null);
  r.renderBufferDirect(c,scene,peers[1].geometry,peers[1].material,peers[1],null);
 });
 return {scene,c,s,g,A,B,a,r,direct,calls,gain,extra,run,choice:x=>({material:B,gain:extra,amount:x}),
  bodies:()=>bodies,throwA:e=>{err=e;throwsAt=a;},setForeign:v=>putForeign=v};
}
function accounted(h,material,roof){
 assert.deepEqual(h.calls.map(v=>v.o===h.a),'false,true,false'.split(',').map(v=>v==='true'));
 assert.equal(h.calls[1].shape,h.g);assert.equal(h.calls[1].mat,material);assert.equal(h.calls[1].range,Infinity);
 assert.equal(h.calls[1].originalGain,1);assert.equal(h.calls[1].roofGain,roof);
 assert.equal(h.a.geometry,h.s);assert.equal(h.g.drawRange.count,Infinity);assert.ok(h.gain.value===0&&h.extra.value===0);
 assert.equal(h.bodies(),1);
}
test('gain>0 only at same existing sorted Q, enclosing G/R each exact and only once',()=>{
 const h=fixture();const proto=Object.getOwnPropertyDescriptor(h.r,'renderBufferDirect');
 assert(h.run(()=>h.choice(.43)));accounted(h,h.B,.43);
 assert.deepEqual(Object.getOwnPropertyDescriptor(h.r,'renderBufferDirect'),proto);
});
test('absent/zero/unsupported/collision and thrown optional leaves warmly drawn A through same owner',()=>{
 for(const test of [()=>undefined,h=>h.choice(0),h=>h.choice(NaN),h=>({...h.choice(1),gain:h.gain}),
   ()=>{throw Error('failed isolated optional authority')}]){
  const h=fixture();assert(h.run(()=>test(h)));accounted(h,h.A,0);
 }
});
test('actual native foreign exception is thrown once, no fallback replay',()=>{
 const h=fixture(),bad=Error('never retry real draw');
 h.throwA(bad);
 assert.throws(()=>h.run(()=>h.choice(.53)),e=>e===bad);
 assert.equal(h.bodies(),1);assert.equal(h.calls.length,2);assert.equal(h.calls[1].mat,h.B);
 assert.equal(h.a.geometry,h.s);assert.equal(h.r.renderBufferDirect,h.direct);
 assert.equal(h.extra.value,0);assert.equal(h.gain.value,0);
});
test('foreign replacement descriptor never overwritten; already submitted B is not replayed',()=>{
 const h=fixture();let tail=0;
 const f=()=>tail++;
 h.setForeign(f);assert.equal(h.run(()=>h.choice(.51)),false);
 assert.equal(tail,1);assert.equal(h.bodies(),1);assert.equal(h.calls.length,2);assert.equal(h.calls[1].mat,h.B);
 assert.equal(h.r.renderBufferDirect,f);assert.equal(h.extra.value,0);assert.equal(h.a.geometry,h.s);
});

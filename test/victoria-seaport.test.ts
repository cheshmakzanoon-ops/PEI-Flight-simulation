import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import * as T from 'three';
import {buildVictoriaExterior} from '../src/render/victoria-light/exterior.ts';
import {victoriaMuseum,victoriaStandard,VICTORIA_LIGHT_SITE,victoriaAtlas} from '../src/render/victoria-light/mount.ts';
import {project} from '../src/sim/geo.ts';
const origin=project(-63.488801871,46.214155380),tile=new T.PlaneGeometry(),scene=new T.Scene();
const source='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d';
const digest='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9';
function fixture(){
 let geo:T.BufferGeometry|undefined=tile,stencil=2.076862;
 return {w:{terrain:{isLand:()=>true,meshElevation:()=>2.076862},cover:{sourceSha:'46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863',legacyDistance:()=>16.43},
  rollingCanopyOwner:()=>geo?{key:'12-16',geometry:geo}:undefined,visualGroundHeight:()=>stencil},
  reset(g?:T.BufferGeometry){geo=g;},height(y:number){stencil=y;}};
}
test('Victoria measures a single role-batched exterior; near and angular distance LODs have finite outward shading',()=>{
 for(const [detail,h,n] of [[true,'f05724de737fff6204975cdf07fa4b20c78407bfa686a4418d47b52ac2b05b6e',2026],[false,'4d419b65119fc7f717d985541373f4db4d10e7a0519bb15078cb09cd2718b8d5',169]]as const){
  const m=buildVictoriaExterior(detail),g=m.geometry,p=g.getAttribute('position'),normal=g.getAttribute('normal');
  assert.equal(m.material.transparent,false);assert.equal(p.count/3,n);assert.equal(createHash('sha256').update(new Uint8Array(p.array.buffer,p.array.byteOffset,p.array.byteLength)).digest('hex'),h);
  for(const a of Object.values(g.attributes)){assert.equal(a.count,p.count);assert(Array.from(a.array).every(Number.isFinite));}
  for(let i=0;i<p.count;i+=3){
   const P=(j:number)=>new T.Vector3().fromBufferAttribute(p,j),a=P(i),cross=P(i+1).sub(a).cross(P(i+2).sub(a));
   assert(cross.length()>1.e-7);for(let j=0;j<3;j++){const n=new T.Vector3().fromBufferAttribute(normal,i+j);assert(Math.abs(n.length()-1)<2.e-5&&n.dot(cross)>0);}
  }
  const spans=Object.values(m.userData.victoriaRoles) as number[][];assert.equal(spans[0][0],0);assert.equal(spans.at(-1)?.[1],p.count);assert(spans.every((r,i)=>r[1]>r[0]&&(!i||r[0]===spans[i-1][1])));
  g.dispose();m.material.dispose();
 }
});
test('only an ordinary supported virtual approach plus intact signed geography can request Victoria',()=>{
 const f=fixture(),w=f.w as never;
 assert(victoriaStandard(new URLSearchParams()));assert(victoriaStandard(new URLSearchParams('departure='+VICTORIA_LIGHT_SITE.id+'&scenery=standard')));
 for(const q of ['scenery=detail','stockVictoriaLight=1','surveyRelief=1','departure=x&departure=y'])assert(!victoriaStandard(new URLSearchParams(q)));
 assert(victoriaAtlas(w,source,digest));assert(!victoriaAtlas(w,source,'other'));assert(!victoriaAtlas(w,'different',digest));
});
test('one lazy scenery actor before range exit; no mutation of ground, buildings or neighbours',async()=>{
 const f=fixture();let requests=0;const m=victoriaMuseum(scene,f.w as never,async()=>{requests++;return buildVictoriaExterior;});
 const eye={x:origin.x+80,z:origin.z+60,y:61};m.update(eye,false);assert(!m.object);assert.equal(requests,0);
 m.update({...eye,x:eye.x+2000},true);assert.equal(requests,0);f.reset();m.update(eye,true);assert.equal(requests,0);
 f.reset(tile);m.update(eye,true);assert.equal(requests,1);await new Promise(r=>setTimeout(r,0));m.update(eye,true);
 assert.equal(m.state.mounted,true);const a=m.object!;assert.equal(a.parent,scene);assert.equal(a.children.length,3);assert.equal(a.position.y,2.076862);
 f.reset();m.update(eye,true);assert.equal(a.parent,null);f.reset(new T.PlaneGeometry());f.height(7.8);m.update(eye,true);assert.equal(a.parent,null);
 f.height(2.076862);m.update(eye,true);assert.equal(a.parent,scene);m.update(eye,false);assert.equal(a.parent,null);assert.equal(requests,1);
});

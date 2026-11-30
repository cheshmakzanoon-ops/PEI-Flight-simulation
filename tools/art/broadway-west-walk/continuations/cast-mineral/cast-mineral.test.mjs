import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {BufferAttribute,BufferGeometry,DoubleSide,LessEqualDepth,REVISION,ShaderLib} from 'three';
import {CAST_BASE,CAST_VDECL,CAST_VBODY,CAST_FDECL,CAST_FCOLOR,CAST_FNORMAL,
 certifyCastMineral,FINISH,NATIVE_LANES,RUNS,attachCastMineral} from './cast-mineral.ts';
import {analyticCast,centre,joint,J,seam,shoulder,smooth} from './cpu-model.ts';
const L=(rgb)=>.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const fixture=()=>{
 const g=new BufferGeometry();
 for(const k of NATIVE_LANES){
  const p=read('reference/'+k.key+'.f32');
  assert.equal(sha(p),k.sha);
  g.setAttribute(k.key,new BufferAttribute(new Float32Array(p.buffer.slice(p.byteOffset,p.byteOffset+p.byteLength)),k.width));
 }
 return g;
};
const fine={dx:[0,.022,0],dy:[.047,.041,0]},loose={dx:[0,.073,0],dy:[.169,.116,0]};
const float=Number.isFinite;
test('literal three runs, six immutable 396 tuples, original shape/grade and disconnected support',async()=>{
 assert.equal(REVISION,'187');
 const g=fixture(),stock=Object.entries(g.attributes).map(([k,v])=>[k,v,v.array,v.version,sha(raw(v))]),c=await certifyCastMineral(g);
 assert(c?.still());assert.equal(await certifyCastMineral(g),undefined);
 assert(Buffer.from(g.getAttribute('position').array.buffer).equals(read('reference/position.f32')));
 const m=c.material(1),z=c.material(0);assert(m&&z&&!c.material(2));assert(m!==z&&m.color.toArray().join()===CAST_BASE.join());
 assert(!m.transparent&&m.depthTest&&!m.depthWrite&&m.depthFunc===LessEqualDepth&&m.side===DoubleSide&&!m.alphaToCoverage&&!m.polygonOffset);
 assert.equal(m.roughness,.96);assert.equal(m.metalness,0);
 assert(!m.map&&!m.normalMap&&!m.aoMap&&!m.roughnessMap&&!m.alphaMap&&m.opacity===1);
 assert.deepEqual(stock,Object.entries(g.attributes).map(([k,v])=>[k,v,v.array,v.version,sha(raw(v))]));
 for(const [n,r] of RUNS.entries()){
  const s=g.getAttribute('walkSourceStation'),b=g.getAttribute('walkRunBounds'),d=g.getAttribute('walkRoleLab');
  assert(r.to>r.from&&r.to-r.from>68&&(!n||r.from-RUNS[n-1].to>7));
  for(let i=r.lo;i<r.hi;i++){
   assert(b.getX(i)===r.from&&b.getY(i)===r.to&&s.getX(i)>=r.from&&s.getX(i)<=r.to);
   assert(d.getX(i)===0&&d.getY(i)===+(i>=r.lo+r.cap)&&d.getZ(i)===FINISH.halfWidth);
  }
 }
 assert.equal(RUNS.reduce((a,s)=>a+s.cap/3,0),40);
 c.dispose();assert(!c.still()&&!c.material(0));
});
test('bad roles, exact raw mutation even without version, stale/clone mismatch and foreign layouts refuse',async()=>{
 for(const [k,s]of NATIVE_LANES.map(x=>[x.key,x.width])){
  const g=fixture();g.getAttribute(k).array[0]+=1e-4;
  assert.equal(await certifyCastMineral(g),undefined,k);
 }
 const bad=fixture();bad.setDrawRange(0,394);assert.equal(await certifyCastMineral(bad),undefined);
 const bad2=fixture();bad2.getAttribute('walkRoleLab').normalized=true;assert.equal(await certifyCastMineral(bad2),undefined);
 const bad3=fixture();bad3.setAttribute('foreignLane',bad3.getAttribute('position'));assert.equal(await certifyCastMineral(bad3),undefined);
 const g=fixture(),c=await certifyCastMineral(g);assert(c?.still());
 const q=g.getAttribute('walkSourceStation');q.array[q.count-1]-=1e-4;assert(!c.still()&&!c.material(1));c.dispose();
 const h=fixture(),before=certifyCastMineral(h);h.getAttribute('normal').needsUpdate=true;assert.equal(await before,undefined);
 const m=fixture(),w=await certifyCastMineral(m);assert(w?.still());m.setAttribute('normal',m.getAttribute('normal').clone());assert(!w.still());w.dispose();
});
test('real r187 MeshStandard exact hook source, zero gain and no source-affecting geometry edits',async()=>{
 const v=ShaderLib.standard.vertexShader,f=ShaderLib.standard.fragmentShader,g=fixture(),b=await certifyCastMineral(g);
 assert(b);
 for(const gain of [0,1]){
  const m=b.material(gain),shader={vertexShader:v,fragmentShader:f,uniforms:{}};
  m.onBeforeCompile(shader,undefined);
  assert.equal(shader.uniforms.bwyCastFinishGain.value,gain);
  const q=attachCastMineral(v,f);assert(q);
  assert.equal(q.vertexShader,shader.vertexShader);assert.equal(q.fragmentShader,shader.fragmentShader);
  assert.equal(q.vertexShader.replace(CAST_VDECL,'').replace(CAST_VBODY,''),v);
  assert.equal(q.fragmentShader.replace(CAST_FDECL,'').replace(CAST_FCOLOR,'').replace(CAST_FNORMAL,''),f);
  assert(![CAST_VBODY,CAST_FCOLOR,CAST_FDECL,CAST_FNORMAL].some(t=>/discard|gl_FragDepth|gl_Position\s*=|diffuseColor\.a\s*=|sampler|alphaToCoverage|texture\(/.test(t)));
  assert(!CAST_FDECL.match(/\bpatch\b/)); // historic grammar canary
 }
 assert(!attachCastMineral(v+' ',f));assert(!attachCastMineral(v,f+'#include <normal_fragment_maps>'));
 for(const r of [0,1,2]){
  const a=analyticCast(r,RUNS[r].from+.50,.37,true,loose,0);
  assert.deepEqual(a.pigment,CAST_BASE);assert.equal(a.lightingNormalBlend,0);
 }
 b.dispose();
});
test('compact analytic joint integral agrees with quadrature and cannot alias through cell transitions',()=>{
 assert.equal(J(-4),-.5);assert.equal(J(24),.5);
 for(const d of [-.359,-.15,-.071,-.01,0,.022,.082,.13,.221,.432])for(const h of [.021,.084,.147,.293,.456,.539]){
  const N=2000,q=Array.from({length:N},(_,i)=>1-smooth(0,FINISH.jointRadius,Math.abs(d+h*(2*(i+.5)/N-1))));
  assert(Math.abs(seam(d,h)-q.reduce((a,b)=>a+b,0)/N)<2e-6);
 }
 for(let i=1;i<229;i++){
  const s=i*FINISH.rhythm-FINISH.rhythmOffset;
  assert(centre(i+1)-centre(i)>=FINISH.rhythm-FINISH.jitter);
  for(const w of [0,.09,.20,.71,1.08,2,6])assert(Math.abs(joint(s+.000001,w)-joint(s-.000001,w))<.000104);
  assert.equal(joint(s,1.5),0); assert.equal(joint(centre(i),0),1);
 }
});
test('view-space material shoulder is side-only, proportionate, continuous, and resolved or degenerate means stock',()=>{
 const tilt=(u,v,sy)=>({dx:[u,0,v*u],dy:[0,0,sy]});
 for(const step of [.36,.52,.85,1.05,1.30,3]){
  const p=tilt(.14,.126,.082/step),r=shoulder(true,p),flip=shoulder(true,tilt(-.14,.126,.082/step));
  assert(Math.abs(r.px-step)<1e-12&&Math.abs(flip.px-r.px)<1e-12);
  assert(r.blend>=0&&r.blend<=.70);assert.equal(shoulder(false,p).blend,0);
  assert.equal(shoulder(true,p).blend,flip.blend);
  if(step>=1.3)assert.equal(r.blend,0);
 }
 assert.equal(shoulder(true,{dx:[0,0,.015],dy:[.124,0,0]}).valid,true);
 assert.equal(shoulder(true,{dx:[.12,0,.015],dy:[.24,0,.03]}).blend,0);
});
test('restrained concrete pigment ranges, true tips and unresolved projection refuse fake seams',()=>{
 let mn=Infinity,mx=0,diversity=new Set();
 for(const [k,r]of RUNS.entries()){
  for(const s of [r.from,r.to]){
   const a=analyticCast(k,s,0,false,fine);assert.equal(a.core,0);
   assert(a.jointStrength>=0);
  }
  assert(!analyticCast(k,r.from-1,0,false,fine));assert(!analyticCast(k,r.to+1,0,false,fine));
  assert(!analyticCast(k,r.from+3,3,false,fine));
  for(let i=0;i<=750;i++){
   const s=r.from+(r.to-r.from)*i/750;
   for(const x of [-FINISH.halfWidth,0,FINISH.halfWidth]){
    const a=analyticCast(k,s,x,false,loose),b=analyticCast(k,s,x,true,loose);
    for(const p of [a,b]){
     assert(p.pigment.every(z=>float(z)&&z>.039&&z<.145));
     assert.equal(p.grain,0);assert(p.core>=0&&p.core<=1);
     assert(p.lightingNormalBlend===0); // synthetic matrix deliberately degenerate
    }
    assert(b.jointStrength===0&&a.jointStrength<=1);
    mn=Math.min(mn,L(a.pigment));mx=Math.max(mx,L(a.pigment));diversity.add(Math.round(2500*L(a.pigment)));
   }
  }
 }
 assert(mn>.07&&mx<.122&&mx-mn>.023&&diversity.size>=65);
});

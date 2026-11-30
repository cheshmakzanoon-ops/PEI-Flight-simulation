import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {BufferGeometry,BufferAttribute,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,FrontSide,ShaderLib,Texture} from 'three';
import {ISSUED,CPU_GROUP,certifyTerminalFinish,TERMINAL_FINISH_ID} from './terminal-finish.ts';
import {PROFILE,modeledContactAt,terminalShoulder} from './terminal-profile.ts';
import {attachTerminalFinish,PAINT,TERMINAL_FCOLOR,TERMINAL_FNORMAL,TERMINAL_VBODY,TERMINAL_VDECL,TERMINAL_FDECL} from './terminal-shader.ts';
import {idealPigment,joints,jointCenter,seam} from './cpu-model.ts';
const H=b=>createHash('sha256').update(b).digest('hex');
const bytes=a=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const raw=(i,k)=>read('reference/run-'+i+'.'+k+'.f32');
const array=(i,k)=>{const b=raw(i,k);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const groupName='Broadway modeled paving-to-ground contacts (not installed)';
function geometryIssued(){
 const group=new Group();group.name=groupName;group.position.set(...CPU_GROUP);
 const meshes=ISSUED.map((r,i)=>{
  const g=new BufferGeometry();
  for(const p of r.lanes){
   assert.equal(H(raw(i,p.key)),p.sha);
   const a=new Float32BufferAttribute(array(i,p.key),p.width);
   if(p.version)a.needsUpdate=true;
   g.setAttribute(p.key,a);
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  const m=new Mesh(g,new MeshStandardMaterial({roughness:.95,metalness:0,vertexColors:true,side:FrontSide,depthWrite:false}));
  m.name='Broadway modeled dry contact '+(i+1);
  m.userData={sourceWay:1285029105,disconnected:true,installed:false,modelOnly:true,capVertices:r.cap,sourceStations:r.profile.slice(0,2)};
  group.add(m);return m;
 });
 return {group,meshes,dispose(){for(const m of meshes){m.geometry.dispose();m.material.dispose();}group.clear();}};
}
const before=()=>({vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{
 originalDifferentOwner:{value:1}
}});
const strip=(s,a)=>{assert.equal(s.split(a).length,2);return s.replace(a,'');};
const f=Math.fround,n=(c)=>f(f(f(c)*f(c))*f(3-f(2*f(c))));
function shaderFloatModel(i,s){
 const r=ISSUED[i],[lo,hi,l,h]=r.profile.map(f);
 const a=f(f(f(s)-lo)/l),b=f(f(hi-f(s))/h);
 const p=f(Math.max(0,Math.min(1,Math.min(a,b)))*10),k=Math.floor(p);
 const t=f(p-k),x=n(f(k/10)),y=n(Math.min(1,f((k+1)/10)));
 const core=f(f(x*f(1-t))+f(y*t)),tip=f(r.tips[a<1?0:1]);
 return {lift:f(f(f(.018)*f(1-core))+f(f(.082)*core)),half:f(f(.675)*f(f(tip*f(1-core))+core))};
}
test('all original Q733 vertices carry their actual level, including six lowered ends and closed cap-skirt seats',()=>{
 const report=[];
 for(const [i,r]of ISSUED.entries()){
  const p=array(i,'position'),uv=array(i,'uv'),rr=array(i,'contactRole'),floor=read('reference/run-'+i+'.floor.f64');
  assert.equal(rr.length,r.vertices);
  let maxError=0,maxFloat=0,maxHalfOver=0,floorMatched=0,lowerEnd=0,upperEnd=0,nearCore=0,maxAffine=0;
  const cap=new Set(),top=new Set();
  const topKey=j=>[p[3*j],p[3*j+1],p[3*j+2],uv[2*j],uv[2*j+1]].join(',');
  for(let k=0;k<r.vertices;k++){
   const s=uv[k*2+1],x=uv[k*2],h=p[3*k+1]-floor.readDoubleLE(k*8);
   const profile=modeledContactAt(i,s),shader=shaderFloatModel(i,s);
   assert(profile);assert(rr[k]===+(k>=r.cap));
   maxHalfOver=Math.max(maxHalfOver,Math.abs(x)-profile.halfM,Math.abs(x)-shader.half);
   if(k>=r.cap&&h<0){assert(Math.abs(h-PROFILE.foot)<3e-6);floorMatched++;continue;}
   if(k<r.cap)cap.add(topKey(k));else top.add(topKey(k));
   maxError=Math.max(maxError,Math.abs(profile.liftM-h));
   maxFloat=Math.max(maxFloat,Math.abs(shader.lift-h));
   if(Math.abs(s-r.profile[0])<.00003){assert(Math.abs(h-.018)<2e-6);lowerEnd++;}
   if(Math.abs(s-r.profile[1])<.00003){assert(Math.abs(h-.018)<2e-6);upperEnd++;}
   if(profile.liftM===PROFILE.coreLift){assert(Math.abs(h-.082)<3e-6);nearCore++;}
  }
  for(let k=0;k<r.cap;k+=3)for(const w of [[.5,.5,0],[.5,0,.5],[0,.5,.5],[1/3,1/3,1/3]]){
   const S=w.reduce((v,t,j)=>v+t*uv[2*(k+j)+1],0);
   const H=w.reduce((v,t,j)=>v+t*(p[3*(k+j)+1]-floor.readDoubleLE(8*(k+j))),0);
   const interp=w.reduce((v,t,j)=>v+t*shaderFloatModel(i,uv[2*(k+j)+1]).lift,0);
   maxAffine=Math.max(maxAffine,Math.abs(modeledContactAt(i,S).liftM-H),Math.abs(interp-H));
  }
  assert(lowerEnd>0&&upperEnd>0&&nearCore>0&&floorMatched>0);
  assert(maxError<4e-6&&maxFloat<4e-6&&maxHalfOver<8e-6&&maxAffine<4e-6);
  assert([...top].every(p=>cap.has(p)));
  report.push({run:i+1,vertices:r.vertices,ends:[lowerEnd,upperEnd],capRefErrorM:maxError,floatProfileErrorM:maxFloat,
   maxBarycentricModeledErrorM:maxAffine,widthWordMaxOverM:maxHalfOver,verifiedUniqueSkirtTopTuples:top.size});
 }
 if(process.env.PROOF==='1')console.log(JSON.stringify(report));
});
test('same real local raised span alters the cosmetic side estimate; no tip uses an .082 m proxy',()=>{
 const parallel={dx:[0,.33,.19],dy:[0,0,.072]};
 const across={dx:[.33,0,.19],dy:[0,0,.072]};
 for(const ray of [parallel,across]){
  const tip=terminalShoulder(true,.018,ray),body=terminalShoulder(true,.082,ray);
  assert(tip.valid&&body.valid);
  assert(Math.abs(tip.projectedLiftPx-.25)<1e-13);
  assert(Math.abs(body.projectedLiftPx-(.082/.072))<1e-13);
  assert(Math.abs(tip.lightingNormalBlend-.64)<1e-13&&body.lightingNormalBlend<.04);
  assert.equal(terminalShoulder(false,.018,ray).lightingNormalBlend,0);
 }
 assert.deepEqual(terminalShoulder(true,.018,{dx:[0,0,0],dy:[0,0,0]}),{valid:false,projectedLiftPx:0,lightingNormalBlend:0});
 assert.equal(terminalShoulder(true,.109,parallel).lightingNormalBlend,0);
});
test('bands and joints are stable under matched footprints; no lateral stitch, no terminal white band',()=>{
 const fine={dx:[.004,.007,.004],dy:[0,.002,.013]},coarse={dx:[.7,.35,.3],dy:[.2,1.1,.1]};
 const old=[.13,.118,.19];
 let maxBody=0,minBody=Infinity;
 for(const [i,{profile:[lo,hi]}]of ISSUED.entries()){
  const top=modeledContactAt(i,lo),tip=idealPigment(i,0,lo,0,fine,old,1),edge=idealPigment(i,top.halfM,lo,0,fine,old,1);
  assert(tip&&edge);assert.equal(tip.joint,0);assert.equal(edge.joint,0);
  assert.equal(tip.body,0);const end=idealPigment(i,0,hi,0,fine,old,1);assert(end?.body===0);
  for(let s=lo+.065;s<hi;s+=.113){
   const h=modeledContactAt(i,s);
   const a=idealPigment(i,h.halfM,s,0,fine,old,1),b=idealPigment(i,h.halfM,s,1,fine,old,1),c=idealPigment(i,.2*h.halfM,s,0,coarse,old,1);
   assert.deepEqual(a.pigment,b.pigment);assert.equal(c.joint,0);assert.equal(c.grainWeight,0);
   assert.equal(idealPigment(i,h.halfM,s,0,fine,old,0).pigment,old);
   maxBody=Math.max(maxBody,...a.pigment);minBody=Math.min(minBody,...a.pigment);
   assert(c.pigment.every(u=>u>.05&&u<.16));
  }
 }
 assert(minBody>.055&&maxBody<.130&&maxBody-minBody>.033);
 for(let k=-3;k<222;k++){
  const d=jointCenter(k),pivot=k*PAINT.period-PAINT.phase;
  assert(joints(d,.02)>.55);assert.equal(joints(d,1.3),0);
  assert(Math.abs(joints(pivot-1e-8,.22)-joints(pivot+1e-8,.22))<1e-6);
 }
 for(const dc of [0,.051,.441])for(const r of [.006,.123,.01]){
  let q=0;
  for(let i=0;i<5000;i++)q+=seam(dc-r+2*r*(i+.5)/5000,0)/5000;
  assert(Math.abs(seam(dc,r)-q)<1e-7);
 }
});
test('only exact Three shader hooks change, with one literal neutral output arm',()=>{
 const o=before(),s=attachTerminalFinish(o.vertexShader,o.fragmentShader);
 assert(s);
 assert.equal(strip(strip(s.vertexShader,TERMINAL_VDECL),TERMINAL_VBODY),o.vertexShader);
 assert.equal(strip(strip(strip(s.fragmentShader,TERMINAL_FDECL),TERMINAL_FCOLOR),TERMINAL_FNORMAL),o.fragmentShader);
 assert(!attachTerminalFinish(o.vertexShader+'\n',o.fragmentShader));
 assert(!attachTerminalFinish(o.vertexShader,o.fragmentShader+'\n'));
 assert.equal(s.fragmentShader.match(/diffuseColor\.rgb=bwyTermRgb/g)?.length,1);
 assert(!/\bdiscard\b|gl_FragDepth|diffuseColor\.a\s*\=|transformed\s*\=/.test(TERMINAL_FCOLOR+TERMINAL_FNORMAL+TERMINAL_VBODY));
 assert(s.fragmentShader.indexOf('dFdx(along)')<s.fragmentShader.indexOf('if(bwyTerminalFinishGain==1.0)'));
});
test('gain 0 and 1 are borrowed materials only; own lane bytes, group and source remain unchanged',async()=>{
 const t=geometryIssued(),stock=t.meshes.map(o=>o.material),ref=t.meshes.map(o=>o.geometry);
 const q=await certifyTerminalFinish(t);assert(q&&q.still()&&q.comparisonStill());
 assert.equal(await certifyTerminalFinish(t),undefined);
 let oldDisposals=0,artDisposals=0;
 t.meshes.forEach(m=>m.geometry.addEventListener('dispose',()=>oldDisposals++));
 for(let i=0;i<3;i++)for(const g of [0,1]){
  const a=q.material(i,g),sh=before();
  assert(a); a.material.addEventListener('dispose',()=>artDisposals++);
  assert.equal(a.material.name,TERMINAL_FINISH_ID);
  assert.equal(a.material.customProgramCacheKey(),TERMINAL_FINISH_ID);
  for(const k of ['side','vertexColors','transparent','opacity','roughness','metalness','depthWrite','depthTest','colorWrite','alphaHash','depthFunc','fog','toneMapped'])
   assert.equal(a.material[k],stock[i][k]);
  assert.deepEqual(a.material.color.toArray(),stock[i].color.toArray());
  assert.equal(a.material.map,null);assert.equal(a.material.normalMap,null);
  a.material.onBeforeCompile(sh,null);
  assert.equal(sh.uniforms.bwyTerminalFinishGain.value,g);
  assert.deepEqual(sh.uniforms.bwyTerminalProfileM.value,ISSUED[i].profile.map(f));assert.equal(sh.uniforms.originalDifferentOwner.value,1);
  assert.equal(t.meshes[i].material,stock[i]);assert.equal(t.meshes[i].geometry,ref[i]);
  assert.equal(t.group.parent,null);assert.equal(t.meshes[i].parent,t.group);
  for(const l of ISSUED[i].lanes)assert.equal(H(bytes(ref[i].getAttribute(l.key))),l.sha);
  t.meshes[i].material=a.material;
  assert(!q.still()&&q.comparisonStill());
  a.material.onBeforeCompile(before(),null);
  t.meshes[i].material=stock[i];
 }
 assert.equal(q.material(2,.5),undefined);assert.equal(q.material(3,1),undefined);
 q.dispose();q.dispose();
 assert.equal(artDisposals,6);assert.equal(oldDisposals,0);
 assert(!q.still()&&!q.comparisonStill());t.dispose();assert.equal(oldDisposals,3);
});
test('foreign/mutated layouts, normal epoch, clipping/material flags, and disposal fail closed',async()=>{
 for(const alter of [
 t=>t.group.position.x+=.001,
 t=>t.group.add(new Mesh()),
 t=>t.meshes[0].geometry.getAttribute('contactRole').array[7]=1,
 t=>t.meshes[0].geometry.getAttribute('normal').needsUpdate=true,
 t=>t.meshes[1].geometry.getAttribute('position').array[3]+=.0001,
 t=>t.meshes[0].geometry.setAttribute('aux',new BufferAttribute(new Float32Array(462),1)),
 t=>t.meshes[0].geometry.setDrawRange(0,450),
 t=>t.meshes[2].geometry.addGroup(0,24),
 t=>t.meshes[1].material.depthWrite=true,
 t=>t.meshes[0].material.color.r=.98,
 t=>t.meshes[1].material.alphaHash=true,
 t=>t.meshes[1].material.map=new Texture(),
 t=>t.meshes[0].receiveShadow=true,
 ]){
  const s=geometryIssued();alter(s);assert.equal(await certifyTerminalFinish(s),undefined);s.dispose();
 }
 const t=geometryIssued(),q=await certifyTerminalFinish(t),x=q.material(1,1),m=t.meshes[1];
 assert(q&&x&&q.still());
 const a=m.geometry.getAttribute('position'),v=a.array[2];a.array[2]=Math.fround(v+.0012);
 assert(!q.still());assert.equal(q.material(1,0),undefined);a.array[2]=v;assert(q.still());
 m.material.opacity=.99;assert(!q.still());assert.throws(()=>x.material.onBeforeCompile(before(),null),/exact detached/);
 m.material.opacity=1;m.geometry.dispose();assert(!q.still()&&!q.comparisonStill());q.dispose();t.dispose();
});
test('abandoned materials and changed culling cannot keep a usable comparison lease',async()=>{
 const t=geometryIssued(),h=await certifyTerminalFinish(t);
 assert(h);
 const a=h.material(0,0),b=h.material(0,1);
 assert(a&&b);assert.equal(h.material(0,1),b);
 const original=t.meshes[0].material;
 t.meshes[0].material=b.material;
 b.material.dispose();
 assert(!h.comparisonStill());assert.throws(()=>b.material.onBeforeCompile(before(),null),/exact detached/);
 t.meshes[0].material=original;
 assert(h.still());assert.equal(h.material(0,1),undefined);
 const box=t.meshes[1].geometry.boundingBox;
 box.min.x+=.02;assert(!h.still());assert.throws(()=>a.material.onBeforeCompile(before(),null),/exact detached/);
 let d=0;a.material.addEventListener('dispose',()=>d++);h.dispose();h.dispose();assert.equal(d,1);
 t.dispose();
});

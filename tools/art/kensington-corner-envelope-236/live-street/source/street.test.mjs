import {test}from'node:test';import assert from'node:assert/strict';
import {readFileSync as read}from'node:fs';import {createHash}from'node:crypto';import {resolve}from'node:path';
import {pathToFileURL as url}from'node:url';import {registerHooks}from'node:module';
import {BufferAttribute,BufferGeometry,PerspectiveCamera,Scene,Group,Mesh,MeshBasicMaterial,ShaderMaterial,ShaderLib,Texture}from'three';
import {LIVE_SCOPE,prepareKensingtonStreet}from'./renderer.ts';import{graftLiveRoad,liveRoadSample,isSelectedTriangle}from'./live-road.ts';
const R=resolve(process.env.PEI_REPLAY_SOURCE),S=url(R+'/src/').href,H=x=>createHash('sha256').update(x).digest('hex');
registerHooks({load(u,c,n){const q=n(u,c);if(!q.source||!u.startsWith(S))return q;
 return {...q,source:Buffer.from(q.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'").replaceAll('import.meta.env?.BASE_URL',"'/'")};}});
const [{addRoadSurface,roadRibbonMaterial},{applyGravelPilot,gravelPilot}]=await Promise.all(
 ['road-surface','aggregate'].map(x=>import(S+'render/'+x+'.ts')));
const q=LIVE_SCOPE;
const AR={'Float32Array':Float32Array,Int8Array,Uint16Array};
const text=(o,t)=>read('inputs/'+o+'.'+t,'utf8');
const pub=old=>{const s={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}};
 old.onBeforeCompile(s,{});return s;};
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
function fixture(){
 const scene=new Scene(),cam=new PerspectiveCamera(),owners=new Group(),roadMaps=[new Texture(),new Texture()],agg=new Texture(),floorMap=new Texture();
 scene.add(owners);
 const pave={uniforms:{roadPaveA:{value:roadMaps[0]},roadPaveB:{value:roadMaps[1]},roadPaveBlend:{value:.72}}};
 const m=roadRibbonMaterial(true);addRoadSurface(m,undefined,pave);applyGravelPilot(m,gravelPilot(agg));
 const f=new ShaderMaterial({vertexShader:text('ground','vert'),fragmentShader:text('ground','frag'),uniforms:{imageMap:{value:floorMap}}});
 const z={};
 for(const [lane,material]of [['road',m],['ground',f]]){
  const geo=new BufferGeometry(),box=q.owners[lane],g=new Mesh(geo,material);g.position.set(...box.matrix.slice(12,15));
  for(const [a,p]of Object.entries(box.lanes)){
   const s=read('inputs/'+lane+'-'+a+'.bin'),A=AR[p.type];
   const k=new BufferAttribute(new A(Uint8Array.from(s).buffer),p.size,p.normalized);
   for(let i=0;i<p.version;i++)k.needsUpdate=true;
   if(a==='index')geo.setIndex(k);else geo.setAttribute(a,k);
  }
  z[lane]=g;owners.add(g);
 }
 const peer=new Mesh(new BufferGeometry(),new MeshBasicMaterial());owners.add(peer);
 scene.updateMatrixWorld(true);
 return {...z,scene,cam,peer,owners,pave,agg,floorMap,roadMaps};
}
const make=async(f,go=()=>true,digest=q.rawNRNSourceSHA256)=>prepareKensingtonStreet({
 road:{mesh:f.road,resident:()=>f.owners.children.includes(f.road)},ground:{mesh:f.ground,resident:()=>f.owners.children.includes(f.ground)},
 rawRoadSHA256:digest,routeAllowed:go});
function device(b,s){
 const trace=[],program={road: {old:{},art:{}},ground:{old:{},art:{}}};
 let current=null,target=null,reject=null,late=null,frameDepth=false;
 const G={
  DRAW_FRAMEBUFFER_BINDING:1,READ_FRAMEBUFFER_BINDING:2,SAMPLES:3,CURRENT_PROGRAM:4,LINK_STATUS:5,
  drawingBufferWidth:1200,drawingBufferHeight:760,
  getContextAttributes(){return {alpha:true,antialias:true};},
  getParameter(k){return k===3?4:k===4?current:frameDepth?{}:null;},
  isProgram(o){return !!o;},getProgramParameter(p){return p!==null;},
  getUniformLocation(p,n){return p&&n;},getUniform(p,n){return p===program.road.art?sr.uniforms[n]?.value:sg?.uniforms[n]?.value;},
  drawArraysInstanced(){throw Error('non-instanced fixture');},
  drawArrays(...arr){trace.push({...target,arr,driver:'arrays'});},
  drawElements(...arr){trace.push({...target,arr,driver:'elements'});},
 };
 const r={getContext:()=>G,renderBufferDirect(c,s,g,m,o,z){
  const lane=o===b.road?'road':o===b.ground?'ground':'peer';
  const isArt=lane==='road'?m===S.road.alternate:lane==='ground'?m===S.ground.alternate:false;
  assert.strictEqual(r.renderBufferDirect,baseDelegate);assert.equal(g,o.geometry);assert.equal(c,b.cam);assert.equal(s,b.scene);assert.equal(z,null);
  if(lane!=='peer')current=isArt?program[lane].art:program[lane].old;
  if(isArt&&reject==='wrongProgram')current=program[lane].old;
  target={lane,isArt,geometry:g,owner:o,material:m};
  if(lane==='road')G.drawArrays(...(isArt&&reject==='wrongPrimitive'?[4,2,9256]:[4,0,9258]));
  else if(lane==='ground')G.drawElements(4,75264,5123,0);
  else G.drawArrays(4,0,9);
  if(isArt&&late===lane)throw Error('failure after actual draw');
 }};
 const baseDelegate=r.renderBufferDirect;
 const S={road:s.study('road'),ground:s.study('ground')};assert(S.road&&S.ground);
 const sr=pub(S.road.alternate),sg=S.ground.alternate;
 const e={renderer:r,scene:b.scene,camera:b.cam,route:'kensington-broadway-low',view:3,flying:true,selected:true,opted:true};
 const cert={};
 for(const lane of ['road','ground']){
  const a=S[lane];cert[lane]={renderer:r,scene:b.scene,camera:b.cam,mesh:a.object,lane,original:a.original,
   substitute:a.alternate,oldProgram:program[lane].old,activeProgram:program[lane].art,baseDelegate:r.renderBufferDirect,
   current:()=>true,acceptActual:()=>reject!==lane};
 }
 const order=[b.peer,b.road,b.ground,b.peer];
 const draw=()=>{for(const o of order)r.renderBufferDirect(b.cam,b.scene,o.geometry,o.material,o,null);};
 return {G,r,trace,S,sr,sg,e,cert,draw,
  reject:x=>reject=x,late:x=>late=x,otherTarget:x=>frameDepth=x};
}
test('archived few native rows physically fit the same non-recut road; full 9,258 source lanes intact',()=>{
 const f=fixture(),gp=f.road.geometry;
 assert.equal(q.owners.road.command.args[2],9258);assert(q.owners.road.exactProjectedRailErrorM<.000018);
 assert.equal(q.owners.road.endVertexExclusive-q.owners.road.firstVertex,24);
 assert(Object.isFrozen(q.owners.road.lanes.position));
 const all=gp.attributes.roadSurface;assert(all.normalized&&all.array instanceof Int8Array);
 assert(all.array.subarray(1914*2,1938*2).every((v,i)=>i%2===0?Math.abs(v)===127:v===64));
 for(const [kind,b]of [['road',f.road],['ground',f.ground]])for(const [k,s]of Object.entries(q.owners[kind].lanes)){
  const a=k==='index'?b.geometry.index:b.geometry.getAttribute(k);
  assert.equal(H(bytes(a.array)),s.sha256);
 }
});
test('old actual factory is not studio; strictly preserves live map/uniform identities and existing alpha coverage',async()=>{
 const f=fixture(),p=await make(f);
 const z=p.study('road'),w=p.study('ground');assert(z&&w);
 const a=pub(f.road.material),b=pub(z.alternate);
 for(const [k,u]of Object.entries(a.uniforms))assert.strictEqual(b.uniforms[k],u);
 assert.equal(z.alternate.side,f.road.material.side);assert(z.alternate.alphaToCoverage&&z.alternate.polygonOffset);
 assert.equal(z.alternate.roughness,.98);assert.equal(b.uniforms.krGain.value,0);
 assert.strictEqual(w.alternate.uniforms.imageMap,f.ground.material.uniforms.imageMap);
 assert.equal(f.floorMap.source.version,0);assert.equal(f.floorMap.version,0);assert.equal(f.roadMaps[0].source.version,0);
 assert.equal(q.owners.road.shader.vertex,H(text('road','vert')));assert.equal(q.owners.road.shader.fragment,H(text('road','frag')));
 assert(b.fragmentShader.includes('roadPaveNormal=vec3(tangent.x,0.,tangent.y)'));
 assert.throws(()=>graftLiveRoad(a.vertexShader,a.fragmentShader+'\nfloat roadSeatGain;'));
 p.dispose();assert.equal(z.original,f.road.material);assert.equal(f.floorMap.source.version,0);
});
test('all four exact switch states preserve every original sibling/object/geometry and the original whole frame order',async()=>{
 const b=fixture(),p=await make(b),v=device(b,p),old=v.r.renderBufferDirect,bArrays=v.G.drawArrays,bElems=v.G.drawElements;
 for(const [road,verge]of [[false,false],[true,false],[false,true],[true,true]]){
  assert(p.set({road,verge}));v.trace.length=0;p.paint(v.e,v.cert,v.draw);
  assert.deepEqual(v.trace.map(a=>a.lane),['peer','road','ground','peer']);
  assert.deepEqual(v.trace.map(a=>a.isArt),[false,road,verge,false]);
  assert(v.trace.every(a=>a.owner.geometry===a.geometry));
  assert(v.trace[0].material===b.peer.material&&v.trace[3].material===b.peer.material);
  assert(v.trace[1].material===(road?v.S.road.alternate:b.road.material));
  assert(v.trace[2].material===(verge?v.S.ground.alternate:b.ground.material));
  assert.strictEqual(v.r.renderBufferDirect,old);assert.strictEqual(v.G.drawArrays,bArrays);assert.strictEqual(v.G.drawElements,bElems);
  assert.equal(v.sr.uniforms.krGain.value,0);assert.equal(v.sg.uniforms.kvGain.value,0);
 }
 p.dispose();
});
test('linked and leaf failures, bad scene/sample/route or missing proof fail open, never replacing peers',async()=>{
 for(const flag of ['road','ground','wrongPrimitive','wrongProgram','scene','missing','offscreen']){
  const b=fixture(),s=await make(b),v=device(b,s),c={...v.cert};
  let e=v.e;
  if(flag==='scene')e={...e,view:0};
  else if(flag==='missing')delete c.road;
  else if(flag==='offscreen')v.otherTarget(true);
  else v.reject(flag);
  s.set({road:true,verge:true});s.paint(e,c,v.draw);
  assert.equal(v.trace.length,4);
  assert.deepEqual(v.trace.map(t=>t.isArt),[false,flag==='ground',flag==='road'||flag==='missing'||flag==='wrongPrimitive',false]);
  s.dispose();
 }
});
test('stale route, whole-layout and material mutation fail safe independently; absent source no preparation',async()=>{
 const B=fixture(),bad=await make(B,()=>true,'same other county');
 assert.equal(bad.study('road'),undefined);assert.equal(bad.study('ground'),undefined);bad.dispose();
 const p=await make(B);assert(p.study('road')&&p.study('ground'));
 B.road.material.color.setHex(0x112233);assert.equal(p.study('road'),undefined);assert.equal(p.study('ground'),undefined);
 B.ground.geometry.attributes.position.needsUpdate=true;assert.equal(p.study('ground'),undefined);p.dispose();
 const f=fixture(),v=await make(f),a=device(f,v);v.set({road:true,verge:true});
 f.road.geometry.setIndex([0,1,2]);v.paint(a.e,a.cert,a.draw);
 assert.deepEqual(a.trace.map(r=>r.isArt),[false,false,false,false]);v.dispose();
});
test('post-issue error reports explicitly and is never redrawn as a second stock lane draw',async()=>{
 const b=fixture(),p=await make(b),v=device(b,p);v.late('road');p.set({road:true,verge:true});
 assert.throws(()=>p.paint(v.e,v.cert,v.draw),/submitted before failure/);
 assert.deepEqual(v.trace.map(a=>[a.lane,a.isArt]),[['peer',false],['road',true]]);
 assert.equal(v.sr.uniforms.krGain.value,0);p.dispose();
});
test('all 3,070 peer road triangles immutable by arithmetic, exact off at window/range, selected modestly matte',()=>{
 const actual=[.097,.111,.078],field=[.64,.49,.7,.67];let n=0;
 for(let i=0;i<3078;i++){
  const x=liveRoadSample(actual,.88,i*3,-1,64/127,132,.18,.1,1,.74,field,.92);
  if(isSelectedTriangle(i)){assert(x.use>0&&x.rough>.88&&x.rough<=.965);assert(x.rgb.every((p,i)=>p>actual[i]*.85&&p<actual[i]*1.19));n++;}
  else{assert.strictEqual(x.rgb,actual);assert.equal(x.rough,.88);}
 }
 assert.equal(n,8);
 for(const [st,dist,der,k,gain]of [[-28,130,.2,64/127,1],[32,130,.2,64/127,1],[1,186,.2,64/127,1],
  [1,130,2.5,64/127,1],[1,130,.2,127/127,1],[1,130,.2,64/127,0]]){
  const q=liveRoadSample(actual,.95,1914,st,k,dist,der,.2,gain,.72,field);assert.equal(q.use,0);assert.strictEqual(q.rgb,actual);
 }
});

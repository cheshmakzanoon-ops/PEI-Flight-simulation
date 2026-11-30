import {test}from'node:test';import assert from'node:assert/strict';import {readFileSync as read}from'node:fs';
import {BufferGeometry,BufferAttribute,Mesh,MeshStandardMaterial,ShaderMaterial,Scene,PerspectiveCamera,Matrix4,Texture}from'three';
import {createKensingtonNeutralHost}from'./host.ts';import{LIVE_SCOPE}from'./street/renderer.ts';
import {graftLiveRoad}from'./street/live-road.ts';import {graftWorldVerge}from'./street/verge.ts';import {freezeProfiles,lex}from'./native-evidence.ts';
import {deriveNativeRoadEye,verifiedEyeABI}from'./camera-abi.ts';
const kinds=['road','ground'],path=process.env.PEI_STREET_SEAL; assert(path,'set exact street fixture path');
const Ref=Object.fromEntries(kinds.map(k=>[k,{vertex:read('reference/'+k+'.vert','utf8'),fragment:read('reference/'+k+'.frag','utf8')}]));
const T={Float32Array,Int8Array,Uint16Array};
function device(fault=''){
 const E=LIVE_SCOPE.owners,s=new Scene(),c=new PerspectiveCamera(53,1200/760,.08,350000);
 c.position.set(-32668.128504,56.123493,8034.855283);c.rotation.set(-.19373,2.8317,.0829,'YXZ');
 const mat={road:new MeshStandardMaterial(),ground:new ShaderMaterial()},alt={road:new MeshStandardMaterial(),ground:new ShaderMaterial()};
 const owner={},programs={},gb=new Map(),bank=new Map(),known={};
 let current,unit=33984,boundCopy=null,cursor=0,drawCount=0,bufferReads=0,readCount=0,shaderReads=0,pose=1;
 const colors=new Uint8Array(1200*760*4);for(let a=3;a<colors.length;a+=4)colors[a]=255;
 const maps={road:new Texture(),ground:new Texture()};
 const cfg=fault.startsWith('agg-'),loaded=fault==='agg-active-owner'||fault==='agg-active-alias';
 const agg={aggregateMap:{value:loaded?new Texture():fault==='agg-undefined'?undefined:null},
  aggregateGain:{value:loaded?.65:fault==='agg-cpu-gain'?.5:fault==='agg-minus-zero'?-0:0},aggregateEyeAGL:{value:56.123}};
 const blank={owner:'r187 mock empty'},foreign={owner:'foreign mock'},aggregateTx={owner:agg.aggregateMap.value};
 if(loaded)bank.set(agg.aggregateMap.value,{__webglTexture:aggregateTx});
 const texSlots=new Map(),rawBinds=[];
 for(const lane of kinds){
  const G=new BufferGeometry(),p=new Mesh(G,mat[lane]);p.position.set(...E[lane].matrix.slice(12,15));s.add(p);owner[lane]=p;
  const h={},ln=[];
  for(const [name,a]of Object.entries(E[lane].lanes)){
   const b=Uint8Array.from(read(path+'/inputs/'+lane+'-'+name+'.bin'));const q=new BufferAttribute(new T[a.type](b.buffer),a.size,a.normalized);
   for(let i=0;i<a.version;i++)q.needsUpdate=true;
   if(name==='index')G.setIndex(q);else G.setAttribute(name,q);
   const range={position:0,normal:1,uv:2,color:3,roadSurface:4,index:-1};
   ln.push({name,idx:range[name],type:name==='index'?5123:name==='roadSurface'?5120:5126,f:q.array.BYTES_PER_ELEMENT,a});
   h[name]={lane,name};gb.set(h[name],b);
  }
  const neutral=lane==='road'?graftLiveRoad(Ref[lane].vertex,Ref[lane].fragment,true):graftWorldVerge(Ref[lane].vertex,Ref[lane].fragment);
  const tx={owner:maps[lane]},wrapper={value:maps[lane]},vary=lane==='road'?'kr':'kv',name=lane==='road'?'roadPaveA':'imageMap';
  if((lane==='road'&&fault==='agg-other-null')||(lane==='ground'&&fault==='agg-ground-null'))wrapper.value=null;
  const uniforms={ [name]:wrapper,...(cfg&&lane==='road'?agg:{}) },old={program:{lane,alt:false,V:Ref[lane].vertex,F:Ref[lane].fragment},vao:{},h,ln,tx,name,uniforms};
  const v=neutral.vertexShader.replace('vec2 krLocal=', 'vec2   krLocal = ');
  const a={...old,program:{lane,alt:true,V:v,F:neutral.fragmentShader},vao:{}};
  bank.set(mat[lane],{uniforms,currentProgram:{program:old.program}});
  bank.set(alt[lane],{uniforms,currentProgram:{program:a.program}});
  bank.set(maps[lane],{__webglTexture:tx});
  programs[lane]={old,a,vary};
  assert(owner[lane].material===mat[lane]);
 }
 s.updateMatrixWorld(true);c.updateMatrixWorld(true);
 if(fault==='cpu-world-eye')c.matrixWorld.elements[12]+=.75;
 if(fault==='cpu-projection-inverse')c.projectionMatrixInverse.elements[0]+=.002;
 if(fault==='singular-native-view')c.matrixWorldInverse.elements.fill(0);
 const peer=new Mesh(),peerN={prog:{peer:true},vao:{}};s.add(peer);
 const constants={DEPTH_TEST:2929,BLEND:3042,CULL_FACE:2884,SAMPLE_ALPHA_TO_COVERAGE:32926,POLYGON_OFFSET_FILL:32823,SCISSOR_TEST:3089,
  COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,STENCIL_BUFFER_BIT:1024,CURRENT_PROGRAM:35725,LINK_STATUS:35714,ACTIVE_ATTRIBUTES:35721,ACTIVE_UNIFORMS:35718,
  DRAW_FRAMEBUFFER_BINDING:36006,READ_FRAMEBUFFER_BINDING:36010,VERTEX_ARRAY_BINDING:34229,ACTIVE_TEXTURE:34016,TEXTURE0:33984,
  VIEWPORT:2978,COLOR_WRITEMASK:3107,DEPTH_WRITEMASK:2930,DEPTH_CLEAR_VALUE:2931,COLOR_CLEAR_VALUE:3106,DEPTH_FUNC:2932,FRONT_FACE:2886,
  CULL_FACE_MODE:2885,BACK:1029,CCW:2305,BLEND_EQUATION_RGB:32777,BLEND_SRC_RGB:32969,BLEND_DST_RGB:32968,BLEND_EQUATION_ALPHA:34877,
  BLEND_SRC_ALPHA:32971,BLEND_DST_ALPHA:32970,FUNC_ADD:32774,ONE:1,ZERO:0,POLYGON_OFFSET_FACTOR:32824,POLYGON_OFFSET_UNITS:10752,
  NO_ERROR:0,VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,SHADER_TYPE:35663,FLOAT:5126,INT:5124,BYTE:5120,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123,
  PIXEL_PACK_BUFFER_BINDING:35053,PACK_ALIGNMENT:3333,COPY_READ_BUFFER_BINDING:36662,COPY_READ_BUFFER:36662,BUFFER_SIZE:34660,ELEMENT_ARRAY_BUFFER_BINDING:34965,
  VERTEX_ATTRIB_ARRAY_ENABLED:34338,VERTEX_ATTRIB_ARRAY_SIZE:34339,VERTEX_ATTRIB_ARRAY_TYPE:34341,VERTEX_ATTRIB_ARRAY_STRIDE:34340,VERTEX_ATTRIB_ARRAY_NORMALIZED:34922,
  VERTEX_ATTRIB_ARRAY_INTEGER:35069,VERTEX_ATTRIB_ARRAY_DIVISOR:35070,VERTEX_ATTRIB_ARRAY_BUFFER_BINDING:34975,VERTEX_ATTRIB_ARRAY_POINTER:34373,
  SAMPLER_2D:35678,SAMPLER_3D:35679,TEXTURE_2D:3553,TEXTURE_BINDING_2D:32873,SAMPLER_BINDING:35097,MAX_COMBINED_TEXTURE_IMAGE_UNITS:35661,
  TEXTURE_MIN_FILTER:10241,TEXTURE_MAG_FILTER:10240,TEXTURE_WRAP_S:10242,TEXTURE_WRAP_T:10243,TEXTURE_BASE_LEVEL:33084,TEXTURE_MAX_LEVEL:33085,TEXTURE_COMPARE_MODE:34892,
  NEAREST:9728,REPEAT:10497,NONE:0,RGBA:6408,
  RED_BITS:3410,GREEN_BITS:3411,BLUE_BITS:3412,ALPHA_BITS:3413,DEPTH_BITS:3414,SAMPLES:32937};
 const G={...constants,drawingBufferWidth:1200,drawingBufferHeight:760,drawers:[],
  isContextLost:()=>false,getContextAttributes:()=>({alpha:true,antialias:true}),getError:()=>0,
  isProgram:x=>!!x,isBuffer:x=>gb.has(x),isTexture:x=>!!x?.owner,isVertexArray:x=>!!x,
  getTexParameter(t,n){
   const b=texSlots.get(unit);
   if(!b||b===current?.d.tx||b===aggregateTx)return 9729;
   if(fault==='agg-filter'&&n===this.TEXTURE_MIN_FILTER)return 9729;
   if(n===this.TEXTURE_MIN_FILTER||n===this.TEXTURE_MAG_FILTER)return this.NEAREST;
   if(n===this.TEXTURE_WRAP_S||n===this.TEXTURE_WRAP_T)return this.REPEAT;
   return n===this.TEXTURE_MAX_LEVEL?1000:0;
  },
  activeTexture:x=>unit=x,bindTexture(target,h){rawBinds.push([unit,target,h]);texSlots.set(unit,h);},
  isEnabled(x){return x===this.DEPTH_TEST||((current?.lane==='road')?[this.BLEND,this.SAMPLE_ALPHA_TO_COVERAGE,this.POLYGON_OFFSET_FILL].includes(x):x===this.CULL_FACE);},
  getParameter(x){
   const C=this,R=current?.lane==='road';
   if([C.ALPHA_BITS,C.RED_BITS,C.GREEN_BITS,C.BLUE_BITS].includes(x))return 8;
   if(x===C.DEPTH_BITS)return 24;if(x===C.SAMPLES)return 4;
   if(x===C.CURRENT_PROGRAM)return current?.program??null;if(x===C.VERTEX_ARRAY_BINDING)return current?.d?.vao??null;
   if(x===C.ELEMENT_ARRAY_BUFFER_BINDING)return current?.d?.h.index??null;if(x===C.COPY_READ_BUFFER_BINDING)return boundCopy;
   if(x===C.ACTIVE_TEXTURE)return unit;
   if(x===C.SAMPLER_BINDING)return fault==='sampler'&&current?.program.alt||fault==='agg-sampler'&&unit===this.TEXTURE0+1?{}:null;
   if(x===C.TEXTURE_BINDING_2D)return texSlots.get(unit)??null;if(x===C.MAX_COMBINED_TEXTURE_IMAGE_UNITS)return 16;
   if(x===C.COLOR_WRITEMASK)return [true,true,true,true];if(x===C.VIEWPORT)return [0,0,1200,760];
   if(x===C.DEPTH_WRITEMASK)return true;if(x===C.DEPTH_FUNC)return 515;if(x===C.FRONT_FACE)return C.CCW;if(x===C.CULL_FACE_MODE)return C.BACK;
   if(x===C.POLYGON_OFFSET_FACTOR||x===C.POLYGON_OFFSET_UNITS)return -2;
   if(x===C.BLEND_EQUATION_RGB||x===C.BLEND_EQUATION_ALPHA)return C.FUNC_ADD;
   if(x===C.BLEND_SRC_RGB)return R?1:770;if(x===C.BLEND_DST_RGB)return R?0:771;if(x===C.BLEND_SRC_ALPHA)return R?0:770;if(x===C.BLEND_DST_ALPHA)return R?1:771;
   if(x===C.COLOR_CLEAR_VALUE)return [0,0,0,1];if(x===C.DEPTH_CLEAR_VALUE)return 1;if(x===C.PACK_ALIGNMENT)return 4;
   return null;
  },
  getProgramParameter(p,n){return n===this.LINK_STATUS?true:n===this.ACTIVE_ATTRIBUTES?current.d.ln.filter(x=>x.idx>=0).length:n===this.ACTIVE_UNIFORMS?(cfg&&p.lane==='road'?5:2):null;},
  getActiveUniform(p,i){
   const [name,type]=[[current.d.name,this.SAMPLER_2D],['roughBase',this.FLOAT],
    ['aggregateMap',this.SAMPLER_2D],['aggregateGain',this.FLOAT],['aggregateEyeAGL',this.FLOAT]][i];
   return {name,type:fault==='agg-foreign-target'&&name==='aggregateMap'?this.SAMPLER_3D:type,size:1};
  },
  getActiveAttrib(p,i){const a=current.d.ln.filter(x=>x.idx>=0)[i];return {name:a.name,size:1,type:this.FLOAT};},
  getAttribLocation(p,k){return current.d.ln.find(x=>x.name===k)?.idx??-1;},
  getVertexAttrib(i,n){
   const a=current.d.ln.find(x=>x.idx===i); if(n===this.VERTEX_ATTRIB_ARRAY_ENABLED)return true;
   if(n===this.VERTEX_ATTRIB_ARRAY_SIZE)return a.a.size;
   if(n===this.VERTEX_ATTRIB_ARRAY_TYPE)return a.type;
   if(n===this.VERTEX_ATTRIB_ARRAY_STRIDE)return a.a.size*a.f;
   if(n===this.VERTEX_ATTRIB_ARRAY_NORMALIZED)return a.a.normalized;
   if(n===this.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)return current.d.h[a.name];return 0;
  },
  getVertexAttribOffset:()=>0,bindBuffer(n,b){boundCopy=b;},
  getBufferParameter(){return gb.get(boundCopy).length;},
  getBufferSubData(p,q,d){bufferReads++;d.set(gb.get(boundCopy));if(fault==='byte'&&current.lane==='road'&&current.program.alt)d[211]^=1;},
  getAttachedShaders(p){return [{type:this.VERTEX_SHADER,s:p.V},{type:this.FRAGMENT_SHADER,s:p.F}];},
  getShaderParameter:(x)=>x.type,getShaderSource(x){shaderReads++;return fault==='source'&&current.program.alt?x.s+'\nfloat badCandidate=3.;':x.s;},
  getUniformLocation(p,n){
   if(n==='cameraPosition'){
    if(p.lane==='road'&&!(fault==='foreign-road-eye'&&!p.alt||fault==='foreign-zero-road-eye'&&p.alt))return null;
    if(p.lane==='ground'&&(fault==='missing-ground-eye'||fault==='missing-zero-ground-eye'&&p.alt))return null;
   }
   if(fault==='missing-projection'&&n==='projectionMatrix'&&p.lane==='road')return null;
   return {n};
  },
  getUniform(p,{n}){
   if(n==='projectionMatrix')return c.projectionMatrix.elements.map(Math.fround);
   if(n==='viewMatrix'){
    const q=c.matrixWorldInverse.elements.map(Math.fround);
    if(fault==='wrong-native-view'&&p.lane==='road')q[12]+=.125;return q;
   }
   if(n==='modelMatrix')return owner[p.lane].matrixWorld.toArray().map(Math.fround);
   if(n==='modelViewMatrix'){
    const q=new Matrix4().multiplyMatrices(c.matrixWorldInverse,owner[p.lane].matrixWorld).elements.map(Math.fround);
    if(fault==='wrong-native-MV'&&p.lane==='road')q[14]+=.25;return q;
   }
   if(n==='cameraPosition'){
    const q=c.matrixWorld.elements.slice(12,15).map(Math.fround);
    if(fault==='wrong-ground-eye'&&p.lane==='ground')q[1]+=.5;return q;
   }
   if(n==='aggregateMap')return fault==='agg-unit-drift'&&p.alt?2:1;
   if(n==='aggregateGain')return fault==='agg-gpu-gain'?.25:Math.fround(agg.aggregateGain.value);
   if(n==='aggregateEyeAGL')return fault==='agg-eye'?33:Math.fround(agg.aggregateEyeAGL.value);
   if(n.endsWith('Gain'))return fault==='gain'&&p.alt?1:0;
   const q=E[p.lane].metric;for(const x of ['Origin','Along','Across'])if(n.endsWith(x))return q[x.toLowerCase()].map(Math.fround);
   if(n==='kvRoadHalf')return Math.fround(q.halfWidthM);
   if(n==='roughBase')return .98;return 0;
  },
  clear(){},drawArrays(...d){this.drawers.push(d);},drawElements(...d){this.drawers.push(d);},
  drawArraysInstanced(){throw Error('not in mock profile');},drawElementsInstanced(){throw Error('not in mock profile');},drawRangeElements(){throw Error('not in mock profile');},
  readPixels(...a){readCount++;a.at(-1).set(colors);if(fault==='pixels'&&readCount===2)a.at(-1)[1234]=1;}
 };
 const state={bindTexture(target,h,slot){
  if(fault==='agg-cached-first'&&h===undefined&&!texSlots.has(slot)){texSlots.set(slot,blank);return;}
  const t=h===undefined?(fault==='agg-native-drift'&&current?.program.alt?foreign:blank):h;
  if(texSlots.get(slot)===t)return;
  G.activeTexture(slot);G.bindTexture(target,t);
 }};
 const r={state,getContext:()=>G,getRenderTarget:()=>null,xr:{isPresenting:false},shadowMap:{enabled:false},properties:{get:o=>bank.get(o)},
  renderBufferDirect(c,s,g,m,o,slot){
   const lane=kinds.find(k=>o===owner[k]);
   if(!lane){current={program:peerN.prog,d:{vao:peerN.vao},lane:'peer'};G.drawArrays(4,0,6);return;}
   const d=m===alt[lane]?programs[lane].a:programs[lane].old;current={program:d.program,d,lane};
   state.bindTexture(G.TEXTURE_2D,d.tx,G.TEXTURE0);
   if(cfg&&lane==='road'){
    const slot=G.TEXTURE0+(fault==='agg-unit-drift'&&d.program.alt?2:1);
    if(fault==='agg-direct-native'){G.activeTexture(slot);G.bindTexture(G.TEXTURE_2D,blank);}
    else{
     const h=loaded?(fault==='agg-active-alias'?foreign:aggregateTx):undefined;
     state.bindTexture(G.TEXTURE_2D,h,slot);
     if(fault==='agg-double')state.bindTexture(G.TEXTURE_2D,h,slot);
     if(fault==='agg-after-route'){G.activeTexture(slot);G.bindTexture(G.TEXTURE_2D,foreign);}
    }
   }
   G[E[lane].command.type](...E[lane].command.args);
  }};
 const base=r.renderBufferDirect,origDraw=G.drawArrays,f0=G.drawElements,origBind=G.bindTexture,stockBind=state.bindTexture;
 const draw=()=>{cursor++;G.clear(17664);
  for(const k of kinds){const o=owner[k];r.renderBufferDirect(c,s,o.geometry,o.material,o,null);}
  r.renderBufferDirect(c,s,peer.geometry,peer.material,peer,null);current=undefined;
 };
 const e={renderer:r,scene:s,camera:c,route:'kensington-broadway-low',view:3,flying:true,selected:true,opted:true};
 const frame={draw,holds:()=>true,stamp:()=>[pose,3,'flight']};
 const street={study:k=>({object:owner[k],original:mat[k],alternate:alt[k]})};
 return {r,G,base,origDraw,f0,e,street,frame,maps,owner,agg,origBind,stockBind,rawBinds,stats:()=>[cursor,bufferReads,readCount,shaderReads]};
}

test('exact enrolled stock bytes and lexical boundaries are mandatory',async()=>{
 assert.equal(lex('float a = x+ 3.;'),lex('float a=x+3.; // old'));
 assert.notEqual(lex('#define BAD\na=3;'),lex('#define BAD a=3;'));
 assert.notEqual(lex('a& &b'),lex('a&&b'));
 await freezeProfiles(Ref);await assert.rejects(()=>freezeProfiles({...Ref,road:{...Ref.road,vertex:Ref.road.vertex+'\n'}}));
});
test('one cold original, one each independent zero, one true restore; no positive before reviewer',async()=>{
 const a=device(),h=await createKensingtonNeutralHost(a.street,Ref,(p,r)=>p.review==='independent mock review');
 assert(h.cold(a.e,a.frame));
 const r=await h.receipts();assert(r);assert.equal(h.status().state,'evidence-only');assert.equal(h.status().witness,0);
 assert.equal(r.phases.length,4);assert.equal(new Set(r.phases.map(x=>x.rawBottomUpRGBASHA256)).size,1);
 assert.deepEqual(r.phases.map(x=>x.lanes.filter(y=>y.alternate).map(y=>y.lane)),[[],['road'],['ground'],[]]);
 assert.deepEqual(a.stats(),[4,28,4,16]);assert.equal(h.raw('original').length,3648000);
 assert.deepEqual(h.current(a.e),{});
 assert(!h.authorize({receiptSHA256:r.receiptSHA256,review:'unacknowledged',lanes:['road']}));
 assert(!h.authorize({receiptSHA256:'fake',review:'independent mock review',lanes:['road']}));
 assert(h.authorize({receiptSHA256:r.receiptSHA256,review:'independent mock review',lanes:['road']}));
 assert.deepEqual(Object.keys(h.current(a.e)),['road']);
 for(let i=0;i<8;i++)h.current(a.e);
 assert.deepEqual(a.stats(),[4,28,4,16]);assert.equal(a.r.renderBufferDirect,a.base);
 assert.equal(a.G.drawArrays,a.origDraw);assert.equal(a.G.drawElements,a.f0);
 const actual=h.archive('zero-road');assert(actual.owners[0].sources.vertex.includes('krSelected'));
 assert.equal(actual.owners[0].buffers.length,4);
 actual.owners[0].buffers[0].raw.fill(0);
 assert.notEqual(h.archive('zero-road').owners[0].buffers[0].raw.reduce((a,b)=>a+b,0),0);
 assert(Object.isFrozen(r.phases[0].lanes[0].raster));
 a.maps.road.needsUpdate=true;assert.deepEqual(h.current(a.e),{});
 h.close();assert.deepEqual(h.current(a.e),{});
});
test('no promotion on actual pixel change, foreign sampler, fake link source, bad VBO or nonzero artist uniform',async()=>{
 for(const fault of ['pixels','sampler','source','byte','gain']){
  const a=device(fault),h=await createKensingtonNeutralHost(a.street,Ref,()=>true);
  h.cold(a.e,a.frame);assert.equal(await h.receipts(),undefined);
  assert.equal(h.status().state,'held',fault);assert(h.status().hold&&h.status().witness===0);
  assert.deepEqual(h.current(a.e),{});assert(!h.authorize({receiptSHA256:'fake',review:'x',lanes:['road']}));
  assert.equal(a.r.renderBufferDirect,a.base);assert.equal(a.G.drawArrays,a.origDraw);
  const n=a.stats()[0];h.cold(a.e,a.frame);assert.equal(a.stats()[0],n+1);
  assert.equal(h.status().state,'held');h.close();
 }
});

test('unsupported preflight or throwing readiness uses original scene callback once, does not consume a warm',async()=>{
 const a=device(),h=await createKensingtonNeutralHost(a.street,Ref,()=>false);
 assert(!h.cold({...a.e,view:0},a.frame));
 assert(!h.cold(a.e,{...a.frame,holds(){throw Error('lost natural pose');}}));
 assert.equal(h.status().state,'idle');assert.deepEqual(a.stats(),[2,0,0,0]);h.close();
});

test('one accepted dry ordinary aggregate is the same actually observed r187 handle in all four arms',async()=>{
 const a=device('agg-cached-later'),h=await createKensingtonNeutralHost(a.street,Ref,()=>false);
 assert(h.cold(a.e,a.frame));const r=await h.receipts();assert(r);
 const agg=r.phases.map(p=>p.lanes.find(l=>l.lane==='road').samplers.find(x=>x.name==='aggregateMap'));
 assert(agg.every(x=>x.kind==='r187-inactive-aggregate'&&x.nativeGain===0&&x.unit===1));
 assert.deepEqual(agg.map(x=>x.route.observedNativeBind),[true,false,false,false]);
 assert.equal(new Set(agg.map(x=>x.handle)).size,1);
 assert.deepEqual(agg[0].params,[9728,9728,10497,10497,0,1000,0]);
 assert.equal(a.rawBinds.filter(x=>x[0]===33985).length,1);
 assert.equal(a.G.bindTexture,a.origBind);assert.equal(a.r.state.bindTexture,a.stockBind);
 assert.equal(h.archive('original').owners[0].textures.find(x=>x.name==='aggregateMap').kind,'r187-inactive-aggregate');
 assert(!h.authorize({receiptSHA256:r.receiptSHA256,review:'not allowed',lanes:['road']}));assert.deepEqual(h.current(a.e),{});
});

test('no inferred default handle, native rebind/unit drift, generic nullable sampler, or nonzero aggregate',async()=>{
 for(const fault of ['agg-cached-first','agg-direct-native','agg-after-route','agg-native-drift','agg-unit-drift',
 'agg-double','agg-undefined','agg-other-null','agg-ground-null','agg-cpu-gain','agg-minus-zero','agg-gpu-gain',
 'agg-filter','agg-eye','agg-sampler','agg-foreign-target','agg-active-alias']){
  const a=device(fault),h=await createKensingtonNeutralHost(a.street,Ref,()=>false);h.cold(a.e,a.frame);
  assert.equal(await h.receipts(),undefined,fault);assert.equal(h.status().state,'held',fault);
  assert.equal(h.status().witness,0);assert.equal(a.G.bindTexture,a.origBind);assert.equal(a.r.state.bindTexture,a.stockBind);
  assert.equal(a.r.renderBufferDirect,a.base);assert.deepEqual(h.current(a.e),{});
  assert(h.raw('original'));assert(h.raw('restored'));
 }
});

test('actual nonzero aggregate of a genuine loaded texture is not treated as inactive',async()=>{
 const a=device('agg-active-owner'),h=await createKensingtonNeutralHost(a.street,Ref,()=>false);
 assert(h.cold(a.e,a.frame));const r=await h.receipts();assert(r);
 for(const p of r.phases){
  const agg=p.lanes.find(l=>l.lane==='road').samplers.find(x=>x.name==='aggregateMap');
  assert.equal(agg.kind,'original-texture');assert.equal(agg.route,undefined);
 }
});

test('a separately approved dry epoch retires immediately upon real aggregate onboarding or nonzero gain',async()=>{
 for (const perturb of ['map','gain']){
  const a=device('agg-cached-later'),h=await createKensingtonNeutralHost(a.street,Ref,()=>true);
  assert(h.cold(a.e,a.frame));const r=await h.receipts();assert(r);
  assert(h.authorize({receiptSHA256:r.receiptSHA256,review:'isolated fixture test',lanes:['road']}));
  assert.deepEqual(Object.keys(h.current(a.e)),['road']);
  if(perturb==='map')a.agg.aggregateMap.value=new Texture();else a.agg.aggregateGain.value=.2;
  assert.deepEqual(h.current(a.e),{},perturb);
 }
});

test('closed shader proof distinguishes stock+zero Road transmission-off and active regular terrain',async()=>{
 const q=await freezeProfiles(Ref);
 assert.equal(q.road.eyeABI,'road-signed-no-transmission');assert.equal(q.ground.eyeABI,'ground-eye-uniform');
 const rd=Ref.road,gr=Ref.ground;
 const inject=rd.fragment.replace('#define STANDARD','#define STANDARD\n#define USE_TRANSMISSION');
 const escape=rd.fragment.replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',
  'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance + cameraPosition;');
 const groundNoEye=gr.fragment.replace('distance(cameraPosition,p)','distance(vec3(0.),p)');
 const roadVertexRead=rd.vertex+'\nvoid witness(){vec3 x=cameraPosition;}';
 for(const fn of [
  ()=>verifiedEyeABI('road',rd,{...rd,fragment:inject}),
  ()=>verifiedEyeABI('road',rd,{...rd,fragment:escape}),
  ()=>verifiedEyeABI('road',rd,{...rd,vertex:roadVertexRead}),
  ()=>verifiedEyeABI('ground',gr,{...gr,fragment:groundNoEye}),
  ()=>verifiedEyeABI('road',rd,gr),
 ])assert.throws(fn);
});

test('road-only proven absence derives a real F64 eye from exact uploaded P/V and preserves required ground eye',async()=>{
 const a=device('agg-cached-later'),h=await createKensingtonNeutralHost(a.street,Ref,()=>false);
 assert(h.cold(a.e,a.frame));const e=await h.receipts();assert(e);
 for(const phase of e.phases){
  const r=phase.lanes.find(l=>l.lane==='road'),g=phase.lanes.find(l=>l.lane==='ground');
  assert.equal(r.eyeABI,'road-signed-no-transmission');assert.equal(g.eyeABI,'ground-eye-uniform');
  assert.equal(r.matrices.camera,undefined);assert.deepEqual(g.matrices.camera,a.e.camera.matrixWorld.elements.slice(12,15).map(Math.fround));
  assert.deepEqual(r.matrices.V,a.e.camera.matrixWorldInverse.elements.map(Math.fround));
  assert.deepEqual(r.matrices.P,a.e.camera.projectionMatrix.elements.map(Math.fround));
  assert.deepEqual(r.matrices.roadEyeDerivedFromNativeViewF64,
   new Matrix4().fromArray(r.matrices.V).invert().elements.slice(12,15));
  assert.notDeepEqual(r.matrices.roadEyeDerivedFromNativeViewF64,g.matrices.camera);
  const I=new Matrix4().fromArray(r.matrices.roadProjectionInverseFromNativeF64)
   .multiply(new Matrix4().fromArray(r.matrices.P)).elements;
  assert(I.every((x,i)=>Math.abs(x-Number(i%5===0))<1e-12));
 }
 assert.equal(h.archive('zero-road').owners[0].eyeABI,'road-signed-no-transmission');
 assert.throws(()=>deriveNativeRoadEye(Array(16).fill(0),e.phases[0].lanes[0].matrices.V,a.e.camera));
});

test('wrong P/V/MV, affine or inverse, unexpected road-eye, missing or wrong ground-eye fail closed',async()=>{
 for(const fault of ['foreign-road-eye','foreign-zero-road-eye','missing-ground-eye','missing-zero-ground-eye','wrong-ground-eye',
 'missing-projection','wrong-native-view','wrong-native-MV','singular-native-view','cpu-world-eye','cpu-projection-inverse']){
  const a=device(fault),h=await createKensingtonNeutralHost(a.street,Ref,()=>false);h.cold(a.e,a.frame);
  assert.equal(await h.receipts(),undefined,fault);assert.equal(h.status().state,'held',fault);
  assert.equal(h.status().witness,0,fault);assert.deepEqual(h.current(a.e),{});assert(h.raw('original'));assert(h.raw('restored'));
  assert.equal(a.r.renderBufferDirect,a.base);
 }
});

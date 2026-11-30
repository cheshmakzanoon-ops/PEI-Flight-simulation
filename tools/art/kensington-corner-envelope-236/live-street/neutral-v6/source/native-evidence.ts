import {BufferAttribute,Matrix4,Texture,type Material,type WebGLRenderer,type Camera,type Mesh} from 'three';
import {LIVE_SCOPE,type Lane} from './street/renderer.ts';
import {graftLiveRoad} from './street/live-road.ts';
import {graftWorldVerge} from './street/verge.ts';
import type {AggregateBind,AggregateObserver} from './aggregate-bind.ts';
import {deriveNativeRoadEye,verifiedEyeABI,type EyeABI} from './camera-abi.ts';
type Text=Readonly<{vertex:string;fragment:string}>;
export type References=Readonly<Record<Lane,Text>>;
export type Study=Readonly<{object:Mesh;original:Material;alternate:Material}>;
export const LANES:readonly Lane[]=['road','ground'];
const utf8=new TextEncoder();
export const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
export const sha=async (a:Uint8Array)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',Uint8Array.from(a))),x=>x.toString(16).padStart(2,'0')).join('');
export const shaText=(s:string)=>sha(utf8.encode(s));
type TypeMap={position:number;normal:number;color:number;roadSurface:number;uv:number};
const loc:Record<Lane,Partial<TypeMap>>={road:{position:0,normal:1,color:3,roadSurface:4},ground:{position:0,uv:2}};
const names={road:['krOrigin','krAlong','krAcross','krGain'],ground:['kvOrigin','kvAlong','kvAcross','kvRoadHalf','kvGain']} as const;
const allowedUniform=(k:Lane,n:string)=>names[k].some(x=>x===n);
export const gainUniform=(k:Lane)=>k==='road'?'krGain':'kvGain';
/** Whitespace only; preserve token boundaries, preprocessor lines, operators and literal SSA. */
export function lex(source:string){
 const A=source.replace(/\/\*[\s\S]*?\*\//g,s=>s.replace(/[^\r\n]/g,' ')).replace(/\/\/[^\r\n]*/g,'').replace(/\\\r?\n/g,' ');
 const token=/[A-Za-z_][A-Za-z_0-9]*|(?:\d+\.\d*|\.\d+|\d+)(?:[Ee][+-]?\d+)?[uUfF]?|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|<<=|>>=|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\^\^|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|[^\s]/g;
 const out:string[]=[];
 for(const p of A.split(/\r?\n/)){
  const t=p.match(token)??[];
  if(t[0]==='#')out.push('\u0000',...t,'\u0000');
  else out.push(...t);
 }
 return out.join('\u001f');
}
function assertAggregateGate(f:string){
 const t=lex(f).split('\u001f'),gate=lex('if(aggregateGain>.0001&&aggregateEyeAGL<220.){').split('\u001f');
 const starts=t.flatMap((x,i)=>x==='if'&&gate.every((v,k)=>t[i+k]===v)?[i+gate.length]:[]);
 const all=t.flatMap((x,i)=>x==='aggregateMap'?[i]:[]);
 if(starts.length!==1||all.length!==3)throw Error('different dormant aggregate source predicate');
 const b=starts[0];let e=b,depth=1;
 for(;e<t.length&&depth;e++){if(t[e]==='{')depth++;if(t[e]==='}')depth--;}
 if(depth||all[0]>=b||t[all[0]-1]!=='sampler2D'||t[all[0]+1]!==';'||
    !all.slice(1).every(i=>i>=b&&i<e&&t[i-2]==='textureGrad'&&t[i-1]==='('&&t[i+1]===','))
  throw Error('aggregate sample escaped the exact original gain block');
}
export async function freezeProfiles(ref:References){
 if(!globalThis.crypto?.subtle)throw Error('no exact cryptographic receipt source');
 for(const n of LANES){
  const {vertex,fragment}=ref[n],p=LIVE_SCOPE.owners[n].shader;
  if(await shaText(vertex)!==p.vertex||await shaText(fragment)!==p.fragment)throw Error('wrong signed stock shader bytes '+n);
 }
 return Object.freeze(Object.fromEntries(LANES.map(l=>{
  const original=Object.freeze({...ref[l]});
  if(l==='road')assertAggregateGate(original.fragment);
  const {vertexShader,fragmentShader}=l==='road'?graftLiveRoad(original.vertex,original.fragment,true):graftWorldVerge(original.vertex,original.fragment);
  if(l==='road')assertAggregateGate(fragmentShader);
  const eyeABI=verifiedEyeABI(l,original,{vertex:vertexShader,fragment:fragmentShader});
  return [l,Object.freeze({original,eyeABI,neutral:Object.freeze({vertex:lex(vertexShader),fragment:lex(fragmentShader)})})];
 }))) as Readonly<Record<Lane,Readonly<{original:Text;neutral:Text;eyeABI:EyeABI}>>>;
}
export type Profiles=Awaited<ReturnType<typeof freezeProfiles>>;
export function rasterCap(gl:WebGL2RenderingContext){
 const t=gl.getContextAttributes();
 if(gl.isContextLost()||!t?.alpha||!t.antialias||gl.drawingBufferWidth!==1200||gl.drawingBufferHeight!==760||
  gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||
  gl.getParameter(gl.SAMPLES)!==4)return false;
 return [gl.RED_BITS,gl.GREEN_BITS,gl.BLUE_BITS,gl.ALPHA_BITS,gl.DEPTH_BITS]
 .map(p=>gl.getParameter(p)).every((v,i)=>v===(i===4?24:8));
}
type Param=(p:number)=>unknown;
const bool=(a:unknown)=>a===true;
export function verifyRaster(gl:WebGL2RenderingContext,lane:Lane){
 const p:Param=x=>gl.getParameter(x),s=LIVE_SCOPE.owners[lane].layout;
 const mask=Array.from(p(gl.COLOR_WRITEMASK) as boolean[]),view=Array.from(p(gl.VIEWPORT) as Int32Array);
 if(!same(mask,[true,true,true,true])||!same(view,[0,0,1200,760])||
    !gl.isEnabled(gl.DEPTH_TEST)||!bool(p(gl.DEPTH_WRITEMASK))||
    gl.isEnabled(gl.BLEND)!==s.blend||gl.isEnabled(gl.CULL_FACE)!==s.cull||
    gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE)!==s.a2c||gl.isEnabled(gl.POLYGON_OFFSET_FILL)!==s.offset||
    p(gl.DEPTH_FUNC)!==s.depthFunc||p(gl.FRONT_FACE)!==gl.CCW||gl.isEnabled(gl.SCISSOR_TEST)||
    (s.cull&&p(gl.CULL_FACE_MODE)!==gl.BACK))throw Error('wrong old road/ground raster '+lane);
 if(s.offset&&(p(gl.POLYGON_OFFSET_FACTOR)!==-2||p(gl.POLYGON_OFFSET_UNITS)!==-2))throw Error('wrong inherited polygon offset');
 if(s.blend&&!same([p(gl.BLEND_EQUATION_RGB),p(gl.BLEND_SRC_RGB),p(gl.BLEND_DST_RGB),
  p(gl.BLEND_EQUATION_ALPHA),p(gl.BLEND_SRC_ALPHA),p(gl.BLEND_DST_ALPHA)],[gl.FUNC_ADD,gl.ONE,gl.ZERO,gl.FUNC_ADD,gl.ZERO,gl.ONE]))
  throw Error('wrong inherited scene-alpha coverage');
 return Object.freeze({view,mask,depth:p(gl.DEPTH_FUNC),...s});
}
const num=(x:unknown):readonly(number|boolean)[]=>{
 if(typeof x==='number'||typeof x==='boolean')return [x];
 if(!x||typeof x!=='object'||!('length'in x))throw Error('bound native uniforms are not addressable');
 return Array.from(x as ArrayLike<number|boolean>);
};
const readUniform=(g:WebGL2RenderingContext,p:WebGLProgram,n:string)=>{
 const place=g.getUniformLocation(p,n);if(!place)throw Error('missing live linked uniform '+n);
 return num(g.getUniform(p,place));
};
function compareMatrix(g:WebGL2RenderingContext,p:WebGLProgram,n:string,f:readonly number[]){
 const got=readUniform(g,p,n);if(!same(got,f.map(Math.fround)))throw Error('actual uploaded matrix/vector drift '+n);
 return [...got];
}
function actualMatrices(g:WebGL2RenderingContext,p:WebGLProgram,kind:Lane,o:Mesh,c:Camera,eyeABI:EyeABI,cold:boolean){
 const d:Record<string,(number|boolean)[]>={};
 d.P=compareMatrix(g,p,'projectionMatrix',c.projectionMatrix.elements);
 d.M=compareMatrix(g,p,'modelMatrix',o.matrixWorld.elements);
 d.V=compareMatrix(g,p,'viewMatrix',c.matrixWorldInverse.elements);
 if(kind==='road'){
  d.MV=compareMatrix(g,p,'modelViewMatrix',new Matrix4().multiplyMatrices(c.matrixWorldInverse,o.matrixWorld).elements);
  if(eyeABI!=='road-signed-no-transmission'||g.getUniformLocation(p,'cameraPosition')!==null)
   throw Error('unexpected active cameraPosition on the exact signed no-transmission road');
  if(cold)Object.assign(d,deriveNativeRoadEye(d.P,d.V,c));
 }else{
  if(eyeABI!=='ground-eye-uniform')throw Error('no original ground native eye contract');
  d.camera=compareMatrix(g,p,'cameraPosition',c.matrixWorld.elements.slice(12,15));
 }
 return d;
}
type BufferRecord={name:string;handle:WebGLBuffer;index:number;type:number;size:number;stride:number;normalized:boolean;
 length:number;sha:string;raw?:Uint8Array};
function matchUniforms(u:UniformRecord[],v:UniformRecord[]){
 return u.length===v.length&&u.every((a,i)=>a.name===v[i].name&&a.type===v[i].type&&same(a.value,v[i].value));
}
function liveSource(gl:WebGL2RenderingContext,p:WebGLProgram):Text{
 const a=(gl.getAttachedShaders(p)??[]).map(o=>[gl.getShaderParameter(o,gl.SHADER_TYPE),gl.getShaderSource(o)] as const);
 const V=a.find(([t])=>t===gl.VERTEX_SHADER)?.[1],F=a.find(([t])=>t===gl.FRAGMENT_SHADER)?.[1];
 if(a.length!==2||!V||!F)throw Error('no actual linked full shader source');
 return {vertex:V,fragment:F};
}
function laneBuffers(g:WebGL2RenderingContext,p:WebGLProgram,k:Lane,alt:boolean,o:Mesh,cold:boolean):BufferRecord[]{
 const cfg=LIVE_SCOPE.owners[k].lanes,bindings=Object.entries(cfg);
 const expected=new Set(bindings.filter(([n])=>n!=='index').map(([n])=>n));
 const active=g.getProgramParameter(p,g.ACTIVE_ATTRIBUTES) as number;
 if(!Number.isInteger(active)||active<expected.size||active>expected.size+(k==='road'&&alt?1:0))throw Error('unexpected native attribute roster');
 for(let i=0;i<active;i++){
  const a=g.getActiveAttrib(p,i);
  if(!a)throw Error('unknown active attribute');
  if(k==='road'&&alt&&a.name==='gl_VertexID'){
   if(a.type!==g.INT||a.size!==1||g.getAttribLocation(p,a.name)!==-1)throw Error('foreign native builtin');
  }else if(!expected.delete(a.name))throw Error('unknown or duplicate actual road attribute '+a.name);
 }
 if(expected.size)throw Error('missing known native attribute');
 const was=g.getParameter(g.COPY_READ_BUFFER_BINDING) as WebGLBuffer|null,used=new Set<WebGLBuffer>();
 try{
  return bindings.map(([name,q])=>{
   const a=name==='index'?o.geometry.index:o.geometry.getAttribute(name);
   if(!(a instanceof BufferAttribute)||a.count!==q.count||a.array.constructor.name!==q.type||a.version!==q.version||a.itemSize!==q.size)
    throw Error('no exact CPU owner lane '+name);
   const f=a.array.BYTES_PER_ELEMENT;
   const type=q.type==='Float32Array'?g.FLOAT:q.type==='Int8Array'?g.BYTE:g.UNSIGNED_SHORT;
   let stride=f*q.size,h:WebGLBuffer|null,idx=-1;
   if(name==='index'){h=g.getParameter(g.ELEMENT_ARRAY_BUFFER_BINDING);stride=0;}
   else{
    idx=g.getAttribLocation(p,name);
    const get=(x:number)=>g.getVertexAttrib(idx,x);
    if(idx<0||idx!==loc[k][name as keyof TypeMap]||!get(g.VERTEX_ATTRIB_ARRAY_ENABLED)||
       get(g.VERTEX_ATTRIB_ARRAY_SIZE)!==q.size||get(g.VERTEX_ATTRIB_ARRAY_TYPE)!==type||
       !!get(g.VERTEX_ATTRIB_ARRAY_NORMALIZED)!==q.normalized||!!get(g.VERTEX_ATTRIB_ARRAY_INTEGER)||
       get(g.VERTEX_ATTRIB_ARRAY_STRIDE)!==stride||get(g.VERTEX_ATTRIB_ARRAY_DIVISOR)!==0||
       g.getVertexAttribOffset(idx,g.VERTEX_ATTRIB_ARRAY_POINTER)!==0)throw Error('actual old VAO state differs '+name);
    h=get(g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
   }
   if(!h||used.has(h)||!g.isBuffer(h))throw Error('missing/aliased native lane buffer '+name);used.add(h);
   let raw:Uint8Array|undefined;
   if(cold){
    g.bindBuffer(g.COPY_READ_BUFFER,h);
    if(g.getBufferParameter(g.COPY_READ_BUFFER,g.BUFFER_SIZE)!==a.array.byteLength)throw Error('native buffer extent differs '+name);
    raw=new Uint8Array(a.array.byteLength);g.getBufferSubData(g.COPY_READ_BUFFER,0,raw);
   }
   return {name,handle:h,index:idx,type,size:q.size,stride,normalized:q.normalized,length:a.array.byteLength,sha:q.sha256,raw};
  });
 }finally{if(cold)g.bindBuffer(g.COPY_READ_BUFFER,was);}
}
type UniformRecord={name:string;type:number;value:readonly(number|boolean)[]};
type U={value:unknown};
type CommonSampler={name:string;unit:number;handle:WebGLTexture;wrapper:U;queryType:number;binding:number;config:readonly number[]};
type Sampler=CommonSampler&(
 {kind:'original-texture';texture:Texture;source:Texture['source'];revision:number;sourceRevision:number;wire:Texture['source']['data']}|
 {kind:'r187-inactive-aggregate';gain:U;eye:U;route:AggregateBind});
type Bank=Record<string,U>;
const bank=(r:WebGLRenderer,m:Material)=>(r.properties.get(m) as {uniforms?:Bank}).uniforms;
function samplerBinding(gl:WebGL2RenderingContext,type:number):{queryType:number;binding:number}|undefined{
 if([gl.SAMPLER_2D,gl.SAMPLER_2D_SHADOW,gl.INT_SAMPLER_2D,gl.UNSIGNED_INT_SAMPLER_2D].some(x=>x===type))return {queryType:gl.TEXTURE_2D,binding:gl.TEXTURE_BINDING_2D};
 if([gl.SAMPLER_CUBE,gl.SAMPLER_CUBE_SHADOW,gl.INT_SAMPLER_CUBE,gl.UNSIGNED_INT_SAMPLER_CUBE].some(x=>x===type))return {queryType:gl.TEXTURE_CUBE_MAP,binding:gl.TEXTURE_BINDING_CUBE_MAP};
}
function samplerConfig(g:WebGL2RenderingContext,target:number){
 return [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER,g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T].map(v=>g.getTexParameter(target,v) as number);
}
function aggregateNumbers(g:WebGL2RenderingContext,p:WebGLProgram,gain:U,eye:U){
 if(!gain||!eye||!Object.is(gain.value,0)||typeof eye.value!=='number'||!Number.isFinite(eye.value)||eye.value<0||
    !same(readUniform(g,p,'aggregateGain'),[0])||!same(readUniform(g,p,'aggregateEyeAGL'),[Math.fround(eye.value)]))
  throw Error('inactive aggregate requires exact CPU and native positive zero gain and the original eye');
}
function emptyConfig(g:WebGL2RenderingContext){
 const t=g.TEXTURE_2D;
 return [...samplerConfig(g,t),g.getTexParameter(t,g.TEXTURE_BASE_LEVEL),g.getTexParameter(t,g.TEXTURE_MAX_LEVEL),
  g.getTexParameter(t,g.TEXTURE_COMPARE_MODE)] as number[];
}
function uniforms(g:WebGL2RenderingContext,r:WebGLRenderer,p:WebGLProgram,m:Material,k:Lane,alt:boolean,observer:AggregateObserver){
 const own=bank(r,m),a:UniformRecord[]=[],b:Sampler[]=[];
 if(!own)throw Error('original Three material uniforms are not actually enrolled');
 const old=g.getParameter(g.ACTIVE_TEXTURE) as number,used=new Set<string>();
 try{
  for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS) as number;i<n;i++){
   const row=g.getActiveUniform(p,i);
   if(!row||row.size<1||row.size>256)throw Error('native invalid linked uniform roster');
   for(let j=0;j<row.size;j++){
    if(row.size>1&&!row.name.includes('[0]'))throw Error('native unsupported active array layout');
    const label=row.size===1?row.name:row.name.replace('[0]','['+j+']');
    if(used.has(label))throw Error('native duplicate uniform');used.add(label);
    if(allowedUniform(k,label)){
     if(!alt)throw Error('original unexpectedly has authored uniform '+label);continue;
    }
    const value=readUniform(g,p,label),target=samplerBinding(g,row.type);
    if(!target){
     if(([g.SAMPLER_3D,g.SAMPLER_2D_ARRAY,g.SAMPLER_2D_ARRAY_SHADOW,g.INT_SAMPLER_3D,
        g.INT_SAMPLER_2D_ARRAY,g.UNSIGNED_INT_SAMPLER_3D,g.UNSIGNED_INT_SAMPLER_2D_ARRAY] as readonly number[]).includes(row.type))
      throw Error('unattested active native sampler architecture '+label);
     a.push({name:label,type:row.type,value});continue;
    }
    const unit=value[0];
    if(row.size!==1||typeof unit!=='number'||!Number.isInteger(unit)||unit<0||unit>=g.getParameter(g.MAX_COMBINED_TEXTURE_IMAGE_UNITS))
     throw Error('unsupported sampler slots in original profile '+label);
    const wrapper=own[label],t=wrapper?.value;
    const r187Null=k==='road'&&label==='aggregateMap'&&row.name==='aggregateMap'&&row.type===g.SAMPLER_2D&&row.size===1&&t===null;
    if(!(t instanceof Texture)&&!r187Null)throw Error('unattested sampler owner or placeholder '+label);
    g.activeTexture(g.TEXTURE0+unit);
    const h=g.getParameter(target.binding) as WebGLTexture|null;
    if(!h||!g.isTexture(h)||g.getParameter(g.SAMPLER_BINDING)!==null)
     throw Error('wrong live stock texture/SAMPLER binding '+label);
    const q={name:label,unit,handle:h,wrapper,queryType:target.queryType,binding:target.binding};
    if(r187Null){
     const gain=own.aggregateGain,eye=own.aggregateEyeAGL;
     const mat=(r.properties.get(m) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
     if(mat!==p)throw Error('inactive aggregate did not come from current owned road program');
     aggregateNumbers(g,p,gain,eye);
     const config=emptyConfig(g);
     if(!same(config,[g.NEAREST,g.NEAREST,g.REPEAT,g.REPEAT,0,1000,g.NONE]))throw Error('not the original r187 empty 2D texture state');
     b.push({...q,kind:'r187-inactive-aggregate',gain,eye,config,route:observer.prove(m,unit,h)});
     continue;
    }
    if(!(t instanceof Texture)||h!==(r.properties.get(t) as {__webglTexture?:WebGLTexture}).__webglTexture)
     throw Error('wrong live stock texture owner '+label);
    b.push({...q,kind:'original-texture',texture:t,source:t.source,revision:t.version,sourceRevision:t.source.version,
     wire:t.source.data,config:samplerConfig(g,target.queryType)});
   }
  }
 }finally{g.activeTexture(old);}
 return {scalars:a.sort((a,b)=>a.name.localeCompare(b.name)),samplers:b.sort((a,b)=>a.name.localeCompare(b.name))};
}
const sameSampler=(a:Sampler,b:Sampler)=>a.name===b.name&&a.handle===b.handle&&
 a.queryType===b.queryType&&a.binding===b.binding&&same(a.config,b.config)&&
 (a.kind==='r187-inactive-aggregate'?b.kind===a.kind&&a.unit===b.unit&&a.wrapper===b.wrapper&&a.gain===b.gain&&a.eye===b.eye:
  b.kind===a.kind&&a.texture===b.texture&&a.source===b.source&&a.wire===b.wire&&a.revision===b.revision&&a.sourceRevision===b.sourceRevision);
export function samePhysical(a:Leaf,b:Leaf){
 return a.binds.length===b.binds.length&&a.binds.every((q,i)=>q.name===b.binds[i].name&&q.handle===b.binds[i].handle&&q.index===b.binds[i].index)&&
  a.samplers.length===b.samplers.length&&a.samplers.every((q,i)=>sameSampler(q,b.samplers[i]))&&matchUniforms(a.scalars,b.scalars)&&
  same(Object.keys(a.matrices),Object.keys(b.matrices))&&Object.keys(a.matrices).every(k=>same(a.matrices[k],b.matrices[k]))&&
  JSON.stringify(a.raster)===JSON.stringify(b.raster);
}
function candidateChart(gl:WebGL2RenderingContext,p:WebGLProgram,k:Lane,gain:0|1){
 const d=LIVE_SCOPE.owners[k].metric,a=k==='ground'?'kv':'kr';
 for(const [name,arr]of [['Origin',d.origin],['Along',d.along],['Across',d.across]] as const)
  compareMatrix(gl,p,a+name,arr);
 if(k==='ground')compareMatrix(gl,p,'kvRoadHalf',[d.halfWidthM]);
 if(!same(readUniform(gl,p,gainUniform(k)),[gain]))throw Error('non-neutral or unissued native gain');
}
export type Leaf=Readonly<{lane:Lane;alternate:boolean;program:WebGLProgram;vao:WebGLVertexArrayObject;binds:BufferRecord[];
 source:Text;eyeABI:EyeABI;samplers:Sampler[];scalars:UniformRecord[];matrices:ReturnType<typeof actualMatrices>;raster:ReturnType<typeof verifyRaster>}>;
export function coldLeaf(g:WebGL2RenderingContext,r:WebGLRenderer,c:Camera,s:Study,k:Lane,alt:boolean,profiles:Profiles,observer:AggregateObserver):Leaf{
 if(!rasterCap(g))throw Error('unsupported physical compositor raster');
 const p=g.getParameter(g.CURRENT_PROGRAM) as WebGLProgram|null,v=g.getParameter(g.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
 if(!p||!v||!g.isProgram(p)||!g.isVertexArray(v)||!g.getProgramParameter(p,g.LINK_STATUS))throw Error('missing actual original/zero program and VAO');
 const text=liveSource(g,p),x=profiles[k];
 if(alt?(lex(text.vertex)!==x.neutral.vertex||lex(text.fragment)!==x.neutral.fragment):
         (text.vertex!==x.original.vertex||text.fragment!==x.original.fragment))throw Error('wrong actual linked signed source '+k);
 const m=alt?s.alternate:s.original;
 if(alt)candidateChart(g,p,k,0);
 const u=uniforms(g,r,p,m,k,alt,observer),matrices=actualMatrices(g,p,k,s.object,c,x.eyeABI,true),raster=verifyRaster(g,k),a=laneBuffers(g,p,k,alt,s.object,true);
 if(g.getError()!==g.NO_ERROR)throw Error('native GL error before new paint');
 return {lane:k,alternate:alt,program:p,vao:v,source:text,eyeABI:x.eyeABI,samplers:u.samplers,scalars:u.scalars,matrices,raster,binds:a};
}
/** No shader or pixel read, CPU/VBO byte copy or hashing in steady operation. */
export function currentTextureOwners(r:WebGLRenderer,m:Material,a:readonly Sampler[]){
 const u=bank(r,m);
 return !!u&&a.every(s=>u[s.name]===s.wrapper&&
  (s.kind==='r187-inactive-aggregate'?s.wrapper.value===null&&u.aggregateGain===s.gain&&u.aggregateEyeAGL===s.eye&&
    Object.is(s.gain.value,0)&&typeof s.eye.value==='number'&&Number.isFinite(s.eye.value)&&s.eye.value>=0:
   s.wrapper.value===s.texture&&s.texture.version===s.revision&&s.texture.source===s.source&&
    s.source.version===s.sourceRevision&&s.source.data===s.wire&&
    (r.properties.get(s.texture) as {__webglTexture?:WebGLTexture}).__webglTexture===s.handle));
}
export function eligibleSteadyLeaf(g:WebGL2RenderingContext,r:WebGLRenderer,c:Camera,s:Study,a:Leaf){
 if(!a.alternate||!rasterCap(g)||g.getParameter(g.CURRENT_PROGRAM)!==a.program||
    g.getParameter(g.VERTEX_ARRAY_BINDING)!==a.vao||
    !currentTextureOwners(r,s.alternate,a.samplers))return false;
 const k=a.lane;
 // Same enrolled VAO/program; never walks all active attributes or copies
 // VBO data in a live frame. These are the four (or two + EBO) exact handles.
 if(!a.binds.every(q=>q.index<0?g.getParameter(g.ELEMENT_ARRAY_BUFFER_BINDING)===q.handle:
    g.getVertexAttrib(q.index,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)===q.handle))return false;
 actualMatrices(g,a.program,k,s.object,c,a.eyeABI,false);verifyRaster(g,k);candidateChart(g,a.program,k,1);
 const prior=g.getParameter(g.ACTIVE_TEXTURE) as number;
 try{
  for(const q of a.samplers){
   const unit=readUniform(g,a.program,q.name);
   if(!same(unit,[q.unit]))return false;
   g.activeTexture(g.TEXTURE0+q.unit);
   if(g.getParameter(q.binding)!==q.handle||g.getParameter(g.SAMPLER_BINDING)!==null)return false;
   if(q.kind==='r187-inactive-aggregate'){
    aggregateNumbers(g,a.program,q.gain,q.eye);
    if(!same(emptyConfig(g),q.config))return false;
   }else if(!same(samplerConfig(g,q.queryType),q.config))return false;
  }
 }finally{g.activeTexture(prior);}
 return g.getError()===g.NO_ERROR;
}

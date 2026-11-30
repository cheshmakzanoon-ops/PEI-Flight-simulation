/** Local viewer measurement only. Examines the actual currently submitted road leaf; no graphics driver. */
import type {Matrix4,WebGLRenderer,Texture} from 'three';
import {LANES} from './seat-carrier.ts';
type MInput=Readonly<{P:Matrix4;MV:Matrix4;phase:string;gain:number;mark:number;expectedData:readonly ArrayBufferView[];grain:Texture}>;
const U=new WeakMap<object,number>();let seq=0;
const ownerId=(x:object)=>{if(!U.has(x))U.set(x,++seq);return U.get(x)!;};
function sameF32(a:unknown,b:readonly number[]){
 return a instanceof Float32Array&&b.length===a.length&&b.every((v,i)=>Math.fround(v)===a[i]);
}
export function currentRoadLeaf(gl:WebGL2RenderingContext,r:WebGLRenderer,K:MInput){
 const prog=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null,vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
 if(!prog||!vao||!gl.getProgramParameter(prog,gl.LINK_STATUS)||gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||
    gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||gl.getError()!==gl.NO_ERROR)throw Error('road not in a live default-framebuffer program/VAO');
 const p=gl.getUniformLocation(prog,'projectionMatrix'),v=gl.getUniformLocation(prog,'modelViewMatrix');
 if(!p||!v||!sameF32(gl.getUniform(prog,p),K.P.toArray())||!sameF32(gl.getUniform(prog,v),K.MV.toArray()))
  throw Error('wrong native projection/modelView for road');
 const shader=(gl.getAttachedShaders(prog)??[]).map(q=>[gl.getShaderParameter(q,gl.SHADER_TYPE),gl.getShaderSource(q)] as const);
 const vertex=shader.find(([i])=>i===gl.VERTEX_SHADER)?.[1],fragment=shader.find(([i])=>i===gl.FRAGMENT_SHADER)?.[1];
 if(shader.length!==2||!vertex||!fragment||!vertex.startsWith('#version 300 es')||!fragment.startsWith('#version 300 es'))throw Error('road shader source missing');
 const alt=K.phase!=='original'&&K.phase!=='restore';
 if(vertex.includes('sfRoadST')!==alt||fragment.includes('sfRoadGrain')!==alt)throw Error('wrong native road program ownership');
 const gn=gl.getUniformLocation(prog,'sfRoadGain'),wn=gl.getUniformLocation(prog,'sfRoadWitness'),sn=gl.getUniformLocation(prog,'sfRoadGrain');
 const gain=gn&&gl.getUniform(prog,gn),mark=wn&&gl.getUniform(prog,wn);
 let sampler:null|number=null;
 if(alt){
  if(!gn||!wn||!sn||gain!==K.gain||mark!==K.mark)throw Error('wrong native road optical phase');
  const unit=gl.getUniform(prog,sn),prior=gl.getParameter(gl.ACTIVE_TEXTURE);
  if(!Number.isSafeInteger(unit)||unit<0||unit>=gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS))throw Error('bad native atlas unit');
  try{
   gl.activeTexture(gl.TEXTURE0+unit);
   const texture=gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture|null;
   const owned=(r.properties.get(K.grain) as {__webglTexture?:WebGLTexture}).__webglTexture;
   if(!texture||texture!==owned||gl.getParameter(gl.SAMPLER_BINDING)!==null||
    gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER)!==gl.LINEAR_MIPMAP_LINEAR||
    gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER)!==gl.LINEAR||
    gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S)!==gl.REPEAT||gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T)!==gl.REPEAT)
    throw Error('wrong actual bounded matte aggregate texture');
   sampler=ownerId(texture);
  }finally{gl.activeTexture(prior);}
 }else if(gn||wn||sn)throw Error('stock road linked authored uniforms');
 const pin=gl.getParameter(gl.COPY_READ_BUFFER_BINDING),bound=new Set<WebGLBuffer>();
 let lanes;
 try{
  if(gl.getProgramParameter(prog,gl.ACTIVE_ATTRIBUTES)!==3)throw Error('unexpected extra road GPU attributes');
  lanes=LANES.map((name,i)=>{
   const index=gl.getAttribLocation(prog,name);
   const get=(a:number)=>gl.getVertexAttrib(index,a);
   if(index<0||!get(gl.VERTEX_ATTRIB_ARRAY_ENABLED)||get(gl.VERTEX_ATTRIB_ARRAY_SIZE)!==3||
    get(gl.VERTEX_ATTRIB_ARRAY_TYPE)!==gl.FLOAT||get(gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)||get(gl.VERTEX_ATTRIB_ARRAY_INTEGER)||
    get(gl.VERTEX_ATTRIB_ARRAY_DIVISOR)!==0||get(gl.VERTEX_ATTRIB_ARRAY_STRIDE)!==12||
    gl.getVertexAttribOffset(index,gl.VERTEX_ATTRIB_ARRAY_POINTER)!==0)throw Error('wrong actual road GPU attribute '+name);
   const data=get(gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
   if(!data||bound.has(data))throw Error('wrong road GPU vertex buffer '+name);bound.add(data);
   gl.bindBuffer(gl.COPY_READ_BUFFER,data);
   const expected=new Uint8Array(K.expectedData[i].buffer,K.expectedData[i].byteOffset,K.expectedData[i].byteLength);
   const got=new Uint8Array(expected.length);
   if(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)!==expected.length)throw Error('wrong road GPU buffer extent '+name);
   gl.getBufferSubData(gl.COPY_READ_BUFFER,0,got);
   if(!got.every((x,i)=>x===expected[i]))throw Error('wrong road GPU buffer bytes '+name);
   return {name,loc:index,handle:ownerId(data),bytes:got.length,stride:12,componentType:gl.FLOAT,offset:0,normalized:false};
  });
 }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,pin);}
 if(gl.getError()!==gl.NO_ERROR||!gl.isEnabled(gl.DEPTH_TEST)||!gl.getParameter(gl.DEPTH_WRITEMASK)||
  !gl.isEnabled(gl.CULL_FACE)||gl.getParameter(gl.CULL_FACE_MODE)!==gl.BACK||gl.isEnabled(gl.BLEND)||gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE)||
  gl.isEnabled(gl.POLYGON_OFFSET_FILL)||gl.getParameter(gl.FRONT_FACE)!==gl.CCW||
  !(gl.getParameter(gl.COLOR_WRITEMASK) as boolean[]).every(Boolean))throw Error('original native road raster state differs');
 return {program:ownerId(prog),vao:ownerId(vao),gain,mark,sampler,binds:lanes,primitive:[gl.TRIANGLES,0,162],
  matrices:{P:Array.from(gl.getUniform(prog,p) as Float32Array),MV:Array.from(gl.getUniform(prog,v) as Float32Array)},
  depthFunc:gl.getParameter(gl.DEPTH_FUNC),attributesChecked:true,oldSource:!alt,
  sources:{vertex,fragment}};
}

/**
 * Detached DATA-ONLY diagnostic for a future explicitly approved WebGL2 run.
 * Supply a NEW, never-presented canvas; do not pass a playback renderer or share its context.
 * No calls at import time. RASTERIZER_DISCARD excludes fragment/raster/coverage/colour output.
 */
import type * as Three from 'three';
import {originalDataTexture,makeAddressProbe} from './data-textures.mts';
export const vertex=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D directions;
uniform highp usampler2D addresses;
uniform int adversary;
flat out highp uvec4 literalWords;
flat out highp uvec4 indirectWords;
flat out highp uvec4 evidence;
ivec2 xy(uint n){return ivec2(int(n&255u),int(n>>8u));}
void main(){
 uint i=uint(gl_VertexID);
 uint sampled=texelFetch(addresses,xy(i),0).r;
 literalWords=floatBitsToUint(texelFetch(directions,xy(i),0));
 uint f=i<8190u?0u:(i<16380u?1u:(i<42764u?2u:3u));
 uint z=i%6u,g=1u+(i%511u),k=sampled;
 if(adversary==1)k|=0x40000000u;
 if(adversary==2)z=(z+1u)%6u;
 if(adversary==3)g=1u+g%511u;
 if(adversary==4)f=(f+1u)%4u;
 if(adversary==5)k&=0xffff0000u;
 if(adversary==6)k&=0x7fffffffu;
 if(adversary==7)k=(k&0xffff0000u)|65535u;
 uint p=k&65535u, count=f<2u?8190u:26384u;
 bool ok=(k>>31u)==1u&&((k>>30u)&1u)==0u&&((k>>27u)&7u)==z
        &&((k>>25u)&3u)==f&&((k>>16u)&511u)==g&&p>0u&&p<=count;
 indirectWords=uvec4(0);uint address=0xffffffffu;
 if(ok){uint off=f==0u?0u:(f==1u?8190u:(f==2u?16380u:42764u));address=off+p-1u;
        indirectWords=floatBitsToUint(texelFetch(directions,xy(address),0));}
 evidence=uvec4(sampled,ok?1u:0u,address,i);
 gl_Position=vec4(0.,0.,0.,1.);gl_PointSize=1.;
}`;
export const fragment=`#version 300 es
precision highp float;out vec4 unusedColor;
void main(){unusedColor=vec4(0.);}
`;
export const CASES=Object.freeze(['exact','wood','other-slot','stale-generation','wrong-family','zero-leaf','invalid-bit','oversize-leaf']);
const TOTAL=256*271,VALID=69148,STRIDE=12;
const must=(v:unknown,s:string)=>{if(!v)throw Error(s);};
export async function checkTransport(T:typeof Three,canvas:HTMLCanvasElement,bytes:Uint8Array){
 // The function never binds any active game's framebuffer or starts RAF.
 must(canvas.width===1&&canvas.height===1,'use a separate one-pixel data-only canvas');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
 if(!gl||gl.isContextLost())throw Error('isolated WebGL2 unavailable');
 const clean=()=>must(gl.getError()===gl.NO_ERROR&&!gl.isContextLost(),'native GL error or lost context');
 let renderer:Three.WebGLRenderer|undefined,table:Three.DataTexture|undefined,ids:Three.DataTexture|undefined;
 let p:WebGLProgram|null=null,vs:WebGLShader|null=null,fs:WebGLShader|null=null,vao:WebGLVertexArrayObject|null=null,tf:WebGLTransformFeedback|null=null,result:WebGLBuffer|null=null;
 const nativeHas=(n:WebGLTexture,id:number)=>{gl.activeTexture(gl.TEXTURE0+id);gl.bindTexture(gl.TEXTURE_2D,n);
  for(const [k,v]of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_IMMUTABLE_LEVELS,1]])must(gl.getTexParameter(gl.TEXTURE_2D,k)===v,'unexpected native sampler or immutable level');must(gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_IMMUTABLE_FORMAT),'texture storage must be immutable');};
 try{
  renderer=new T.WebGLRenderer({canvas,context:gl});clean();
  must(gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>=2&&gl.getParameter(gl.MAX_TRANSFORM_FEEDBACK_INTERLEAVED_COMPONENTS)>=STRIDE,'missing typed vertex-transport support');
  must((gl.getShaderPrecisionFormat(gl.VERTEX_SHADER,gl.HIGH_FLOAT)?.precision??0)>=23,'insufficient float precision');
  must((gl.getShaderPrecisionFormat(gl.VERTEX_SHADER,gl.HIGH_INT)?.rangeMax??0)>=30,'insufficient integer precision');
  const immutable=Uint8Array.from(bytes);table=await originalDataTexture(T,immutable);ids=makeAddressProbe(T);
  renderer.initTexture(table);renderer.initTexture(ids);clean();
  const nativeTexture=(t:Three.DataTexture)=>{const props=renderer!.properties.get(t);if(!props||typeof props!=='object'||!('__webglTexture'in props))throw Error('no uploaded backing');return props.__webglTexture as WebGLTexture;};
  const nativeT=nativeTexture(table),nativeI=nativeTexture(ids);
  must(gl.isTexture(nativeT)&&gl.isTexture(nativeI)&&nativeT!==nativeI,'missing/distinct actual upload');
  nativeHas(nativeT,0);nativeHas(nativeI,1);clean();
  const shader=(type:number,src:string)=>{const s=gl.createShader(type);if(!s)throw Error('cannot allocate shader');gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(String(error));}return s;};
  vs=shader(gl.VERTEX_SHADER,vertex);fs=shader(gl.FRAGMENT_SHADER,fragment);
  p=gl.createProgram();if(!p)throw Error('cannot allocate program');gl.attachShader(p,vs);gl.attachShader(p,fs);gl.transformFeedbackVaryings(p,['literalWords','indirectWords','evidence'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(p);must(gl.getProgramParameter(p,gl.LINK_STATUS),String(gl.getProgramInfoLog(p)));
  for(let i=0;i<3;i++){const a=gl.getTransformFeedbackVarying(p,i);must(a?.name===['literalWords','indirectWords','evidence'][i]&&a.size===1&&a.type===gl.UNSIGNED_INT_VEC4,'unexpected transform feedback ABI');}
  gl.useProgram(p);const uniform=(name:string)=>{const v=gl.getUniformLocation(p!,name);if(v===null)throw Error('missing uniform '+name);return v;};
  gl.uniform1i(uniform('directions'),0);gl.uniform1i(uniform('addresses'),1);const control=uniform('adversary');
  vao=gl.createVertexArray();tf=gl.createTransformFeedback();result=gl.createBuffer();must(vao&&tf&&result,'missing diagnostic storage');gl.bindVertexArray(vao);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,tf);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,result);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,TOTAL*STRIDE*4,gl.DYNAMIC_READ);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,result);gl.enable(gl.RASTERIZER_DISCARD);gl.colorMask(false,false,false,false);gl.depthMask(false);clean();
  const words=new Uint32Array(immutable.buffer),read=new Uint32Array(TOTAL*STRIDE),counts=[];
  for(let mode=0;mode<CASES.length;mode++){
   gl.uniform1i(control,mode);must(gl.isEnabled(gl.RASTERIZER_DISCARD)&&gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null,'uncontrolled target/transform feedback');gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,TOTAL);gl.endTransformFeedback();clean();
   gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,result);gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,read);clean();let accepted=0;
   for(let i=0;i<TOTAL;i++){
    const w=i*STRIDE;let expectedTag=0;if(i<VALID){const f=i<8190?0:i<16380?1:i<42764?2:3,off=[0,8190,16380,42764][f];expectedTag=(0x80000000|((i%6)<<27)|(f<<25)|((1+i%511)<<16)|(i-off+1))>>>0;}
    const ok=mode===0&&i<VALID;must(read[w+8]===expectedTag&&read[w+9]===Number(ok)&&read[w+10]===(ok?i:0xffffffff)&&read[w+11]===i,'typed root address or reject mismatch '+i);
    for(let k=0;k<4;k++)must(read[w+k]===words[i*4+k]&&read[w+4+k]===(ok?words[i*4+k]:0),'literal or addressed source word mismatch '+i+':'+k);
    accepted+=Number(ok);
   }counts.push({case:CASES[mode],allAddresses:TOTAL,accepted});
  }return {scope:'Isolated vertex texture transfer only; rasterizer discarded, no game or colour frame',realNativeTransport:true,staticBytes:words.byteLength,allComponentWords:words.length,valid:VALID,padding:TOTAL-VALID,cases:counts};
 }finally{
  if(!gl.isContextLost()){
   if(gl.getParameter(gl.TRANSFORM_FEEDBACK_ACTIVE))gl.endTransformFeedback();gl.disable(gl.RASTERIZER_DISCARD);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,null);gl.bindVertexArray(null);gl.useProgram(null);
   gl.deleteBuffer(result);gl.deleteTransformFeedback(tf);gl.deleteVertexArray(vao);gl.deleteProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);
  }ids?.dispose();table?.dispose();renderer?.dispose();
 }
}

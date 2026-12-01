import {ShaderMaterial,DataTexture,ClampToEdgeWrapping,LinearFilter,LinearMipmapLinearFilter,RGBAFormat,SRGBColorSpace,UnsignedByteType} from 'three';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';
const w=256,h=384;
const decodedSHA='75c889f7a46ba36ff74a86337ac19645153d19a776c94c2e568f4efc68b82e08';
const packedSHA='285843b8928c2f14d3d62238cb19822bad7566d042525c7040cc451163ad6ffc';
export const stockSource=['0d53b72c008f4b429c6569b02263f2c8e25a99c6ccbc344b4dbdebb607c20ac5','777f7cc792648fcb48ad0879842a7bd3ce98651186c9517a766224ba0a31809c'] as const;
const hash=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const once=(s:string,a:string,b:string)=>s.split(a).length===2?s.replace(a,b):undefined;
export function originalCap44(vertex:number,roof:number,facade:number){
 return Number.isInteger(vertex)&&vertex>=68460&&vertex<68541&&roof===1&&facade===3;
}
export async function prepareDetachedStockCap44(donor:ShaderMaterial,packed:Uint8Array<ArrayBuffer>){
 if(!(donor instanceof ShaderMaterial)||!donor.vertexColors||!donor.depthWrite||!donor.depthTest||donor.transparent||donor.alphaToCoverage||
    packed.byteLength!==27953||!crypto?.subtle)return;
 const ver=donor.version,U=donor.uniforms,V=donor.vertexShader,F=donor.fragmentShader,p=packed.slice();
 const exact=()=>donor.version===ver&&donor.uniforms===U&&donor.vertexShader===V&&donor.fragmentShader===F&&donor.depthWrite&&donor.depthTest&&!donor.transparent;
 const e=new TextEncoder();
 const signatures=await Promise.all([hash(p),hash(e.encode(V)),hash(e.encode(F))]);
 if(!exact()||signatures[0]!==packedSHA||signatures[1]!==stockSource[0]||signatures[2]!==stockSource[1])return;
 const raw=new Uint8Array(await new Response(new Response(p).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 if(raw.length!==4*w*h||await hash(raw)!==decodedSHA||!exact())return;
 const decl=' attribute float topFlag, facadeStyle;';
 const v0=once(V,decl,decl+'\n flat varying float ctownCapRole;');
 const v=v0&&once(v0,'void main(){','void main(){ctownCapRole=(gl_VertexID>=68460&&gl_VertexID<68541&&topFlag==1.&&facadeStyle==3.)?1.:0.;');
 const fields=' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
 const f0=once(F,fields,fields+'\n flat varying float ctownCapRole;uniform sampler2D cap44Atlas;uniform float cap44Gain;');
 const where=' c*=.61+.51*k;';
 const f1=f0&&once(f0,where,`
 if(cap44Gain==1.){
  vec2 st=(uv2d-vec2(-6.,130.))/vec2(75.,108.);
  vec2 dx=dFdx(st),dy=dFdy(st);
  if(ctownCapRole>.5)c=textureGrad(cap44Atlas,st,dx,dy).rgb;
 }
`+where);
 const f=f1;
 if(!v||!f)return;
 const tex=new DataTexture(raw,w,h,RGBAFormat,UnsignedByteType);
 tex.colorSpace=SRGBColorSpace;tex.wrapS=tex.wrapT=ClampToEdgeWrapping;tex.minFilter=LinearMipmapLinearFilter;tex.magFilter=LinearFilter;
 tex.generateMipmaps=true;tex.flipY=false;tex.needsUpdate=true;
 const gain={value:0},mat=forkLiveShaderUniforms(donor,{cap44Atlas:{value:tex},cap44Gain:gain});
 mat.vertexShader=v;mat.fragmentShader=f;let disposed=false;
 return {material:mat,texture:tex,active:()=>!disposed&&exact(),set(enable:boolean){
  if(disposed)return;
  gain.value=enable?1:0;mat.uniformsNeedUpdate=true;
 },dispose(){if(!disposed){disposed=true;gain.value=0;mat.dispose();tex.dispose();}}};
}

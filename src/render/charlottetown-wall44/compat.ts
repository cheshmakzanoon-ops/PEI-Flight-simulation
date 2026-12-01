/** Detached Q823 source compatibility, not imported by the released game. */
import {
 BufferAttribute,ClampToEdgeWrapping,DataTexture,DoubleSide,LinearFilter,LinearMipmapLinearFilter,
 RGBAFormat,ShaderMaterial,SRGBColorSpace,UnsignedByteType,type IUniform
} from 'three';
import type {Camera,WebGLRenderer} from 'three';
import type {resolveCap44} from '../charlottetown-cap44/owner.ts';
import {submitCap44Frame} from '../charlottetown-cap44/submission.ts';
import {proveSigned44Geometry} from './geometry.ts';
import {composeWallsOverReleasedCap} from './composer.ts';
import P from './cap-proof.json' with {type:'json'};
export type ReleasedCap=NonNullable<Awaited<ReturnType<typeof resolveCap44>>>;
const keys=['position','normal','color','uv','topFlag','facadeStyle','homeFinish'] as const;
const H=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),
 b=>b.toString(16).padStart(2,'0')).join('');
const exactRoles=(t:DataTexture)=>
 t.colorSpace===SRGBColorSpace&&t.wrapS===ClampToEdgeWrapping&&t.wrapT===ClampToEdgeWrapping&&
 t.minFilter===LinearMipmapLinearFilter&&t.magFilter===LinearFilter&&t.generateMipmaps&&!t.flipY&&t.unpackAlignment===1&&
 t.format===RGBAFormat&&t.type===UnsignedByteType&&t.image.width===P.width&&t.image.height===P.height;
export async function prepareCapCompatibleWalls(cap:ReleasedCap,packet:Uint8Array<ArrayBuffer>){
 const {o,geometry:old,stock,material:roof}=cap,{mesh,scene}=o;
 if(!cap.current()||roof===stock||mesh.material!==stock||mesh.geometry!==old||!(roof instanceof ShaderMaterial)||
    !roof.vertexColors||roof.side!==DoubleSide||roof.transparent||!roof.depthTest||!roof.depthWrite||!roof.colorWrite||
    roof.opacity!==1||roof.alphaToCoverage||roof.alphaHash||roof.wireframe||roof.polygonOffset||roof.alphaTest||!crypto?.subtle)return;
 const U=roof.uniforms,S=stock.uniforms,A=U.cap44Atlas,G=U.cap44Gain,T=A?.value;
 if(!(T instanceof DataTexture)||G?.value!==0||!exactRoles(T)||!(T.image.data instanceof Uint8Array)||
    T.image.data.byteLength!==256*384*4||Object.keys(U).length!==Object.keys(S).length+2||
    !Object.keys(S).every(k=>S[k]===U[k]))return;
 const V=roof.vertexShader,F=roof.fragmentShader,rev=roof.version, texRev=T.version,src=T.source,sv=src.version,raw=T.image.data,img=T.image;
 const originalEntries=Object.entries(S),capEntries=Object.entries(U),enc=new TextEncoder();
 const same=(entries:[string,IUniform][],set:Record<string,IUniform>)=>entries.length===Object.keys(set).length&&entries.every(([k,u])=>u===set[k]);
 const roofStable=()=>o.alive()&&mesh.parent===scene&&mesh.material===stock&&!scene.overrideMaterial&&
   roof.vertexShader===V&&roof.fragmentShader===F&&roof.version===rev&&roof.uniforms===U&&stock.uniforms===S&&
   same(originalEntries,S)&&same(capEntries,U)&&A.value===T&&(G.value===0||G.value===1)&&
   exactRoles(T)&&T.image===img&&T.image.data===raw&&T.version===texRev&&T.source===src&&src.version===sv;
 if(!roofStable())return;
 const words=await Promise.all([H(enc.encode(V)),H(enc.encode(F)),H(raw.slice())]);
 if(words.join(':')!==[P.vertex,P.fragment,P.atlas].join(':')||!cap.current()||!roofStable())return;
 // Author bytes target the original production donor geometry and source shader only.
 const wall=await proveSigned44Geometry({mesh,scene,current:o.alive},packet);
 if(!wall)return;
 let done=false;
 let material:ShaderMaterial|undefined;
 try{
  if(!cap.current()||!roofStable()||!wall.current())return;
  material=composeWallsOverReleasedCap(roof);
  if(!material||material.uniforms!==U)return;
  const m=material,geo=wall.geometry,E=geo.index,expectedE=E?.array,v2=m.vertexShader,f2=m.fragmentShader,rev2=m.version;
  if(!E||!(expectedE instanceof Uint32Array)||E.count!==86748||E.normalized||expectedE[0]!==0||
    expectedE.slice(-7146)[0]!==79632||expectedE.at(-1)!==86777)return;
  const carriers=keys.map(k=>{const a=geo.getAttribute(k);return a instanceof BufferAttribute?{k,a,ary:a.array,v:a.version}:undefined;});
  if(carriers.some(x=>!x))return;
  let retired=false;
  const shared=()=>!retired&&roofStable()&&m.uniforms===U&&m.vertexShader===v2&&m.fragmentShader===f2&&m.version===rev2&&
   E===geo.index&&E.array===expectedE&&E.version===0&&geo.groups.length===0&&geo.drawRange.start===0&&geo.drawRange.count===Infinity&&
   carriers.every(c=>!!c&&geo.getAttribute(c.k)===c.a&&c.a.array===c.ary&&c.a.version===c.v);
  const current=()=>shared()&&G.value===0&&cap.current()&&wall.current();
  const ready=()=>current()&&cap.exact()&&wall.exact();
  done=true;
  return {cap,wall,geometry:geo,material:m,atlas:T,gain:G,ready,current,
   submitting:()=>shared()&&wall.submitting(),
   dispose(){if(!retired){retired=true;m.dispose();wall.dispose();}}};
 }finally{if(!done){material?.dispose();wall.dispose();}}
}
export type Compatible44=NonNullable<Awaited<ReturnType<typeof prepareCapCompatibleWalls>>>;
/** Original stock/cap arm. Same released compositor and live roof for both eyes. */
export function paintReleased44(cap:ReleasedCap,renderer:WebGLRenderer,camera:Camera,eligible:()=>boolean,paint:()=>void){
 const {o,stock,geometry,material}=cap;
 return submitCap44Frame({renderer,camera,scene:o.scene,mesh:o.mesh,geometry,stock,art:material,
  live:()=>eligible()&&cap.current(),gain:yes=>cap.set(yes)},paint);
}

/** Detached Souris five-shell contact receiver. Caller must sign the one
 * actual Standard terrain owner and scene before using this fork. */
import {DataTexture,LinearFilter,NoColorSpace,RGFormat,UnsignedByteType,ShaderMaterial} from 'three';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';
const width=230,height=262,sha='d076c88406aa496c0366d183fe9ce34ec098e296e44c3ada165b50ccb1ac1705';
const rawSize=width*height*2;
const transferSHA='d12dc6c75e548f1326b7a0be5950aa5f5786f5f887a71dddd4b420ec84a950c4';
const hex=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const effect=`
 // This material operates only on the existing dry ground receiver.
 // Original elevation, lighting direction, cover and tonemapping stay intact.
 if(harbourContactGain>0.&&d<240.&&coast>=38.
     &&all(greaterThan(p.xz,vec2(72503.,15708.)))
     &&all(lessThan(p.xz,vec2(72618.,15839.)))){
  vec2 contactUV=(p.xz-vec2(72503.,15708.))/vec2(115.,131.);
  vec2 lip=textureLod(harbourContactMap,contactUV,0.).rg;
  float pres=harbourContactGain*(1.-smoothstep(165.,240.,d));
  col=mix(col*(1.-lip.r*pres),vec3(.057,.058,.041),lip.g*pres);
 }
 `;
const once=(s:string,a:string,b:string)=>s.split(a).length===2?s.replace(a,b):undefined;
export async function prepareDetachedContact(original:ShaderMaterial,packed:Uint8Array<ArrayBuffer>){
 if(!(original instanceof ShaderMaterial)||!original.depthTest||!original.depthWrite||original.transparent||
  !globalThis.crypto?.subtle||packed.length!==4822||await hex(packed)!==transferSHA)return;
 const stream=new Response(packed).body!.pipeThrough(new DecompressionStream('gzip'));
 const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
 if(bytes.length!==rawSize||await hex(bytes)!==sha)return;
 const gain={value:0},texture=new DataTexture(bytes,width,height,RGFormat,UnsignedByteType);
 texture.name='Detached five-shell contact atlas';texture.flipY=false;texture.generateMipmaps=false;
 texture.colorSpace=NoColorSpace;texture.magFilter=texture.minFilter=LinearFilter;texture.needsUpdate=true;
 const output=[' gl_FragColor=vec4(mist(col,d,p.y),1.);',
  ' gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);'].filter(x=>original.fragmentShader.split(x).length===2);
 if(output.length!==1){texture.dispose();return;}
 const mark=output[0];
 const a=once(original.fragmentShader,mark,effect+mark);
 const b=a&&once(a,'uniform sampler2D imageMap,coverMap,detailMap,paintMap;',
   'uniform sampler2D imageMap,coverMap,detailMap,paintMap;\n uniform sampler2D harbourContactMap;uniform float harbourContactGain;');
 const c=b;
 if(!c||!a?.includes('if(coast<0.)discard;')||original.fragmentShader.includes('harbourContactMap')){texture.dispose();return;}
 const material=forkLiveShaderUniforms(original,{harbourContactMap:{value:texture},harbourContactGain:gain});
 material.fragmentShader=c;let disposed=false;
 return {material,gain,texture,dispose(){if(!disposed){disposed=true;gain.value=0;material.dispose();texture.dispose();}}};
}

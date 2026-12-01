import {BufferAttribute,BufferGeometry,ShaderMaterial,Texture,EquirectangularReflectionMapping} from 'three';
const hash=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
const enc=new TextEncoder();
export const EXPECTED={"shader":["83fc669d8164768e4dc1af5c2e75386baf6805d44a30ae52ccc55695112603f4","e772857bfaa58e549297d6c5a221bb6d4b419cbd672f56e99df202488ac752a4"],"fitWhole":"a94aa3460236497cf08721c79e06b3cbf3da33fb52e2cd8782286bba7801d7d8","fit264":"4fbd8868b74e41978b09ab1beda624d4c4c8daa241c04e44f2265d9516e71ff2","rows":69906,"neutralAuthoredFit":"e7acf20a3d863762fb5b767d64885279759b3f958f09e5d5b585851cc2e2d294"} as const;
type Point={kind:string;ok:boolean;facts?:unknown};
export type Report=(p:Point)=>void;
export async function fittedOriginal(g:BufferGeometry,stock:ShaderMaterial,sceneEnvironment:Texture|null,stamp:Report){
 const a=g.getAttribute('townWallFit'),count=g.getAttribute('position')?.count;
 const uniform=stock.uniforms;
 const gain=uniform.townWallGain,sky=uniform.townWallSky,water=uniform.waterStreetSky,texture=sky?.value,environment=water?.value;
 const healthy=stock instanceof ShaderMaterial&&!stock.transparent&&stock.depthTest&&stock.depthWrite&&
  Object.keys(uniform).sort().join(',')==='townWallGain,townWallSky,waterStreetSky'&&gain?.value===1&&
  texture instanceof Texture&&environment instanceof Texture&&environment===sceneEnvironment&&environment!==texture&&
  texture.source===environment.source&&environment.mapping===EquirectangularReflectionMapping;
 const layout=a instanceof BufferAttribute&&a.array instanceof Int16Array&&a.count===EXPECTED.rows&&
  count===a.count&&a.itemSize===3&&!a.normalized;
 stamp({kind:'standard-live-fitted-layout',ok:healthy&&layout,
  facts:{geometryRows:count,fitRows:a?.count,fitType:a?.array?.constructor.name,uniforms:Object.keys(uniform),gain:gain?.value,
   bothOriginalSkyWrappers:environment instanceof Texture&&texture instanceof Texture&&texture!==environment&&texture.source===environment.source,
   correctEnvironment:environment===sceneEnvironment,environmentMapping:environment?.mapping}});
 if(!healthy||!layout)return;
 const before=a.version,storage=a.array,oldV=stock.vertexShader,oldF=stock.fragmentShader,oldTexture=(texture as Texture).source;
 const keep=()=>g.getAttribute('townWallFit')===a&&a.array===storage&&a.version===before&&!a.normalized&&
  stock.vertexShader===oldV&&stock.fragmentShader===oldF&&stock.uniforms===uniform&&
  stock.uniforms.townWallSky===sky&&sky.value===texture&&texture.source===oldTexture&&stock.uniforms.townWallGain===gain&&gain.value===1&&
  stock.uniforms.waterStreetSky===water&&water.value===environment&&environment===sceneEnvironment&&environment.source===oldTexture&&
  environment.mapping===EquirectangularReflectionMapping;
 const whole=new Uint8Array(storage.buffer,storage.byteOffset,storage.byteLength).slice();
 const [v,f,full,body]=await Promise.all([hash(enc.encode(oldV)),hash(enc.encode(oldF)),hash(whole),hash(whole.slice(53523*6,53589*6))]);
 const good=v===EXPECTED.shader[0]&&f===EXPECTED.shader[1]&&full===EXPECTED.fitWhole&&body===EXPECTED.fit264&&keep();
 stamp({kind:'standard-live-fitted-shader-and-original-fit-banks',ok:good,facts:{v,f,full,body}});
 if(good)return {current:keep,texture:(texture as Texture),sourceVersion:oldTexture.version};
}

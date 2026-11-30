import {BufferAttribute, Material, MeshStandardMaterial, Mesh} from 'three';
import {cityPavementVariant} from './pavement-finish.ts';

const pack='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
const cohort='1,5', n=37260, exactStock='pei-road-surface-v3-pavement-victoria|mapped-aggregate-b1|mapped-crossings-v1';
const pinned={
 position:'63a4d97c0b4fe9de43d833b85849c7674cbf19aa8ec27e3e1fc817171cf0f93a',
 roadSurface:'6a0c5df4fd78702ef02f7400dd7172bbe85a7bd9a4d9e3e5a08861155d5159d8',
 color:'afe16cf51a0d082b62bc9fb858a96e243e1b2eea18e86493a86d7b2e83cc3fa5',
 normal:'741a6565e96b1195c76295002e101c23f893998cfb8b867997221f9ebe067801',
 crossingSlot:'6a7be4b0c97e7826e4d207025268d6c7ff0e8a49dd002ed1b4c1e249d5fe6430',
} as const;
const typekeys=['color','crossingSlot','normal','position','roadSurface'] as const;
const sha=async(a:ArrayBufferView)=>{
 const raw=Uint8Array.from(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');
};
type Admit={seed:Mesh; validated:()=>boolean; atlas:string; key:string};
/** Detached verified stock material family. Caller never assigns the stock mesh.
 * An approved scoped native fixture must prove one real linked native replacement
 * with exact whole mesh lanes and foreground composition; this helper alone does not. */
export async function prepareUrbanPavement(p:Admit){
 const m=p.seed;
 if(!globalThis.crypto?.subtle||p.atlas!==pack||p.key!==cohort||!p.validated()||
  !(m instanceof Mesh)||!m.parent||m.position.x!==7500||m.position.y!==0||m.position.z!==27500||
  m.scale.x!==1||m.scale.y!==1||m.scale.z!==1||m.quaternion.x||m.quaternion.y||m.quaternion.z||m.quaternion.w!==1)return;
 const g=m.geometry,s=m.material,parent=m.parent;
 if(!(s instanceof MeshStandardMaterial)||!s.vertexColors||s.transparent||!s.alphaToCoverage||!s.depthWrite||!s.depthTest||s.wireframe||
  s.customProgramCacheKey()!==exactStock||!s.polygonOffset||s.polygonOffsetFactor!==-2||s.polygonOffsetUnits!==-2||
  s.onBeforeCompile===Material.prototype.onBeforeCompile||g.index||g.indirect||g.groups.length||g.drawRange.start||
  (g.drawRange.count!==Infinity&&g.drawRange.count!==n)||Object.keys(g.morphAttributes).length||
  Object.keys(g.attributes).sort().join(',')!==typekeys.join(','))return;
 const wire=typekeys.map(name=>{
  const a=g.getAttribute(name),size=name==='roadSurface'?2:name==='crossingSlot'?1:3;
  const expect=name==='crossingSlot'?Uint8Array:name==='roadSurface'?Int8Array:Float32Array;
  if(!(a instanceof BufferAttribute)||a.count!==n||a.itemSize!==size||!(a.array instanceof expect)||a.normalized!==(name==='roadSurface'))return;
  return {name,a,store:a.array,version:a.version};
 });
 if(wire.some(x=>!x))return;
 const words=wire.filter(x=>x!==undefined), hook=s.onBeforeCompile, key=s.customProgramCacheKey, revision=s.version;
 const flags=()=>[s.depthWrite,s.depthTest,s.visible,s.blending,s.transparent,s.blendSrc,s.blendDst,s.blendEquation,s.colorWrite,s.opacity,
  s.alphaToCoverage,s.side,s.premultipliedAlpha,s.stencilWrite,s.polygonOffset,s.polygonOffsetFactor,s.polygonOffsetUnits,s.alphaHash,
  s.envMap,s.map,s.normalMap,s.roughnessMap,s.alphaMap,s.onBeforeRender];
 const f=flags();
 const valid=()=>p.validated()&&m.geometry===g&&m.material===s&&m.parent===parent&&s.onBeforeCompile===hook&&s.customProgramCacheKey===key&&s.version===revision&&
  !g.index&&!g.indirect&&!g.groups.length&&g.drawRange.start===0&&(g.drawRange.count===Infinity||g.drawRange.count===n)&&
  flags().every((v,i)=>Object.is(v,f[i]))&&words.every(({name,a,store,version})=>g.getAttribute(name)===a&&a.array===store&&a.version===version);
 const proof=Object.fromEntries(await Promise.all(words.map(async ({name,store})=>[name,await sha(store)])));
 if(!valid()||typekeys.some(k=>proof[k]!==pinned[k]))return;
 const gain={value:0},mat=s.clone();
 mat.onBeforeCompile=(program,renderer)=>{
  hook.call(s,program,renderer);
  // Authored colour is a post-parent hook. The exact crossing logic and all
  // inherited maps/uniforms remain live with no shared uniform edits.
  const fragment=cityPavementVariant(program.fragmentShader,{artisticPavers:true});
  if(!fragment)throw Error('Parkdale standalone preview: unexpected stock road shader');
  program.uniforms.citySurfaceGain=gain;
  program.fragmentShader=fragment;
 };
 mat.customProgramCacheKey=()=>exactStock+'|city-asphalt-offline-v1';
 return {mat,gain,valid,stock:s,proof,dispose:()=>{gain.value=0;mat.dispose();}};
}

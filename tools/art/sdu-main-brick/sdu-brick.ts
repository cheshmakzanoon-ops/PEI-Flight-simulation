import * as T from 'three';

export const SDU_BRICK=Object.freeze({
 tile:'q1200031',row:100,rows:351,offset:2260351,wireBytes:18543,count:24762,
 atlas:'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557',
 wire:'11560f74d476f94fecac4bb98299bd989ce89b0ed48d9d5f1a50a84ea4b0c571',
 wholeWall:Object.freeze([8604,8676] as const),walls:Object.freeze([8664,8676] as const),roof:Object.freeze([8676,8706] as const),
 transform:Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,5320.069901440739,0,27496.027549774728,1] as const),
 referenceSRGB:0xaa685b, strength:.68,
 vertex:'0d53b72c008f4b429c6569b02263f2c8e25a99c6ccbc344b4dbdebb607c20ac5',
 fragment:'cfc44caaca0bf2cdb0e2ba67800b16be29e16b4605d35d07b91422f27e1bae5d',
 lanes:Object.freeze({
  position:'0174c33071d0d0199fe73faf5c79826e2586945585d0f2c57a2ea854f3b637ec',
  uv:'2f2ae5f6fe3c5d5c6f5109a3efc42db8d814bc33acfb073b4c8069a3fce3548f',
  color:'1c9f978488aac3193243cf5ee7004eb65d8574a921ce58f39c59d9ef233e8b58',
  topFlag:'29c74c943b737bdcffb9182776696af219cfad199cb3e76af4700450a10f8679',
  facadeStyle:'ffab9d31cec971e16e1d3bf43999eed3055e7cec04acbb74bb60f7a652547950',
  normal:'ee23074e8c55700923988a4777681316c0d588f2a8c1ccfb04d0ed2109bef010',
 })
});
const V_MAIN='void main(){vec4 p=modelMatrix', F_MAIN='void main(){\n #include <logdepthbuf_fragment>';
const LINE='  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);';
const masks=Object.freeze([
 'float glass=band(grid.x,.17,.79)*band(grid.y,.23,.82);',
 'float reveal=band(grid.y,.19,.24)*band(grid.x,.145,.815);',
 'float sill=band(grid.y,.81,.86)*band(grid.x,.135,.84);',
 'float mullion=band(grid.x,.465,.495)*band(grid.y,.25,.80);'
]);
type RGB=readonly [number,number,number];
export type StudyArm='neutral'|'brick'|'substrateA'|'substrateB';
const srgb=(c:number)=>{const s=c/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;};
export const brickReference:RGB=Object.freeze([srgb(0xaa),srgb(0x68),srgb(0x5b)] as const);
const Y=[.2126,.7152,.0722] as const;
const luminance=(c:RGB)=>c[0]*Y[0]+c[1]*Y[1]+c[2]*Y[2];
const shaderRGB=(p:RGB)=>p.map(x=>x.toFixed(12)).join(',');
const validOnce=(a:string,b:string)=>a.split(b).length===2;
export function roleUsesBacking(vertex:number,f:RGB|readonly number[],m:readonly number[],roof:number,facade:number){
 return Number.isInteger(vertex)&&vertex>=SDU_BRICK.walls[0]&&vertex<SDU_BRICK.walls[1]&&roof===0&&facade===0&&
  f.length===3&&f.every(c=>Number.isFinite(c)&&c>=0)&&m.length===4&&m.every(x=>x===0)&&
  (luminance(f as RGB)/luminance(brickReference)>=.72)&&(luminance(f as RGB)/luminance(brickReference)<=1.32);
}
export function diffuseBrick(c:RGB,gain:0|1,admitted:boolean):RGB{
 const scale=luminance(c)/luminance(brickReference);
 if(gain!==1||!admitted||!(scale>=.72&&scale<=1.32)||!c.every(x=>x>=0&&Number.isFinite(x)))return c;
 return c.map((x,i)=>x+(brickReference[i]*scale-x)*SDU_BRICK.strength) as unknown as RGB;
}
export function armState(arm:StudyArm){
 switch(arm){
  case 'neutral':return [0,0] as const;
  case 'brick':return [1,0] as const;
  case 'substrateA':return [0,1] as const;
  case 'substrateB':return [0,2] as const;
  default:throw Error('unregistered detached SDU arm');
 }
}

/** Pure source splice. Call declared firewall buildBrickPacket before any usage. */
export function spliceBrickSource(v:string,f:string){
 if(!validOnce(v,V_MAIN)||![F_MAIN,LINE,...masks,'#include <colorspace_fragment>'].every(x=>validOnce(f,x))||
  v.includes('sduOriginalBacking')||f.includes('sduOriginalBacking')||masks.some(x=>f.indexOf(x)>=f.indexOf(LINE)))return;
 return {vertex:'flat varying int sduOriginalBacking;\n'+v.replace(V_MAIN,
   `void main(){sduOriginalBacking=(gl_VertexID>=${SDU_BRICK.walls[0]}&&gl_VertexID<${SDU_BRICK.walls[1]})?1:0;vec4 p=modelMatrix`),
  fragment:`flat varying int sduOriginalBacking;
uniform float sduBrickGain;
uniform int sduBrickMarker;
`+f.replace(F_MAIN,F_MAIN+'\n bool sduEligible=false;').replace(LINE,`
  // Reuse all four literal original window/trim footprints. No new derivatives
  // or general wall/trim guesses. The original course attenuation below remains.
  const vec3 sduRef=vec3(${shaderRGB(brickReference)});
  const vec3 sduY=vec3(.2126,.7152,.0722);
  float sduScale=dot(c,sduY)/dot(sduRef,sduY);
  sduEligible=sduOriginalBacking==1&&roof==0.&&facade==0.&&glass==0.&&reveal==0.&&sill==0.&&mullion==0.
     &&sduScale>=.72&&sduScale<=1.32;
  if(sduEligible&&sduBrickGain==1.) c=mix(c,sduRef*sduScale,.68);
${LINE}`).replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
 if(sduEligible&&sduBrickMarker==1)gl_FragColor.rgb=vec3(1.,0.,1.);
 if(sduEligible&&sduBrickMarker==2)gl_FragColor.rgb=vec3(0.,1.,0.);`)};
}

type G=T.BufferGeometry;type M=T.ShaderMaterial;
type Attestation=Readonly<{atlas:string;tile:string;ordinal:number;rowCount:number;packed:ArrayBuffer|ArrayBufferView<ArrayBuffer>}>;
type Lane=keyof typeof SDU_BRICK.lanes;
const KEYS=Object.freeze(Object.keys(SDU_BRICK.lanes) as Lane[]);
const arity:Record<Lane,number>={position:3,uv:2,color:3,topFlag:1,facadeStyle:1,normal:3};
const hash=async (bytes:BufferSource)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),a=>a.toString(16).padStart(2,'0')).join('');
export function stockGeometryShape(g:G){
 if(g.index!==null||g.getIndirect()!==null||g.groups.length||Object.keys(g.morphAttributes).length||
  Object.keys(g.attributes).length!==KEYS.length||g.drawRange.start!==0||g.drawRange.count!==Infinity)return;
 const attrs=KEYS.map(k=>g.getAttribute(k));
 if(!attrs.every((a,i)=>a instanceof T.BufferAttribute&&a.count===SDU_BRICK.count&&a.itemSize===arity[KEYS[i]]&&!a.normalized&&
  a.version===Number(KEYS[i]==='normal')&&
  (KEYS[i]==='facadeStyle'?a.array instanceof Uint8Array:a.array instanceof Float32Array)))return;
 return attrs as T.BufferAttribute[];
}
function stockMaterialShape(m:M){
 return m instanceof T.ShaderMaterial&&m.side===T.DoubleSide&&m.opacity===1&&!m.transparent&&
  m.depthTest&&m.depthWrite&&m.depthFunc===T.LessEqualDepth&&m.colorWrite&&!m.stencilWrite&&!m.polygonOffset&&!m.wireframe&&
  !m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!m.premultipliedAlpha&&m.toneMapped&&
  m.blending===T.NormalBlending&&m.glslVersion===null&&!m.clipping&&!m.clippingPlanes?.length&&
  !m.defines?.sduBrickGain&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&!m.uniformsGroups.length;
}
/** Compare the actual linked material's WebGL getUniform(modelMatrix) result,
 * not a caller-repacked logical matrix or approximate world position. */
const nativeFloatMatrix=Object.freeze(SDU_BRICK.transform.map(Math.fround));
export function exactSduModelUniform(upload:unknown):upload is Float32Array{
 return upload instanceof Float32Array&&upload.length===16&&upload.every((v,i)=>Object.is(v,nativeFloatMatrix[i]));
}
const sameModel=(m:T.Mesh)=>m.matrixWorld.elements.every((v,i)=>v===SDU_BRICK.transform[i])&&m.matrixAutoUpdate&&m.matrixWorldAutoUpdate&&
 m.position.x===SDU_BRICK.transform[12]&&m.position.y===0&&m.position.z===SDU_BRICK.transform[14]&&
 m.quaternion.x===0&&m.quaternion.y===0&&m.quaternion.z===0&&m.quaternion.w===1&&m.scale.x===1&&m.scale.y===1&&m.scale.z===1;
/** Offline bind for a future native comparison: does not queue, render, swap or enroll objects.
 * Must additionally bind the actual still-wanted stock scene/registry and old GL program in the external host. */
export async function buildBrickPacket(owner:T.Mesh<G,M>,a:Attestation){
 if(!globalThis.crypto?.subtle||a.atlas!==SDU_BRICK.atlas||a.tile!==SDU_BRICK.tile||a.ordinal!==SDU_BRICK.row||
  a.rowCount!==SDU_BRICK.rows||a.packed.byteLength!==SDU_BRICK.wireBytes||!sameModel(owner))return;
 const g=owner.geometry,m=owner.material,attrs=stockGeometryShape(g),parent=owner.parent;
 if(!attrs||!stockMaterialShape(m))return;
 const arrays=attrs.map(x=>x.array),version=m.version,v=m.vertexShader,f=m.fragmentShader;
 const pinnedUniforms=Object.entries(m.uniforms),defines=Object.entries(m.defines),sort=owner.renderOrder;
 const still=()=>owner.geometry===g&&owner.material===m&&owner.parent===parent&&owner.visible&&owner.renderOrder===sort&&
  sameModel(owner)&&stockMaterialShape(m)&&m.version===version&&m.vertexShader===v&&m.fragmentShader===f&&
  stockGeometryShape(g)?.every((a,i)=>a===attrs[i]&&a.array===arrays[i])===true&&
  pinnedUniforms.length===Object.keys(m.uniforms).length&&pinnedUniforms.every(([k,u])=>m.uniforms[k]===u)&&
  defines.length===Object.keys(m.defines).length&&defines.every(([k,p])=>Object.is(m.defines[k],p));
 const got=await Promise.all([hash(a.packed),hash(new TextEncoder().encode(v)),hash(new TextEncoder().encode(f)),
  ...arrays.map(b=>hash(new Uint8Array(b.buffer as ArrayBuffer,b.byteOffset,b.byteLength)))]);
 if(!still()||got[0]!==SDU_BRICK.wire||got[1]!==SDU_BRICK.vertex||got[2]!==SDU_BRICK.fragment||
  KEYS.some((k,i)=>got[i+3]!==SDU_BRICK.lanes[k]))return;
 const exact=spliceBrickSource(v,f);if(!exact)return;
 // Copy only Material/raster fields and ordinary ShaderMaterial syntax settings;
 // never allocate/copy a texture, UniformGroup, geometry or source buffer.
 const alt=new T.ShaderMaterial();T.Material.prototype.copy.call(alt,m);
 alt.vertexShader=exact.vertex;alt.fragmentShader=exact.fragment;
 alt.defines={...m.defines};
 alt.extensions={...m.extensions};alt.glslVersion=m.glslVersion;
 alt.fog=m.fog;alt.lights=m.lights;alt.clipping=m.clipping;alt.defaultAttributeValues={...m.defaultAttributeValues};
 alt.index0AttributeName=m.index0AttributeName;
 alt.name='SDU historic red brick backing (detached QA only)';
 alt.uniforms={...m.uniforms,sduBrickGain:{value:0},sduBrickMarker:{value:0}};
 let retired=false;
 const close=()=>{if(!retired){retired=true;alt.dispose();}};
 return {variant:alt,old:m,geometry:g,source:exact,still:()=>!retired&&still(),close,
  arm:(mode:StudyArm)=>{if(retired||!still())return false;const [a,b]=armState(mode);
   alt.uniforms.sduBrickGain.value=a;alt.uniforms.sduBrickMarker.value=b;alt.uniformsNeedUpdate=true;return true;}};
}

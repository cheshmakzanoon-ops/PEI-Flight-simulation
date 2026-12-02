/**
 * Detached lighting recipe only. Does not inspect a camera, mount a material,
 * create a route, visit an app, or qualify an East live receiver.
 */
import {ClampToEdgeWrapping, DataTexture, LinearFilter, NoColorSpace, RGFormat, UnsignedByteType} from 'three';
export const plan=Object.freeze({
 room:Object.freeze([-34312,6968,-34260,7075] as const),
 size:Object.freeze([104,214] as const),cellM:.50,
 packedLength:4237,rawLength:44512,
 packedHash:'cfc24df2085f3d815e713dfd6e7683cfd1fa8a744297535ef0982fe33613b893',
 rawHash:'32f3ea2d3d1078c7943781879bbd55ca95daab839479d2ae4e9489245c5ef385',
 nonzero:Object.freeze([2463,1709] as const),peak:Object.freeze([187,255] as const),
 shade:Object.freeze([.42,.67] as const),distance:Object.freeze([235,305] as const),
});
const hash=async(b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('');
const txt=async(s:string)=>hash(new Uint8Array(new TextEncoder().encode(s)).buffer);
export function onlyLighting(direct:number,occlusion: readonly [number,number],admittedGain:number) {
 const old=.90+.31*direct;
 if(![direct,...occlusion,admittedGain].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||!admittedGain||!occlusion.some(Boolean))return old;
 return .90*(1.-plan.shade[0]*occlusion[0]*admittedGain)+.31*direct*(1.-plan.shade[1]*occlusion[1]*admittedGain);
}
export function shapeSafe(a:Uint8Array) {
 if(a.byteLength!==plan.rawLength)return false;
 const [X,Z]=plan.size;const words=[0,0],peak=[0,0];
 for(let z=0;z<Z;z++)for(let x=0;x<X;x++)for(let k=0;k<2;k++){
  const p=a[(z*X+x)*2+k];
  if(!p)continue;
  if(x===0||z===0||x===X-1||z===Z-1)return false;
  words[k]++;peak[k]=Math.max(peak[k],p);
 }
 return words.every((a,i)=>a===plan.nonzero[i]&&peak[i]===plan.peak[i]);
}
export async function decodeFixture(packed: Uint8Array,signal:AbortSignal) {
 if(signal.aborted||typeof DecompressionStream!=='function'||!globalThis.crypto?.subtle||
    !(packed instanceof Uint8Array)||!(packed.buffer instanceof ArrayBuffer)||
     packed.byteLength!==plan.packedLength||packed[0]!==31||packed[1]!==139||packed[2]!==8)return;
 let r:ReadableStreamDefaultReader<Uint8Array>|undefined;
 const cancel=()=>{void r?.cancel().catch(()=>{});};
 try{
  const p=new Uint8Array(plan.packedLength);p.set(packed);
  if(await hash(p.buffer)!==plan.packedHash||signal.aborted)return;
  const out=new Uint8Array(plan.rawLength);
  r=new Blob([p]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted)return;
  let n=0;
  for(;;){
   const part=await r.read();
   if(signal.aborted)return;
   if(part.done)break;
   const b=part.value;
   if(!b?.byteLength||n+b.byteLength>plan.rawLength)return;
   out.set(b,n);n+=b.byteLength;
  }
  if(n===plan.rawLength&&shapeSafe(out)&&await hash(out.buffer)===plan.rawHash&&!signal.aborted)return out;
 }catch{return;}
 finally{signal.removeEventListener('abort',cancel);if(r){cancel();r.releaseLock();}}
}
export async function detachedData(packed:Uint8Array,signal:AbortSignal) {
 const a=await decodeFixture(packed,signal);if(!a||signal.aborted)return;
 const t=new DataTexture(a,...plan.size,RGFormat,UnsignedByteType);
 t.flipY=false;t.colorSpace=NoColorSpace;t.generateMipmaps=false;t.unpackAlignment=1;
 t.minFilter=t.magFilter=LinearFilter;t.wrapS=t.wrapT=ClampToEdgeWrapping;t.needsUpdate=true;
 return t; // only a CPU-side Three data texture; no renderer/material is accepted.
}

const varying='varying vec3 p; varying vec2 vuv;';
const xy='p=w.xyz;vuv=uv;gl_Position=projectionMatrix*viewMatrix*w;';
const landmark='col*=.90+.31*light;';
const aV='centroid varying highp vec2 eastFoundationXZ;';
const aF='uniform highp sampler2D eastFoundationRG;uniform highp float eastFoundationGain;';
export const lightOnly=`
// On the original dry surface, the per-pixel normal and lighting stay intact.
vec2 eastOcc=vec2(0.);
float eastGain=0.;
if(eastFoundationGain>0.&&coast>=244.&&d<305.&&
   all(greaterThan(eastFoundationXZ,vec2(-34312.,6968.)))&&
   all(lessThan(eastFoundationXZ,vec2(-34260.,7075.)))){
 vec2 q=(eastFoundationXZ-vec2(-34312.,6968.))/vec2(52.,107.);
 eastOcc=textureLod(eastFoundationRG,q,0.).rg;
 eastGain=clamp(eastFoundationGain,0.,1.)*(1.-smoothstep(235.,305.,d));
}
if(eastGain>0.&&any(greaterThan(eastOcc,vec2(0.)))){
 col*=.90*(1.-.42*eastOcc.r*eastGain)+.31*light*(1.-.67*eastOcc.g*eastGain);
}else{
 col*=.90+.31*light;
}`;
type Stages={vertex:string,fragment:string};
type Pins=Readonly<{vertex:string;fragment:string}>;
const occurrences=(s:string,k:string)=>s.split(k).length-1;
function replace1(s:string,k:string,v:string) {
 if(occurrences(s,k)!==1)return;
 return s.replace(k,()=>v);
}
/** Strict exact-text offline compiler. The available positive donor is the
 * archived Maple reference; this is not a live East proof. The caller owns
 * binding expected digests to an independently authenticated stock source. */
export async function makeDetachedLight(stages:Stages,pins:Pins) {
 try {
  const vertex=stages.vertex,fragment=stages.fragment;
  if(vertex.includes('eastFoundation')||fragment.includes('eastFoundation')||
   fragment.includes('mapleContactGain')||fragment.includes('float castShade=buildingShade')||
   fragment.includes('churchOcc=')||
   ![pins.vertex,pins.fragment].every(k=>/^[0-9a-f]{64}$/.test(k)))return;
  if(await txt(vertex)!==pins.vertex||await txt(fragment)!==pins.fragment)return;
  const vv=replace1(vertex,varying,varying+'\n'+aV),ff=replace1(fragment,varying,varying+'\n'+aV+'\n'+aF);
  if(!vv||!ff)return;
  const v=replace1(vv,xy,'p=w.xyz;eastFoundationXZ=p.xz;vuv=uv;gl_Position=projectionMatrix*viewMatrix*w;'),
        f=replace1(ff,landmark,lightOnly);
  if(!v||!f)return;
  return Object.freeze({vertex:v,fragment:f});
 }catch{return;}
}

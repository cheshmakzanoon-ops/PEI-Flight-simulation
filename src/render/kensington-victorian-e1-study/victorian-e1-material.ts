/** Exact /331 E1 V2 author material source. Detached and not registered. Exposes
 * pure composition and a private media constructor; it does not mount, draw,
 * edit an existing Three resource, modify the current application or fall back
 * to a different bundle. Caller retains/disposes any newly created material
 * and separately proves live renderer/mesh/route ownership before drawing.
 */
import {BufferAttribute,BufferGeometry,DoubleSide,LessEqualDepth,NormalBlending,ShaderMaterial} from 'three';
export const W331=Object.freeze({
  tile:'q032122',owner:331,face:[20358,20364] as const,all:[20352,20394] as const,n:28686,
  sourceSHA:'45b3e3b65420622f791a9b206ee6e47b62c3ccffab1b0656b286de45dd663474',
  featureSHA:'203afcccf3f88d5671c699c68b1e8b1f53f7cbeef7483260ba5693a6fca639f3',
  wireSHA:'f85f4770827eb4dafbef690ce3b4bb6d47d59418676a09d6188f45bd4d187daa',
  oldToe:[30.729415893554688,30.879940032958984] as const,
  eave:35.52851104736328,
  from:[1296.021240234375,241.9976806640625] as const,to:[1302.3157958984375,238.21820068359375] as const,
  normal:[-.5147708058357239,0,-.8573278188705444] as const,
  planOldWidth:7.3420424,
  keepToe:.58, keepOuter:.160,
} as const);
const dd=(x:number)=>x.toFixed(12);
const L=Math.hypot(W331.to[0]-W331.from[0],W331.to[1]-W331.from[1]);
const along=Object.freeze([(W331.to[0]-W331.from[0])/L,(W331.to[1]-W331.from[1])/L]);
/** Original representa­tive joinery design only, not located/named existing apertures. */
const SASH331=Object.freeze([
  Object.freeze({u:1.31,y:33.25,w:.865,h:2.025,style:0}),
  Object.freeze({u:2.43,y:33.25,w:.865,h:2.025,style:0}),
  Object.freeze({u:5.68,y:33.31,w:.947,h:2.088,style:1}),
]);
export const OLD_LANES=Object.freeze({
 position:{w:3,sha:'c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf'},
 normal:{w:3,sha:'5dda5182442ff64d7d2a2fb81260c41a5d64ec1beef5966ecc3034d05baf4a06'},
 color:{w:3,sha:'7cb8b12f0f03c26fdf1b893fdcc1a758d14cfde83a701ac1f874ae10dcc0208b'},
 uv:{w:2,sha:'8cbf7a714e1eccd9c233c728f5d0d70d5b0eac6ffd4c88ea76ddbf1a4ed78b6e'},
 topFlag:{w:1,sha:'5bbcbddbbf403a16697195b083d01a80f96f9c44438d2c869e88a22dea733126'},
 facadeStyle:{w:1,sha:'20f4406aff0f83316eafae433604e2177a1a680a4694996ee80dd35b1ba858ce'},
} as const);

/** Actual published source is exact. Both final Three expansions were independently
 * reproduced byte-for-byte, then the exact bodies were linked in detached Mesa. */
export const VICTORIAN_E1_PROGRAMS = {
  "raw": {
    "stock": {
      "vertex": {
        "bytes": 371,
        "sha256": "0d53b72c008f4b429c6569b02263f2c8e25a99c6ccbc344b4dbdebb607c20ac5"
      },
      "fragment": {
        "bytes": 11556,
        "sha256": "cfc44caaca0bf2cdb0e2ba67800b16be29e16b4605d35d07b91422f27e1bae5d"
      }
    },
    "finish": {
      "vertex": {
        "bytes": 609,
        "sha256": "c6d7c48dc2263d3547330c173fb0d5f3516d7585b8e74f379aa3bd6bffe42aeb"
      },
      "fragment": {
        "bytes": 15330,
        "sha256": "cfb4dc414bab0ceffa7f0f1e252edcf4981789a20da1abd65e57757b82a8ff60"
      }
    }
  },
  "linked": {
    "stock": {
      "vertex": {
        "bytes": 4710,
        "sha256": "5525932130cc7d2aa34bf5b58f83fb48b956fad3f60c6f617b39ca96e857875d"
      },
      "fragment": {
        "bytes": 20012,
        "sha256": "3f9e34cf6b5792411a4e7452dc984a1870239cf5e75ed07b775ef2bd25745c92"
      }
    },
    "finish": {
      "vertex": {
        "bytes": 4948,
        "sha256": "c19c40dd80993dedacdaa8be9b7a88b98f2fec06051380a4d7b52ddd183843d0"
      },
      "fragment": {
        "bytes": 23786,
        "sha256": "902aa64ddef6a4b03f1ee22b3ee00005bcb8ac9faa29d6f3d8f979bc642ab374"
      }
    }
  }
} as const;
export const VICTORIAN_E1_MODEL_MATRIX=Object.freeze([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -35005.1640625, 0, 6886.095703125, 1] as const);
export type Pair=Readonly<{vertex:string;fragment:string}>;
async function sha(a:string|Uint8Array){
 const b=typeof a==='string'?new TextEncoder().encode(a):Uint8Array.from(a);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
}
function once(s:string,k:string,b:string){
 if(s.split(k).length!==2)throw Error('anchor '+k);
 return s.replace(k,()=>b);
}
function add(s:string,k:string,b:string){return once(s,k,k+b);}
export async function certifyOld331(g:BufferGeometry,wire:string,stockPositionPhysicallyObserved:string):Promise<boolean>{
 if(wire!==W331.wireSHA||stockPositionPhysicallyObserved!==OLD_LANES.position.sha||
    g.index!==null||g.indirect!==null||g.drawRange.start!==0||g.drawRange.count!==Infinity||
    g.groups.length!==0||g.morphTargetsRelative||Object.keys(g.morphAttributes).length!==0||
    Object.keys(g.attributes).sort().join()!==Object.keys(OLD_LANES).sort().join())return false;
 const snap=Object.entries(OLD_LANES).map(([k,x])=>[k,x,g.getAttribute(k)] as const);
 const stable=()=>g.index===null&&g.indirect===null&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
   g.groups.length===0&&!g.morphTargetsRelative&&Object.keys(g.morphAttributes).length===0&&
   Object.keys(g.attributes).length===snap.length&&snap.every(([k,_x,a])=>g.getAttribute(k)===a);
 const names=snap.map(([k,x,a])=>{
  const t=k==='facadeStyle'?Uint8Array:Float32Array;
  if(!(a instanceof BufferAttribute)||a.itemSize!==x.w||a.count!==W331.n||a.normalized||
     a.array.constructor!==t||a.array.length!==W331.n*x.w)return null;
  const prev=a.array;
  return {a,prev,version:a.version,need:x.sha,view:new Uint8Array(prev.buffer,prev.byteOffset,prev.byteLength)};
 });
 if(names.some(x=>x===null)||!stable())return false;
 const ink=names.map(x=>x===null?undefined:x.view.slice());
 const qualified=await Promise.all(names.map(async(x,i)=>x!==null&&ink[i]!==undefined&&(await sha(ink[i]))===x.need));
 return qualified.every(Boolean)&&stable()&&names.every((x,i)=>x!==null&&x.a.array===x.prev&&x.a.version===x.version&&
   x.view.every((b,j)=>ink[i]?.[j]===b));
}
// These basis/guards come from exact original float32 wall, not the registry photo.
const vTag='varying float roof,facade;';
const spot='facade=facadeStyle;';
const flat='\nflat out highp int k331Wall;\ncentroid out highp vec2 k331At;';
const assign=`
 k331Wall=(gl_VertexID>=20358&&gl_VertexID<20364)?1:0;
 k331At=vec2(dot(position.xz-vec2(${W331.from.map(dd).join(',')}),vec2(${along.map(dd).join(',')})),position.y);
`;
const fHead=`
flat in highp int k331Wall;
centroid in highp vec2 k331At;
const vec3 k331Tangent=vec3(${dd(along[0]!)},0.,${dd(along[1]!)});
const float k331W=${dd(L)},k331Y=${dd(W331.eave)};
float k331Box(vec2 x,vec2 at,vec2 h,vec2 w){
 vec2 t=abs(x-at)-h;
 vec2 k=1.-smoothstep(-w,w,t);
 return k.x*k.y;
}
float k331Line(float d,float a,float w){return 1.-smoothstep(a-w,a+w,abs(d));}
void k331Joinery(inout vec3 c,vec2 q,vec2 pix,vec2 at,vec2 h,float kind,float relief,vec3 n,vec3 eye){
 // A thick backband, subdued quartered reveal and two inner sashes, treated as
 // a single material profile on the closed wall. No depth buffer or hole change.
 vec2 r=q-at;
 float a=k331Box(q,at,h,pix);
 float untrim=k331Box(q,at,h-vec2(.048,.071),pix);
 float inset=k331Box(q,at+vec2(.012,-.012),h-vec2(.131,.139),pix);
 float pane=k331Box(q,at+vec2(.014,-.015),h-vec2(.167,.176),pix);
 float transom=k331Line(r.y+.012,.025,pix.y)*pane;
 float post=k331Line(r.x-.018,.018+kind*.011,pix.x)*pane;
 float rail=k331Box(q,at-vec2(0.,h.y-.016),vec2(h.x+.051,.043),pix);
 float upper=smoothstep(-.18,.63,r.y/h.y);
 vec3 viewRay=reflect(-eye,n);
 float sky=clamp(.28+.23*viewRay.y+.27*upper+kind*.12,0.,1.);
 vec3 glaze=mix(vec3(.035,.049,.054),vec3(.103,.136,.145),sky);
 glaze*=1.+.11*sin(r.x*4.64+kind*1.6)-.05*cos(r.y*8.1+kind*2.);
 vec3 face=vec3(.523,.535,.504), reveal=vec3(.226,.249,.245), sash=vec3(.355,.387,.368);
 float side=sign(r.x),vert=sign(r.y);
 vec2 rem=h-abs(r);
 float bevelSide=1.-smoothstep(-.057,.057,rem.x-rem.y);
 vec3 sun=normalize(vec3(-.60,.74,-.31));
 vec3 bevel=normalize(n+.51*(k331Tangent*side*bevelSide+
                             vec3(0.,1.,0.)*vert*(1.-bevelSide)));
 float sun0=max(dot(n,sun),.10),factor=clamp(.79+.51*(dot(bevel,sun)-sun0)+.16*untrim,.52,1.19);
 face*=mix(1.,factor,relief);
 reveal*=mix(1.,.57+.33*smoothstep(-.48,.77,-r.y/h.y)+.18*(.5+.5*side),relief);
 sash*=mix(1.,.78+.22*(.5+.5*vert),relief);
 vec3 painted=mix(face,reveal,untrim);
 painted=mix(painted,sash,inset);
 painted=mix(painted,glaze,pane);
 painted=mix(painted,sash,clamp(transom*.80+post*.59,0.,1.));
 c=mix(c,painted,a);
 c=mix(c,face*(.90+relief*.13),rail*.87);
}
void k331Patch(inout vec3 c,vec2 q,vec2 pwidth,float relief,vec3 n,vec3 eye){
 float u=q.x, y=q.y;
 float toe=mix(${dd(W331.oldToe[0])},${dd(W331.oldToe[1])},clamp(u/k331W,0.,1.));
 float low=y-toe, high=k331Y-y;
 vec2 pix=max(pwidth*.53,vec2(.0005));
 // Keep the old corners and exact front toe, then taper only inward in metres.
 vec2 border=vec2(min(u,k331W-u)-${dd(W331.keepOuter)}-pix.x*1.16,
                  min(high-${dd(W331.keepOuter)}-pix.y*1.16,low-${dd(W331.keepToe)}-pix.y*.49));
 float w=smoothstep(0.,.135,border.x)*smoothstep(0.,.133,border.y);
 if(w>0.0){
  float age=.51*sin(u*.86+y*.47)+.26*sin(u*1.61-y*.85)+.23*cos(u*2.13+y*.61);
  float damp=(1.-smoothstep(.72,1.65,low+.08*age))*.158;
  float underEave=(1.-smoothstep(.08,1.15,high+.05*age))*.168;
  float seam=.37+.63*cos(6.2831853*(y-.023*sin(u*.58))/.198);
  float anti=1.-smoothstep(.055,.205,pwidth.y);
  float lap=seam*anti;
  vec3 board=vec3(.372,.408,.419)*(.976+.057*age-damp-underEave+.079*lap);
  float fascia=k331Line(high-.344,.039,pix.y);
  board=mix(board,vec3(.397,.423,.430),fascia*.34);
  ${SASH331.map((r)=>`k331Joinery(board,q,pix,vec2(${dd(r.u)},${dd(r.y)}),vec2(${dd(r.w/2)},${dd(r.h/2)}),${r.style}.0,relief,n,eye);`).join('\n  ')}
  c=mix(c,board,w);
 }
}
`;
const colorAnchor=' c*=.61+.51*k;';
const apply=`
 {
  vec2 fw=fwidth(k331At);
  const float k331Depth=1.;
  if(k331Wall==1&&gl_FrontFacing&&roof==0.&&facade==0.)k331Patch(c,k331At,fw,k331Depth,n,normalize(cameraPosition-wp));
 }
`;
/** Strict only-additions source compiler. No runtime diagnostic role branch,
 * extra samplers, textures, geometry, opacity, cut-outs, or depth changes.
 * Unknown or corrupted source yields undefined (caller keeps ordinary stock). */
export async function composeVictorianE1(b:Pair,profile:'raw'|'linked'='raw'):Promise<Pair|undefined>{
 try{
  if(profile!=='raw'&&profile!=='linked')return;
  const p=VICTORIAN_E1_PROGRAMS[profile];
  const v=b.vertex,f=b.fragment;
  const actual=await Promise.all([sha(v),sha(f)]);
  if(actual[0]!==p.stock.vertex.sha256||actual[1]!==p.stock.fragment.sha256)return;
  const vs=add(add(v,vTag,flat),spot,assign);
  const fs=once(add(f,vTag,fHead),colorAnchor,apply+colorAnchor);
  const out=await Promise.all([sha(vs),sha(fs)]);
  if(out[0]!==p.finish.vertex.sha256||out[1]!==p.finish.fragment.sha256)return;
  return Object.freeze({vertex:vs,fragment:fs});
 }catch{return;}
}
function allowedPrivate331(m:ShaderMaterial) {
 const callbacks=ShaderMaterial.prototype;
 return m instanceof ShaderMaterial&&m.type==='ShaderMaterial'&&m.side===DoubleSide&&
   m.blending===NormalBlending&&m.vertexColors&&m.depthTest&&m.depthWrite&&m.colorWrite&&
   !m.transparent&&!m.alphaToCoverage&&!m.polygonOffset&&!m.wireframe&&!m.alphaHash&&
   m.alphaTest===0&&m.opacity===1&&m.toneMapped&&m.depthFunc===LessEqualDepth&&m.visible&&
   m.forceSinglePass&&!m.premultipliedAlpha&&!m.stencilWrite&&!m.clipIntersection&&!m.clipShadows&&
   (m.clippingPlanes===null||m.clippingPlanes.length===0)&&!m.fog&&!m.lights&&!m.clipping&&!m.dithering&&
   m.name===''&&!Object.keys(m.uniforms).length&&!m.uniformsGroups.length&&
   !Object.keys(m.defines).length&&Object.values(m.extensions).every(x=>x===false)&&
   m.glslVersion===null&&m.onBeforeRender===callbacks.onBeforeRender&&
   m.onBeforeCompile===callbacks.onBeforeCompile&&m.customProgramCacheKey===callbacks.customProgramCacheKey;
}
/** Optional helper for one bounded preflight, not per-frame work. Exact source
 * buffers have a canonical immutable lifetime; a later caller must enforce live
 * references/versions, same bound owner/program and unchanged sorted draw slots.
 * This function receives a known prior P SHA as provenance, not as proof of live
 * GPU contents. It never mutates or disposes original geometry or material. */
export async function prepareVictorianE1Material(g:BufferGeometry,m:ShaderMaterial,wireSHA:string,priorNativePSHA:string){
 if(!allowedPrivate331(m))return;
 const a=m.vertexShader,b=m.fragmentShader;
 const live=()=>allowedPrivate331(m)&&a===m.vertexShader&&b===m.fragmentShader;
 const source=await composeVictorianE1({vertex:a,fragment:b});
 if(!source||!live()||!await certifyOld331(g,wireSHA,priorNativePSHA)||!live())return;
 const next=m.clone();
 next.vertexShader=source.vertex;next.fragmentShader=source.fragment;
 return next;
}

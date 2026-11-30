import {BufferAttribute,BufferGeometry,ClampToEdgeWrapping,DataTexture,LinearFilter,Matrix4,NoColorSpace,
 RGBAFormat,UnsignedByteType,Vector4} from 'three';

/** Detached reference recipe, not an in-game activation lease. */
export const LOT_GROUND=Object.freeze({
 id:'10-12',atlas:'q032122',
 chartSHA256:'f99eadf3e7d7b67ff76b846f3c76f09695377d6194fc27dd43293327941b3747',
 box:Object.freeze([-33812,6513,49,45] as const),
 dimensions:Object.freeze([256,256] as const),
 matrix:Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,-33511.66958390932,0,6568.609494547921,1]),
 lanes:Object.freeze([
  Object.freeze({key:'position',size:3,count:12769,version:2,type:Float32Array,
   sha256:'bad335ec0dbf24b60b78439d60bf3ee278ffbc46946012942436699009e0c98b'}),
  Object.freeze({key:'uv',size:2,count:12769,version:0,type:Float32Array,
   sha256:'ad45a06b38450170b20b3d76b1b5e60ed3c162a579f0b3361fe6013e3b66185a'}),
  Object.freeze({key:'index',size:1,count:75264,version:0,type:Uint16Array,
   sha256:'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa'})
 ]),
 linked:Object.freeze({
  vertex:'82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48',
  fragment:'30d61f34a5807c0eacbfcb74333317438ca3a6d45f0ac4b1a2df260cc9947046'
 }),
 graphics:Object.freeze({primitive:4,count:75264,type:5123,startByte:0,opaque:true,depthWrite:true,depthFunction:515,frontFace:2305,
  cullFace:1029,baseGLSL:'stock non-SURVEY_LIGHT ordinary N112 P/UV/E',extraDraws:0,extraTriangles:0,extraTexels:65536,mips:0})
});
type RGB=readonly[number,number,number];
type Weights=readonly[number,number,number,number];
export type GroundSource=Readonly<{vertexShader:string;fragmentShader:string}>;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const sat=(a:number)=>Math.min(1,Math.max(0,a));
const smooth=(lo:number,hi:number,x:number)=>{const t=sat((x-lo)/(hi-lo));return t*t*(3-2*t)};
const encoder=new TextEncoder();
async function digest(bytes:Uint8Array<ArrayBuffer>){
 const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),q=>q.toString(16).padStart(2,'0')).join('');
}

export function referenceMask(chart:Uint8Array,x:number,z:number):Weights{
 const [x0,z0,dx,dz]=LOT_GROUND.box,[w,h]=LOT_GROUND.dimensions;
 if(chart.length!==w*h*4||!Number.isFinite(x)||!Number.isFinite(z))throw Error('lot chart dimensions/support');
 if(x<=x0||x>=x0+dx||z<=z0||z>=z0+dz)return [0,0,0,0];
 const u=(x-x0)/dx*w-.5,v=(z-z0)/dz*h-.5,ix=Math.floor(u),iz=Math.floor(v);
 const at=(i:number,j:number,k:number)=>chart[(Math.max(0,Math.min(h-1,j))*w+Math.max(0,Math.min(w-1,i)))*4+k]/255;
 const ch=(k:number)=>lerp(lerp(at(ix,iz,k),at(ix+1,iz,k),u-ix),lerp(at(ix,iz+1,k),at(ix+1,iz+1,k),u-ix),v-iz);
 return [ch(0),ch(1),ch(2),ch(3)];
}
export function referenceGround(old:RGB,w:Weights,d:number,foot:number,coast:number,gain:number):RGB{
 // Exact no-op path must not perform any color arithmetic. CPU reference,
 // not a replacement for actual WebGL readback or clipping.
 if(gain<=0||coast<253.9||d>=151||foot>=.93||!w.slice(0,3).some(x=>x>0.))return old;
 const fade=sat(gain)*(1-smooth(103,151,d))*(1-smooth(.40,.93,foot));
 const weather=lerp(.5,w[3],1-smooth(.16,.56,foot));
 const a=fade*.69*w[0],b=fade*.72*w[1],shade=1.-fade*.185*w[2];
 const stone:[number,number,number]=[.114,.108,.096],leaf:[number,number,number]=[.070,.097,.044];
 const Y=(q:RGB)=>.2126*q[0]+.7152*q[1]+.0722*q[2];
 const lum=Y(old);
 const as=Math.min(lerp(.86,1.17,weather),1.39*lum/Y(stone));
 const bs=Math.min(lerp(.81,1.17,weather),1.30*lum/Y(leaf));
 const c=(i:0|1|2)=>lerp(lerp(old[i],stone[i]*as,a),leaf[i]*bs,b)*shade;
 return [c(0),c(1),c(2)];
}
export const LOT_GROUND_DECLARATIONS=`uniform sampler2D kgLotMask;
uniform vec4 kgLotBox;
uniform float kgLotGain;`;
export const LOT_GROUND_PASS=`
 // Historical geometry-informed illustrative finish; all derivatives and
 // original lighting remain above. Nothing is evaluated on exact gain=0.
 if(kgLotGain>0.0&&coast>=253.9&&d<151.0){
  vec2 kgUV=(p.xz-kgLotBox.xy)/kgLotBox.zw;
  if(all(greaterThan(kgUV,vec2(0.)))&&all(lessThan(kgUV,vec2(1.)))){
   float kgFoot=max(length(terrainDx.xz),length(terrainDy.xz));
   if(kgFoot<.93){
    // Explicit level zero, no derivative inside control flow and no mips
    // enlarge the CPU certified complete bilinear footprint.
    vec4 kgMat=textureLod(kgLotMask,kgUV,0.);
    if(max(max(kgMat.r,kgMat.g),kgMat.b)>0.){
     float kgFade=clamp(kgLotGain,0.,1.)*(1.-smoothstep(103.,151.,d))*(1.-smoothstep(.40,.93,kgFoot));
     float kgWeather=mix(.5,kgMat.a,1.-smoothstep(.16,.56,kgFoot));
     vec3 kgStone=vec3(.114,.108,.096)*mix(.86,1.17,kgWeather);
     vec3 kgLeaf=vec3(.070,.097,.044)*mix(.81,1.17,kgWeather);
     // Match the stock diffuse exposure envelope so these are never a
     // white guide strip or a source of light under existing canopy.
     vec3 kgLuma=vec3(.2126,.7152,.0722);
     float kgOldY=dot(col,kgLuma);
     kgStone*=min(1.,1.39*kgOldY/dot(kgStone,kgLuma));
     kgLeaf*=min(1.,1.30*kgOldY/dot(kgLeaf,kgLuma));
     col=mix(col,kgStone,kgFade*.69*kgMat.r);
     col=mix(col,kgLeaf,kgFade*.72*kgMat.g);
     col*=1.-kgFade*.185*kgMat.b;
    }
   }
  }
 }
`;
const cut=' col=stationGround(col,p.xz,coast);';
const main=' void main(){';
const derive='vec3 terrainDx=dFdx(p),terrainDy=dFdy(p);';
const baseLight='col*=.90+.31*light;';
const out='gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);';
function once(a:string,b:string){const i=a.indexOf(b);return i>=0&&i===a.lastIndexOf(b)?i:-1;}
/** Syntax-only detached splice. Geometry/actual owner/native source proofs
 * are required separately; this function is not authorization for any new
 * runtime path or other tint/seat profile. */
export function spliceLotGround(source:GroundSource):GroundSource|undefined{
 const {vertexShader:v,fragmentShader:f}=source;
 const x=once(f,main),y=once(f,cut),dx=once(f,derive),light=once(f,baseLight);
 if(!v.includes('p=w.xyz;vuv=uv;gl_Position=projectionMatrix*viewMatrix*w;')||
    dx<=x||dx>=y||x<0||y<0||light<=y||once(f,out)<light||
    /kgLot|\bksShoulder\b|\bkvGain\b|#\s*define\s+SURVEY_LIGHT\b/.test(v+f))return;
 return {vertexShader:v,fragmentShader:f.slice(0,x)+LOT_GROUND_DECLARATIONS+'\n'+
  f.slice(x,y+cut.length)+LOT_GROUND_PASS+f.slice(y+cut.length)};
}
export type TerrainInput=Readonly<{id:string;geometry:BufferGeometry;matrixWorld:Matrix4}>;
export type KernelInput=Readonly<{receiver:TerrainInput;actualLinked:GroundSource;chart:Uint8Array}>;
function lane(a:TerrainInput,key:string){return key==='index'?a.geometry.getIndex():a.geometry.getAttribute(key);}
function state(a:TerrainInput){
 const g=a.geometry;
 return a.id===LOT_GROUND.id&&a.matrixWorld.elements.every((v,i)=>Object.is(v,LOT_GROUND.matrix[i]))&&
  Object.keys(g.attributes).sort().join(',')==='position,uv'&&Object.keys(g.morphAttributes).length===0&&
  g.groups.length===0&&g.drawRange.start===0&&(g.drawRange.count===Infinity||g.drawRange.count===75264);
}
function lanesNow(a:TerrainInput){
 return LOT_GROUND.lanes.map(q=>{
  const b=lane(a,q.key);
  return b instanceof BufferAttribute&&b.array instanceof q.type&&!b.normalized&&
   b.itemSize===q.size&&b.count===q.count&&b.version===q.version?b:undefined;
 });
}
export async function prepareLotGround(s:KernelInput){
 if(!state(s.receiver)||s.chart.length!==262144)return;
 const pinnedGeometry=s.receiver.geometry;
 const attrs=lanesNow(s.receiver);
 if(attrs.some(x=>!x))return;
 const arrays=attrs.map(x=>x!.array);
 const data=new Uint8Array(s.chart);
 const source=s.actualLinked,vertex=source.vertexShader,fragment=source.fragmentShader;
 const linked=spliceLotGround({vertexShader:vertex,fragmentShader:fragment});if(!linked)return;
 const pins=await Promise.all([
  ...arrays.map(x=>digest(new Uint8Array(new Uint8Array(x.buffer,x.byteOffset,x.byteLength)))),
  digest(data),digest(encoder.encode(vertex)),digest(encoder.encode(fragment))
 ]);
 if(pins.some((v,i)=>v!==[...LOT_GROUND.lanes.map(q=>q.sha256),LOT_GROUND.chartSHA256,LOT_GROUND.linked.vertex,LOT_GROUND.linked.fragment][i]))return;
 let disposed=false;
 const sameReceiver=(next:TerrainInput)=>{
  if(disposed||next.geometry!==pinnedGeometry||!state(next))return false;
  const now=lanesNow(next);
  return now.every((q,i)=>q===attrs[i]&&q?.array===arrays[i]);
 };
 if(s.actualLinked!==source||source.vertexShader!==vertex||source.fragmentShader!==fragment||!sameReceiver(s.receiver))return;
 const [w,h]=LOT_GROUND.dimensions;
 const mask=new DataTexture(data,w,h,RGBAFormat,UnsignedByteType,undefined,
  ClampToEdgeWrapping,ClampToEdgeWrapping,LinearFilter,LinearFilter,1,NoColorSpace);
 mask.flipY=false;mask.generateMipmaps=false;mask.unpackAlignment=1;mask.premultiplyAlpha=false;
 mask.name='Detached Kensington lot-ground chart';mask.needsUpdate=true;
 const uniforms=Object.freeze({kgLotMask:Object.freeze({value:mask}),
  kgLotBox:Object.freeze({value:new Vector4(...LOT_GROUND.box)}),kgLotGain:{value:0}});
 return Object.freeze({linkedReference:linked,uniforms,sameReceiver,graphics:LOT_GROUND.graphics,
  dispose(){if(!disposed){uniforms.kgLotGain.value=0;disposed=true;mask.dispose();}}});
}

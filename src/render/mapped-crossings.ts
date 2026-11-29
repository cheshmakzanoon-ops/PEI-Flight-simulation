import{BufferAttribute,Color,MeshStandardMaterial,REVISION,ShaderLib,type BufferGeometry}from'three';
import{CROSSING_TILES}from'./mapped-crossings.generated.ts';
const MAX_PANELS=12,STRIDE=169,tar=new Color(0x5e5b52).toArray().map(Math.fround);
export function mappedCrossingsRequested(q:URLSearchParams){
 return [...q.keys()].every(k=>k==='departure'||k==='diagnostics'||k==='scenery')&&q.getAll('departure').length<=1&&
  q.getAll('diagnostics').length<=1&&q.getAll('scenery').length<=1&&q.getAll('scenery').every(v=>!v||v==='standard')&&q.get('departure')!=='bridge';
}
export type CrossingBatch={slots:Uint8Array;axes:Float32Array;profile:Float32Array;count:number;cache:string;hook:string};
/** Exact native six-vertex positions/normals, original asphalt roles/colours and an intact mixed road tile.
 * Reject before allocating the vertex buffer, let alone modifying live geometry. */
export function crossingBatch(g:BufferGeometry,tile:string,base:MeshStandardMaterial,road?:string):CrossingBatch|undefined{
 const spec=CROSSING_TILES[tile];if(REVISION!=='187'||!spec||road!=='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1'||base.customProgramCacheKey()!==spec[1]||g.index||g.indirect||Object.values(g.morphAttributes).some(a=>!!a?.length)||g.groups.length||g.drawRange.start!==0||(g.drawRange.count!==Infinity&&g.drawRange.count!==spec[0])||Object.keys(g.attributes).sort().join(',')!=='color,normal,position,roadSurface')return;
 const {position:p,roadSurface:r,color:c,normal:n}=g.attributes;if(!(p instanceof BufferAttribute)||!(r instanceof BufferAttribute)||!(c instanceof BufferAttribute)||!(n instanceof BufferAttribute)||
  !(p.array instanceof Float32Array)||!(c.array instanceof Float32Array)||!(n.array instanceof Float32Array)||!(r.array instanceof Int8Array)||!r.normalized||p.normalized||c.normalized||n.normalized||
  [p,r,c,n].some(a=>a.count!==spec[0])||p.itemSize!==3||r.itemSize!==2||c.itemSize!==3||n.itemSize!==3)return;
 try{
  const data=Uint8Array.from(atob(spec[3]),v=>v.charCodeAt(0)),v=new DataView(data.buffer),count=data.length/STRIDE;
  if(!Number.isInteger(count)||count<1||count>MAX_PANELS)return;
  const axes=new Float32Array(MAX_PANELS*4),profile=new Float32Array(MAX_PANELS*2),starts:number[]=[];
  for(let i=0;i<count;i++){
   const at=i*STRIDE,start=v.getUint32(at,true),style=v.getUint8(at+96),h=v.getFloat32(at+92,true);
   if(start%6||start+6>p.count||start<=(starts.at(-1)??-6)||style<1||style>3||!(h>1&&h<8))return;
   for(let k=0;k<18;k++)if(p.array[start*3+k]!==v.getFloat32(at+4+k*4,true)||n.array[start*3+k]!==v.getFloat32(at+97+k*4,true)||c.array[start*3+k]!==tar[k%3])return;
   for(let k=0;k<6;k++)if(r.array[2*(start+k)]!==([1,4,5].includes(k)?-127:127)||r.array[2*(start+k)+1]!==64||!(n.getY(start+k)>.6))return;
   for(let k=0;k<4;k++)axes[i*4+k]=v.getFloat32(at+76+4*k,true);
   if(!axes.subarray(i*4,i*4+4).every(Number.isFinite)||Math.abs(Math.hypot(axes[i*4+2],axes[i*4+3])-1)>1e-5)return;
   profile[i*2]=h;profile[i*2+1]=style;starts.push(start);
  }
  const slots=new Uint8Array(p.count);starts.forEach((start,i)=>slots.fill(i+1,start,start+6));
  return{slots,axes,profile,count,cache:spec[1],hook:spec[2]};
 }catch{return;}
}
const vs=`
 attribute float crossingSlot;uniform vec4 crossingAxes[12];uniform vec2 crossingProfile[12];
 varying vec2 vCrossingMetres;flat out vec2 vCrossingStyle;
`;
/** CDF of the sum of two independent uniforms: area coverage of a linear metric interval
 * across an oblique pixel. Periodic bars use exact box primitives, not point-sampled modulo. */
export const crossingGLSL=`
 varying vec2 vCrossingMetres;flat in vec2 vCrossingStyle;
 float crCdf(float t,vec2 d){
  float a=max(max(d.x,d.y),.00002),b=max(min(d.x,d.y),.00001),k=.5*(a+b);
  if(t<=-k)return 0.;if(t>=k)return 1.;float lo=.5*(a-b);
  if(t< -lo){float z=t+k;return z*z/(2.*a*b);}if(t>lo){float z=k-t;return 1.-z*z/(2.*a*b);}return .5+t/a;
 }
 float crStrip(float t,float halfWidth,vec2 footprint){return clamp(crCdf(t+halfWidth,footprint)-crCdf(t-halfWidth,footprint),0.,1.);}
 // Integrated periodic bar of width .32m in a .68m representative cadence.
 float crI(float x){const float p=.68,w=.32;float n=floor(x/p),u=x-n*p;return n*w+min(u,w);}
 float crJ(float x){const float p=.68,w=.32;float n=floor(x/p),u=x-n*p,h=min(u,w);
  return .5*w*p*n*(n+1.)-.5*w*w*n+n*w*u+.5*h*h+w*max(0.,u-w);}
 float crBars(float t,vec2 d){
  float a=max(d.x,d.y),b=min(d.x,d.y),x=t+.16;
  if(a<.004)return step(mod(x,.68),.32);
  if(b<.025)return clamp((crI(x+.5*a)-crI(x-.5*a))/a,0.,1.);
  return clamp((crJ(x+.5*(a+b))-crJ(x+.5*(a-b))-crJ(x+.5*(-a+b))+crJ(x-.5*(a+b)))/(a*b),0.,1.);
 }
`;
const block=`
 float crossingAmount=0.;
 if(vCrossingStyle.y>.5){
  vec2 m=vCrossingMetres,dx=dFdx(m),dy=dFdy(m),dt=abs(vec2(dx.x,dy.x)),du=abs(vec2(dx.y,dy.y));
  float longest=max(dt.x+dt.y,du.x+du.y),distanceFade=1.-smoothstep(1.9,4.,longest);
  if(distanceFade>0.&&abs(m.x)<vCrossingStyle.x+.5*(dt.x+dt.y)&&abs(m.y)<1.2+.5*(du.x+du.y)){
   float extent=crStrip(m.x,vCrossingStyle.x,dt),width=crStrip(m.y,1.2,du);
   float edges=min(width,crStrip(m.y-1.105,.095,du)+crStrip(m.y+1.105,.095,du));
   float style=vCrossingStyle.y;
   float amount=style<1.5?edges:style<2.5?width*crBars(m.x,dt):edges+(width-edges)*crBars(m.x,dt);
   crossingAmount=extent*amount*distanceFade;
   if(crossingAmount>.0001){
    float grain=.82+.07*roadNoise(vRoadWorld*.59);
    vec3 pigment=vec3(.64,.647,.608)*(1.+.08*(roadNoise(vRoadWorld*1.63)-.5));
    diffuseColor.rgb=mix(diffuseColor.rgb,pigment,crossingAmount*grain);
   }
  }
 }
`;
function inject(src:string,at:string,extra:string,after=false){if(src.indexOf(at)<0||src.indexOf(at)!==src.lastIndexOf(at))throw Error('Changed mapped road shader anchor');
 return src.replace(at,after?at+extra:extra+at);}
export function crossingMaterial(stock:MeshStandardMaterial,batch:CrossingBatch){
 if(stock.customProgramCacheKey()!==batch.cache||Object.keys(stock.defines??{}).some(k=>k!=='STANDARD')||!stock.vertexColors||stock.transparent||!stock.depthTest||!stock.depthWrite||stock.wireframe)return;
 // Same two rolling checks and length as the offline stock r187 source probe. This is a
 // drift detector, not authentication; geography is independently pinned to full SHA-256.
 const original={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}};
 try{stock.onBeforeCompile(original as Parameters<typeof stock.onBeforeCompile>[0],undefined!);}catch{return;}
 const text=original.vertexShader+'\0'+original.fragmentShader;let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=(Math.imul(b,33)^c)>>>0;}
 if([text.length,(a>>>0).toString(16),(b>>>0).toString(16)].join(':')!==batch.hook)return;
 const m=stock.clone(),hook=stock.onBeforeCompile;
 m.customProgramCacheKey=()=>batch.cache+'|mapped-crossings-v1';m.onBeforeCompile=(s,r)=>{
  hook.call(stock,s,r);s.uniforms.crossingAxes={value:batch.axes};s.uniforms.crossingProfile={value:batch.profile};
  s.vertexShader=inject(inject(s.vertexShader,'#include <common>',vs,true),'#include <begin_vertex>',`
   vCrossingMetres=vec2(0.);vCrossingStyle=vec2(0.);
   if(crossingSlot>.5){int i=int(crossingSlot+.5)-1;vec4 basis=crossingAxes[i];
    vec2 offset=position.xz-basis.xy;vCrossingMetres=vec2(dot(offset,basis.zw),dot(offset,vec2(-basis.w,basis.z)));vCrossingStyle=crossingProfile[i];}
  `,true);
  s.fragmentShader=inject(inject(inject(s.fragmentShader,'#include <common>',crossingGLSL,true),'#include <alphatest_fragment>',block),'#include <metalnessmap_fragment>',`
   // Thin, muted illustrative paint follows the unchanged asphalt normal and sun;
   // retain strong surface roughness instead of making a bright emissive road stamp.
   if(crossingAmount>.0001)roughnessFactor=mix(roughnessFactor,max(.76,roughnessFactor-.065),crossingAmount*.8);
  `);
 };
 // Check both post-parent shader strings before any live material change. The native bake separately verifies linkage.
 try{const probe={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(probe as Parameters<typeof m.onBeforeCompile>[0],undefined!);}
 catch{m.dispose();return;}
 return m;
}

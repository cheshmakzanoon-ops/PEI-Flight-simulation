/** Authored wall finish for verified older house envelopes, not a recorded
 * facade. Detached module, no flight option/renderer/scene mutation. */
import {BufferAttribute,Material,ShaderMaterial,type BufferGeometry} from 'three';
import {forkLiveShaderUniforms} from './stock-uniforms.ts';
import {GOWER} from './floor-plan.ts';

type RGB=readonly [number,number,number];
type Sample=Readonly<{old:RGB;tint:RGB;u:number;y:number;du:number;dy:number;toeA:number;toeB:number;topA:number;topB:number;
 width:number;distance:number;sun:number;gain:number;faceTone:number;wear:number}>;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const sm=(a:number,b:number,x:number)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
const fract=(x:number)=>x-Math.floor(x);
const mix=(a:number,b:number,x:number)=>a+(b-a)*x;
const A=(x:number,a:number,b:number)=>Math.floor(x)*(b-a)+Math.min(b-a,Math.max(0,fract(x)-a));
const bnd=(x:number,w:number,a:number,b:number)=>(A(x+w*.5,a,b)-A(x-w*.5,a,b))/w;
export function facadeWeights(v:Sample){
 const u=clamp(v.u/v.width),low=mix(v.toeA,v.toeB,u),high=mix(v.topA,v.topB,u),
 above=v.y-low,clear=high-v.y,q=clamp(above/Math.max(2.8,high-low));
 const dz=Math.max(.008,v.dy),dx=Math.max(.008,v.du),comparison=clamp(v.gain)*
  (1-sm(182,334,v.distance))*sm(.025,.23,Math.min(above,clear))*sm(.025,.23,Math.min(v.u,v.width-v.u));
 const upper=sm(.45,.77,q),diffuse=1-sm(.05,.32,Math.max(dx,dz));
 const course=bnd((v.y-v.toeA)/.19,Math.max(.001,dz/.19),.66,.88);
 const lip=bnd((v.y-v.toeA)/.19,Math.max(.001,dz/.19),.53,.66);
 // Seam, skirt, and lap relief are art under an unchanged roof — not a
 // measured eave, an extra normal, shadow receiver, or merged window.
 const plinth=.15*(1-sm(.62,1.12,above));
 const under=.102*(1-sm(.095,.39,clear));
 const panel=(v.wear-.5)*(.064+.023*diffuse)+(v.faceTone-.5)*.023;
 return {comparison,upper,attenuation:.36+.48*upper,
  base:.81+.19*sm(0,3.8,above),
  response:1.+panel-plinth-under+diffuse*(-.094*(.56+.44*v.sun)*course+.067*(.29+.71*v.sun)*lip)};
}
export function gowerResponse(v:Sample):RGB{
 if(v.gain===0||v.distance>=334)return v.old;
 const w=facadeWeights(v);
 if(w.comparison===0)return v.old;
 return v.old.map((old,i)=>mix(old,mix(old,v.tint[i]*w.base,w.attenuation)*w.response,w.comparison)) as unknown as RGB;
}
type Uniform<T>={value:T};
type Stamp={profile:()=>boolean;authority:()=>boolean;geometry:BufferGeometry;material:ShaderMaterial;
 wire:ArrayBuffer;atlas:string;groupIndex:string};
export type Option={gain:Uniform<number>;role:Uniform<number>};
const lanes=Object.keys(GOWER.whole);
const snapshot=(g:BufferGeometry)=>{
 if(g.index||g.indirect||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
  Object.keys(g.attributes).sort().join(',')!==[...lanes].sort().join(','))return;
 const list=lanes.map(name=>({name,a:g.getAttribute(name)}));
 if(list.some(({name,a})=>!(a instanceof BufferAttribute)||!(a.array instanceof (name==='facadeStyle'?Uint8Array:Float32Array))||a.normalized||
  a.count!==GOWER.n||a.itemSize!==(name==='topFlag'||name==='facadeStyle'?1:name==='uv'?2:3)))return;
 return list.map(({name,a})=>{const b=a as BufferAttribute;return{name,p:b,a:b.array,v:b.version,size:b.itemSize};});
};
const unwrap=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
async function sha(byte:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(byte)))).map(b=>b.toString(16).padStart(2,'0')).join('');}
const sourceEqual=(s:string,w:string)=>s.indexOf(w)>=0&&s.indexOf(w)===s.lastIndexOf(w);
const whole=(g:BufferGeometry,s:NonNullable<ReturnType<typeof snapshot>>)=>s.every(({name,p,a,v,size})=>{
 const q=g.getAttribute(name);
 return p===q&&q.array===a&&p.version===v&&p.itemSize===size&&p.count===GOWER.n&&!p.normalized;
});
export async function prepareGower(stamp:Stamp,gain:Uniform<number>={value:0},role:Uniform<number>={value:0}){
 const {material:m,geometry:g}=stamp;
 // Calibration has no geometry or scene mutation; range transport is owned
 // by the existing Buildings stream. A new paint must still prove the
 // actual linked original shader/VAO from the old render observer.
 if(stamp.groupIndex!==GOWER.tile||stamp.atlas!==GOWER.atlas||!stamp.profile()||!stamp.authority()||!(m instanceof ShaderMaterial)||
  !m.vertexColors||!m.depthWrite||m.transparent||!m.depthTest||m.wireframe||m.uniformsGroups.length||
  m.onBeforeCompile!==Material.prototype.onBeforeCompile||m.customProgramCacheKey!==Material.prototype.customProgramCacheKey||
  gain.value!==0||role.value!==0)return;
 const s=snapshot(g),P=m.vertexShader,F=m.fragmentShader,mv=m.version;
 if(!s)return;
 const verified=await Promise.all([
  sha(new Uint8Array(stamp.wire)),sha(new TextEncoder().encode(P)),sha(new TextEncoder().encode(F)),
  ...s.map(q=>sha(unwrap(q.a))),
 ]);
 if(verified[0]!==GOWER.wire||verified[1]!==GOWER.stockShader.vertexSHA256||verified[2]!==GOWER.stockShader.fragmentSHA256||
  s.some((q,i)=>verified[i+3]!==GOWER.whole[q.name as keyof typeof GOWER.whole]))return;
 const matFlags=()=>[
  m.version,m.vertexColors,m.transparent,m.blending,m.alphaHash,m.alphaTest,m.alphaToCoverage,m.depthTest,m.depthWrite,m.depthFunc,m.side,m.opacity,
  m.colorWrite,m.premultipliedAlpha,m.toneMapped,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,m.clippingPlanes,m.uniformsGroups,
  m.uniforms,m.onBeforeCompile,m.customProgramCacheKey,
 ];
 const flags=matFlags();
 const current=()=>{
  try{
   return stamp.profile()&&stamp.authority()&&m.version===mv&&m.vertexShader===P&&m.fragmentShader===F&&
    s.length===Object.keys(g.attributes).length&&whole(g,s)&&!!snapshot(g)&&matFlags().every((x,i)=>Object.is(x,flags[i]));
  }catch{return false;}
 };
 if(!current())return;
 const source=buildGowerSources(P,F);
 if(!source)return;
 const geometryPlot=new Float32Array(GOWER.faces.flatMap(q=>q.slice(2,7)));
 const values=Float32Array.from(GOWER.faces.flatMap(([_i,_owner,_w,toeA,topA,toeB,topB])=>[toeA,topA,toeB,topB]));
 const spans=Float32Array.from(GOWER.faces.map(q=>q[2]));
 // Further binders will require exact vector values before each opted
 // paint; no import or shader file reads from a player-supplied URL.
 const draft=forkLiveShaderUniforms(m,{gowerGain:gain,gowerMark:role,
  gowerBands:{value:values},gowerWidths:{value:spans}});
 draft.vertexShader=source.vertexShader;draft.fragmentShader=source.fragmentShader;
 // The compact plan is useful to independent marker tests, not a render
 // texture and not a live wrapper around any renderer method.
 return {draft,current,gain,role,plot:geometryPlot,stock:m,
  source:verified.slice(0,3),dispose:()=>draft.dispose()};
}
export function buildGowerSources(vertex:string,fragment:string){
 const V=' void main(){vec4 p=modelMatrix*vec4(position,1.);';
 const F=' void main(){';
 const END='  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);';
 const PROXY=' float d=distance(wp,cameraPosition),fine=1.-smoothstep(220.,1250.,d);';
 const LAST=' #include <colorspace_fragment>';
 if(!sourceEqual(vertex,V)||![F,END,PROXY,LAST].every(x=>sourceEqual(fragment,x)))return;
 const declaration='\nflat out int gowerFace;\n';
 const blocks:{start:number;end:number;owner:number;first:number}[]=[];
 for(const [i,[start,owner]] of GOWER.faces.entries()){
  const last=blocks.at(-1);
  if(last?.end===start&&last.owner===owner)last.end+=6;
  else blocks.push({start,end:start+6,owner,first:i});
 }
 const which=blocks.map(({start,end,first})=>'if(gl_VertexID>='+start+'&&gl_VertexID<'+end+')return '+first+'+(gl_VertexID-'+start+')/6;').join('\n ');
 const v=vertex.replace(V,declaration+'int gowerRole(){\n '+which+'\n return -1;\n }'+V+'gowerFace=gowerRole();');
 const size=GOWER.faces.length;
 const body=/*glsl*/`
 flat in int gowerFace;
 uniform float gowerGain,gowerMark;
 uniform vec4 gowerBands[${size}];
 uniform float gowerWidths[${size}];
 float gowerIntegral(float x,float w,float a,float b){
  return (area(x+w*.5,a,b)-area(x-w*.5,a,b))/w;
 }
 float gowerSmooth(vec2 v){
  vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(warmWindowHash(i),warmWindowHash(i+vec2(1.,0.)),f.x),
                mix(warmWindowHash(i+vec2(0.,1.)),warmWindowHash(i+vec2(1.,1.)),f.x),f.y);
 }
 vec3 gowerShade(vec3 old,vec3 seed,vec2 UV,float y,float dist,float sun,vec2 pixel,int role){
  vec4 m=gowerBands[role];float W=gowerWidths[role];
  vec2 toeEave=mix(m.xy,m.zw,clamp(UV.x/W,0.,1.));
  float foot=y-toeEave.x,head=toeEave.y-y;
  float fade=clamp(gowerGain,0.,1.)*(1.-smoothstep(182.,334.,dist))*
   smoothstep(.025,.23,min(foot,head))*smoothstep(.025,.23,min(UV.x,W-UV.x));
  if(fade<=0.)return old;
  float above=clamp(foot/max(2.8,toeEave.y-toeEave.x),0.,1.);
  float trim=1.-smoothstep(.05,.32,max(pixel.x,pixel.y));
  float p=(y-m.x)/.19,fw=max(.001,pixel.y/.19);
  float shade=gowerIntegral(p,fw,.66,.88),lip=gowerIntegral(p,fw,.53,.66);
  float skirt=.15*(1.-smoothstep(.62,1.12,foot));
  float eave=.102*(1.-smoothstep(.095,.39,head));
  float wear=gowerSmooth(vec2(UV.x*1.11,y*.77)+vec2(float(role)*.631,19.));
  float faceTone=warmWindowHash(vec2(float(role),4.31));
  float response=1.+(wear-.5)*(.064+.023*trim)+(faceTone-.5)*.023-skirt-eave+
    trim*(-.094*(.56+.44*sun)*shade+.067*(.29+.71*sun)*lip);
  vec3 body=seed*(.81+.19*smoothstep(0.,3.8,foot));
  vec3 finish=mix(old,body,.36+.48*smoothstep(.45,.77,above))*response;
  return mix(old,finish,fade);
 }
 `;
 const f=fragment.replace(F,body+F).replace(PROXY,
  ' vec2 gowerPixel=max(vec2(.008),vec2(fwidth(uv2d.x),fwidth(wp.y)));\n'+PROXY)
  .replace(END,END+'\n  if(gowerGain>0.&&gowerFace>=0&&d<334.)c=gowerShade(c,tint,uv2d,wp.y,d,k,gowerPixel,gowerFace);')
  .replace(LAST,LAST+'\n if(gowerFace>=0&&roof<.5&&abs(facade)<.1&&gowerMark>.5){gl_FragColor.rgb=gowerMark<1.5?vec3(11.,244.,143.)/255.:vec3(248.,19.,117.)/255.;}');
 return {vertexShader:v,fragmentShader:f};
}

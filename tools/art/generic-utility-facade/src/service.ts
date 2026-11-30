import {BufferAttribute,BufferGeometry,DoubleSide,ShaderMaterial,Vector3} from 'three';
import stock from './stock.json' with {type:'json'};

const start=' else if(roof<.5){\n  vec2 grid=uv2d/vec2(2.62,3.08);';
const end='  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);';
const projection=' float d=distance(wp,cameraPosition),fine=1.-smoothstep(220.,1250.,d);';
const code=/* glsl */`
 uniform float detachedServiceGain;
 float dsP(float u,float a,float b){return (b-a)*floor(u)+clamp(fract(u)-a,0.0,b-a);}
 float dsBand(float x,float px,float period,float a,float b){
  float u=x/period,w=max(px/period,.001);
  return clamp((dsP(u+w*.5,a,b)-dsP(u-w*.5,a,b))/w,0.,1.);
 }
 vec3 dsWall(vec3 oldTint,vec2 uv,vec2 px){
  // Illustrative matte utility panels, not a statement about any cladding material.
  // All widths are in these original game's metres. Rounded, analytic footprint
  // filtering and stable distance fade; no texture, time, world grid or noise.
  float detail=1.-smoothstep(.062,.77,px.x);
  float rib=dsBand(uv.x,px.x,.285,.078,.158);
  float rolled=dsBand(uv.x,px.x,.285,.162,.259);
  float lap=dsBand(uv.x,px.x,1.435,.026,.050);
  float skirt=1.-smoothstep(.65,.94,uv.y);
  float footing=1.-smoothstep(.47,1.56,uv.y);
  float fadeWeather=1.-smoothstep(.37,1.45,max(px.x,px.y));
  float patina=.018*sin(dot(uv,vec2(.61,1.48)))+.013*sin(dot(uv,vec2(1.28,-.83))+.8);
  vec3 body=mix(oldTint*vec3(.91,.95,1.00),vec3(.253,.276,.287),.40);
  vec3 c=body*(1.-detail*(.145*rib+.123*lap)+.047*detail*rolled+fadeWeather*patina);
  return mix(c*(1.-.09*footing),body*.70,skirt*.78);
 }`;
const once=(s:string,a:string)=>s.indexOf(a)!==-1&&s.indexOf(a)===s.lastIndexOf(a);
function replace(s:string,a:string,b:string){
 if(!once(s,a))throw Error('Original shader anchor changed');
 return s.replace(a,b);
}

export function makeStockMaterial(){
 if(stock.shader.side!==DoubleSide||!stock.shader.opaque||!stock.shader.depthWrite||!stock.shader.depthTest)throw Error('Stock material layout');
 return new ShaderMaterial({vertexShader:stock.shader.vertex,fragmentShader:stock.shader.fragment,vertexColors:true,side:DoubleSide});
}
/** Isolated exact stock material only, never a live or arbitrary-tile adapter. */
export function makeServiceMaterial(old:ShaderMaterial,gain=1){
 if(old.vertexShader!==stock.shader.vertex||old.fragmentShader!==stock.shader.fragment||
    old.side!==DoubleSide||!old.vertexColors||old.transparent||old.opacity!==1||!old.depthWrite||!old.depthTest||
    Object.keys(old.uniforms).length||old.uniformsGroups.length||(gain!==0&&gain!==1))throw Error('Not the exact old opaque shader profile');
 let active=replace(old.fragmentShader,' void main(){',code+'\n void main(){');
 active=replace(active,projection,' vec2 detachedWallPixel=fwidth(uv2d);\n'+projection);
 active=replace(active,start,' else if(roof<.5){\n  if(detachedServiceGain==1.&&facade==0.){c=dsWall(tint,uv2d,detachedWallPixel);}else{\n  vec2 grid=uv2d/vec2(2.62,3.08);');
 active=replace(active,end,end+'\n  }');
 const m=old.clone();
 m.fragmentShader=active;m.uniforms={detachedServiceGain:{value:gain}};
 return m;
}
export function makeStockGeometry(){
 const g=new BufferGeometry();
 for(const [name,data] of Object.entries(stock.geo)){
  const a=data.kind==='Float32Array'?new Float32Array(Uint32Array.from(data.words).buffer):
    data.kind==='Uint8Array'?Uint8Array.from(data.words):undefined;
  if(!a||a.some(x=>!Number.isFinite(x))||a.length%data.itemSize!==0)throw Error('Invalid stock attribute');
  g.setAttribute(name,new BufferAttribute(a,data.itemSize,false));
 }
 if(g.getAttribute('position').count!==42||g.getAttribute('facadeStyle').array.some(v=>v!==0))throw Error('Wrong generic shell');
 for(const x of ['color','facadeStyle','normal','topFlag','uv'])if(g.getAttribute(x).count!==42)throw Error('Mismatched geometry');
 g.computeBoundingSphere();
 return g;
}
export const studioCenter=new Vector3(...stock.center as [number,number,number]);
const poseNames=['joinery','low','return'] as const;
export type StudioView=typeof poseNames[number];
export type StudioArm='old'|'neutral'|'service';
export function studioPose(view:StudioView){
 if(!poseNames.includes(view))throw Error('Unregistered camera');
 const d=stock.views[view].eyeFromCenter as [number,number,number];
 return {eye:studioCenter.clone().add(new Vector3(...d)),target:studioCenter.clone().add(new Vector3(0,stock.raster.lookAboveStudioGround,0))};
}
export {stock};

// Double-precision comparison oracle for the analytically filtered seams (the
// test is not GPU derivative or source-colour qualification).
export function averagedBand(x:number,px:number,period:number,a:number,b:number){
 const u=x/period,w=Math.max(px/period,.001);
 const int=(v:number)=>{const f=Math.floor(v);return (b-a)*f+Math.min(b-a,Math.max(0,v-f-a));};
 return Math.min(1,Math.max(0,(int(u+w*.5)-int(u-w*.5))/w));
}
export function utilitySample(tint:readonly number[],u:number,v:number,pxX:number,pxY:number){
 const s=(lo:number,hi:number,x:number)=>{const a=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));return a*a*(3-2*a);};
 const f=1-s(.062,.77,pxX),r=averagedBand(u,pxX,.285,.078,.158),rim=averagedBand(u,pxX,.285,.162,.259);
 const lap=averagedBand(u,pxX,1.435,.026,.050),skirt=(1-s(.65,.94,v))*.78,foot=1-s(.47,1.56,v);
 const w=(1-s(.37,1.45,Math.max(pxX,pxY)))*(.018*Math.sin(.61*u+1.48*v)+.013*Math.sin(1.28*u-.83*v+.8));
 return tint.map((t,i)=>{const body=.60*t*[.91,.95,1][i]+.40*[.253,.276,.287][i];
  return body*((1-f*(.145*r+.123*lap)+.047*f*rim+w)*(1-.09*foot)*(1-skirt)+.70*skirt);});
}

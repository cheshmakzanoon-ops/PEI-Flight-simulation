/* Original detached façade kit. Local wall plate only, no world/package IDs or placement. */
import {BufferAttribute,BufferGeometry,FrontSide,ShaderMaterial,Vector3} from 'three';

type Pt=readonly [number,number,number];
type RGB=readonly [number,number,number];
type Quad=readonly [Pt,Pt,Pt,Pt];
export type Loom='near-pair'|'broad-pair'|'uneven-bay';
export type Finish='oyster-ash'|'greyed-sage'|'soft-ochre';
export type Detail='flight'|'inboard-mullion';
export interface WallEnvelope{
 readonly width:number;
 readonly toe:readonly [number,number];
 readonly eave:readonly [number,number];
 /** Independent available depth inside the selected wall. Never inferred here. */
 readonly availableInboardM:number;
 readonly claritySillLiftM?:number; // detached exact-ground study datum only
}
export interface Mouth {
 readonly left:number;readonly right:number;readonly sill:number;readonly head:number;
 readonly sashes:1|2|3;
}
type Rect=readonly [number,number,number,number]; // left,base,right,head
export const LAYERS=['skin','outer-return','casing','inner-return','glazing','mullion','sill','gable-field'] as const;
export const MATERIAL_PALETTES:Readonly<Record<Finish, readonly RGB[]>>=Object.freeze({
 'oyster-ash': [[180,177,161],[145,141,125],[202,192,171],[119,122,111],[104,125,128],[180,177,161],[194,188,169],[176,173,155]],
 'greyed-sage':[[160,170,150],[124,135,117],[185,187,165],[102,116,111],[91,117,120],[164,175,157],[176,181,161],[151,161,145]],
 'soft-ochre': [[184,166,145],[143,125,103],[199,184,158],[120,108,102],[105,121,127],[172,158,143],[185,168,147],[176,158,137]],
});
for(const a of Object.values(MATERIAL_PALETTES)){Object.freeze(a);for(const v of a)Object.freeze(v);}
const has=(x:object,k:PropertyKey)=>Object.prototype.hasOwnProperty.call(x,k);
type ApertureSpec=readonly [center:number,spanFraction:number,clearFootM:number,heightM:number,sashes:1|2|3];
const LOOMS:Readonly<Record<Loom,readonly ApertureSpec[]>>={
 'near-pair':[[.226,.116,1.26,1.43,1],[.389,.115,1.26,1.43,1],[.751,.166,1.39,1.25,2]],
 'broad-pair':[[.283,.202,1.31,1.40,2],[.711,.191,1.33,1.43,2]],
 'uneven-bay':[[.211,.115,1.43,1.25,1],[.599,.263,1.17,1.55,3]],
};
const F32=Math.fround;
const mix=(l:number,r:number,t:number)=>l+(r-l)*t;
const bottom=(b:WallEnvelope,x:number)=>mix(b.toe[0],b.toe[1],x/b.width);
const top=(b:WallEnvelope,x:number)=>mix(b.eave[0],b.eave[1],x/b.width);
const closish=(d:number,l:number,r:number)=>Number.isFinite(d)&&d>=l&&d<=r;
const MIN_CORNER=1.05, MIN_SOLID_BETWEEN=.64, MIN_SILL=1.02, MIN_HEAD=.54;
export const LIMITS=Object.freeze({minWidthM:12,maxWidthM:19,minWallHeightM:3.60,maxWallHeightM:5.2,
 minCornerM:MIN_CORNER,minBetweenM:MIN_SOLID_BETWEEN,minToeM:MIN_SILL,minEaveM:MIN_HEAD,
 panelPlaneZ:0,deepestPlaneZ:-.284,requiredInboardM:.33});
function valid(b:WallEnvelope){
 if(!closish(b.width,LIMITS.minWidthM,LIMITS.maxWidthM)||!Array.isArray(b.toe)||!Array.isArray(b.eave)||
    b.toe.length!==2||b.eave.length!==2||![...b.toe,...b.eave].every(y=>closish(y,-2,7))||
    !closish(b.availableInboardM,LIMITS.requiredInboardM,9)||!closish(b.claritySillLiftM??0,0,.36)||
    !b.toe.every((y,i)=>closish(b.eave[i]-y,LIMITS.minWallHeightM,LIMITS.maxWallHeightM))||
    Math.abs(b.toe[1]-b.toe[0])>.78||Math.abs(b.eave[1]-b.eave[0])>.36)
   throw new RangeError('unsupported isolated low wall envelope or inboard clearance');
}
export function describeMouths(b:WallEnvelope,loom:Loom):readonly Mouth[]{
 valid(b);const pattern=LOOMS[loom];
 if(!has(LOOMS,loom)||!Array.isArray(pattern))throw new TypeError('unknown cadence');
 const datum=bottom(b,b.width*.5)+(b.claritySillLiftM??0);
 let old=0;
 return Object.freeze(pattern.map(([c,w,s,h,n])=>{
    const left=(c-w/2)*b.width,right=(c+w/2)*b.width,sill=datum+s,head=sill+h;
    if(left<MIN_CORNER || b.width-right<MIN_CORNER || left-old<MIN_SOLID_BETWEEN ||
       sill-Math.max(bottom(b,left),bottom(b,right))<MIN_SILL ||
       Math.min(top(b,left),top(b,right))-head<MIN_HEAD)
       throw new RangeError('cannot place an illustrative mouth clear of original limits');
    old=right;
    return Object.freeze({left,right,sill,head,sashes:n});
 }));
}
const offset=(v:Rect,l:number,b:number,r:number,t:number):Rect=>[v[0]+l,v[1]+b,v[2]-r,v[3]-t];
const rect=([l,b,r,t]:Rect,z:number):Quad=>[[l,b,z],[r,b,z],[r,t,z],[l,t,z]];
const plusZ=(p:Pt,d:number):Pt=>[p[0],p[1],p[2]+d];
const shave=(b:WallEnvelope,p:Pt):readonly number[]=>[p[0]/b.width,p[0],p[1]-bottom(b,p[0]),top(b,p[0])-p[1]];
function cross(a:Pt,b:Pt,c:Pt):Pt{
 const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
 return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
}
export interface DetachedFacade {
 readonly geometry:BufferGeometry;
 readonly mouths:readonly Mouth[];
 readonly meters:Readonly<{width:number;lowest:number;highest:number;opaqueOutboardPlane:0}>;
 readonly counts:Readonly<{skin:number;inboard:number;whole:number;bytes:number;byRole:readonly number[]}>;
}
/**
 * Has no notion of place or scene owner. Its zero-depth skin is a plate for
 * reviewing outer bounds. A future source-owned integration must keep the
 * original opaque triangles and independently prove safe mouths, not use
 * this local skin as authority to replace a real wall.
 */
export function makeDetachedFacade(b:WallEnvelope,loom:Loom,finish:Finish,detail:Detail='flight'):DetachedFacade{
 const colors=MATERIAL_PALETTES[finish];
 if(!has(MATERIAL_PALETTES,finish)||!Array.isArray(colors)||!(detail==='flight'||detail==='inboard-mullion'))throw new TypeError('unknown finish or LOD');
 const mouths=describeMouths(b,loom);
 const p:number[]=[],n:number[]=[],c:number[]=[],role:number[]=[],uv:number[]=[],byRole=LAYERS.map(()=>0);
 const tri=(k:number,a:Pt,d:Pt,e:Pt)=>{
   const raw=cross(a,d,e),l=Math.hypot(...raw);
   if(!Number.isFinite(l)||l<1e-6)throw new RangeError('degenerate local wall triangle');
   for(const f of [a,d,e]){
     p.push(...f.map(F32));n.push(...raw.map(v=>F32(v/l)));c.push(...colors[k]);role.push(k);uv.push(...shave(b,f));
   }
   byRole[k]++;
 };
 const quad=(k:number,[a,d,e,f]:Quad)=>{tri(k,a,d,e);tri(k,a,e,f);};
 const strip=(l:number,r:number,bl:number,br:number,tl:number,tr:number)=>quad(0,[[l,bl,0],[r,br,0],[r,tr,0],[l,tl,0]]);
 const field=(l:number,r:number)=>{if(r>l)strip(l,r,bottom(b,l),bottom(b,r),top(b,l),top(b,r))};
 const ring=(out:Quad,inset:Quad,roles:readonly number[])=>{
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(roles[i],[out[i],out[j],inset[j],inset[i]]);}
 };
 let left=0;
 for(const m of mouths){
   field(left,m.left);
   strip(m.left,m.right,bottom(b,m.left),bottom(b,m.right),m.sill,m.sill);
   strip(m.left,m.right,m.head,m.head,top(b,m.left),top(b,m.right));
   left=m.right;
   const rim:Rect=[m.left,m.sill,m.right,m.head];
   const lip=offset(rim,.097,.119,.097,.086);
   const wing=offset(lip,.110,.120,.110,.110);
   const pane=offset(wing,.033,.035,.033,.025);
   const o=rect(rim,0),a=rect(lip,-.104),w=rect(wing,-.104),z=rect(pane,LIMITS.deepestPlaneZ);
   ring(o,a,[6,1,1,1]); // real shallow sloping weather sill
   ring(a,w,[2,2,2,2]); // wide reveal-facing casing, entire face below z=0
   ring(w,z,[3,3,3,3]);
   const [lx,yb,rx,yt]=pane,width=(rx-lx)/m.sashes,bar=m.sashes>1?.167:0;
   for(let i=0;i<m.sashes;i++){
    const l=lx+i*width+(i>0?bar/2:0),r=lx+(i+1)*width-(i+1<m.sashes?bar/2:0);
    quad(4,rect([l,yb,r,yt],LIMITS.deepestPlaneZ));
    if(i+1===m.sashes)continue;
    const q:Rect=[r,yb,r+bar,yt],base=rect(q,LIMITS.deepestPlaneZ);
    if(detail==='flight')quad(5,base);
    else{
     const lifted=base.map(f=>plusZ(f,.055)) as unknown as Quad;
     quad(5,lifted);
     for(let k=0;k<4;k++){
      const j=(k+1)%4;quad(5,[base[k],base[j],lifted[j],lifted[k]]);
     }
    }
   }
 }
 field(left,b.width);
 const geometry=new BufferGeometry();
 const attributes={
   position:new BufferAttribute(new Float32Array(p),3,false),
   normal:new BufferAttribute(new Float32Array(n),3,false),
   templateColor:new BufferAttribute(new Uint8Array(c),3,true),
   templateRole:new BufferAttribute(new Uint8Array(role),1,false),
   templateCourse:new BufferAttribute(new Float32Array(uv),4,false),
 };
 for(const [k,v] of Object.entries(attributes))geometry.setAttribute(k,v);
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return {geometry,mouths,meters:Object.freeze({width:b.width,lowest:Math.min(...b.toe),highest:Math.max(...b.eave),opaqueOutboardPlane:0}),
   counts:Object.freeze({skin:byRole[0],inboard:byRole.slice(1).reduce((x,y)=>x+y,0),whole:byRole.reduce((x,y)=>x+y,0),
    bytes:Object.values(attributes).reduce((x,v)=>x+v.array.byteLength,0),byRole:Object.freeze(byRole)})};
}
// An optional, purely planar field for a separately supported old vertical
// gable triangle above eaves. Does not model or extend any roof/cap and does
// not assume that a right-angle gable, any attic opening, or end is visible.
export interface GableEnvelope {
 readonly width:number;
 readonly eave:readonly [number,number];
 readonly crest:readonly [u:number,y:number];
}
export function makeDetachedGableField(b:GableEnvelope,finish:Finish):BufferGeometry{
 if(!has(MATERIAL_PALETTES,finish))throw new TypeError('unknown finish');
 if(!closish(b.width,7,19)||!Array.isArray(b.eave)||b.eave.length!==2||!Array.isArray(b.crest)||b.crest.length!==2||
    ![...b.eave,...b.crest].every(Number.isFinite)||
    !closish(Math.abs(b.eave[1]-b.eave[0]),0,.36)||!b.eave.every(x=>closish(x,-2,7))||
    !closish(b.crest[0],b.width*.31,b.width*.69)|| !closish(b.crest[1]-Math.max(...b.eave),1.25,3.1))
   throw new RangeError('unsupported isolated vertical gable polygon');
 const [u,y]=b.crest,[e0,e1]=b.eave;
 const sl=(y-e0)/u,sr=(y-e1)/(u-b.width);
 const G=new BufferGeometry();
 const verts=[[0,e0,0],[b.width,e1,0],[u,y,0]];
 const domain=verts.flatMap(([x,v])=>[
   Math.max(0,(e0+sl*x-v)/Math.hypot(1,sl)),
   Math.max(0,(e1+sr*(x-b.width)-v)/Math.hypot(1,sr)),
   Math.max(0,v-mix(e0,e1,x/b.width)),x,
 ]);
 const tint=MATERIAL_PALETTES[finish][7];
 G.setAttribute('position',new BufferAttribute(new Float32Array(verts.flat()),3,false));
 G.setAttribute('normal',new BufferAttribute(new Float32Array([0,0,1,0,0,1,0,0,1]),3,false));
 G.setAttribute('templateColor',new BufferAttribute(new Uint8Array([...tint,...tint,...tint]),3,true));
 G.setAttribute('templateRole',new BufferAttribute(new Uint8Array([7,7,7]),1,false));
 G.setAttribute('templateCourse',new BufferAttribute(new Float32Array(domain),4,false));
 G.computeBoundingBox();G.computeBoundingSphere();
 return G;
}
// Existing future renderer should qualify/support normal and sun conventions on
// that owner. This detached material allocates no textures or world hooks.
export const TEMPLATE_VERTEX=`
attribute vec3 templateColor;
attribute float templateRole;
attribute vec4 templateCourse;
varying vec3 templateTint;
varying vec3 templateN;
varying float templatePart;
varying vec4 templateUV;
void main(){
  templateTint=templateColor;
  templateN=normalize(normalMatrix*normal);
  templatePart=templateRole;
  templateUV=templateCourse;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const TEMPLATE_FRAGMENT=`
uniform vec3 templateLightView;
varying vec3 templateTint;
varying vec3 templateN;
varying float templatePart;
varying vec4 templateUV;
vec3 tintToLinear(vec3 t){return mix(t/12.92,pow((t+vec3(.055))/1.055,vec3(2.4)),step(vec3(.04045),t));}
void main(){
  // Always evaluate derivative before varying per-triangle roles. Contrast
  // rolls off long before authored joints become a one-pixel repeat.
  float footprintY=fwidth(templateUV.z);
  float footprintU=fwidth(templateUV.y);
  float plankWeight=1.-smoothstep(.065,.155,max(footprintY,footprintU*.68));
  vec3 rgb=tintToLinear(templateTint);
  vec3 n=normalize(templateN);
  float sky=.82+.20*max(0.,dot(n,normalize(templateLightView)));
  float fields=.61*sin(.63*templateUV.y+.31*templateUV.z)+.39*sin(1.11*templateUV.y-.54*templateUV.z+.9);
  if(templatePart<.5){
    float brow=1.-smoothstep(.10,.71,templateUV.w);
    float low=1.-smoothstep(.25,.98,templateUV.z+.115*fields);
    float pl=1.-smoothstep(.045,.18,abs(fract(templateUV.z/.197)-.89));
    rgb*=1.+.043*fields-.235*brow-.24*low-.035*plankWeight*pl;
    rgb*=vec3(1.-.065*low,1.-.035*low,1.-.013*low);
  }else if(templatePart>6.5){
    float capShade=1.-smoothstep(.105,.64,min(templateUV.x,templateUV.y));
    float lowerJoin=1.-smoothstep(.03,.46,templateUV.z);
    float finishDrift=sin(.55*templateUV.w+.41*templateUV.z);
    rgb*=1.+.047*finishDrift-.22*capShade-.10*lowerJoin;
  }else if(templatePart>3.5&&templatePart<4.5){
    float reflectSky=smoothstep(1.12,2.72,templateUV.z+.24*fields);
    rgb=rgb*(.91+.27*reflectSky)+vec3(.007,.012,.016)*reflectSky;
  }
  gl_FragColor=vec4(rgb*sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function makeDetachedMaterial(lightView:Pt=[-.55,.72,.49]):ShaderMaterial{
 if(!lightView.every(Number.isFinite)||!(Math.hypot(...lightView)>.01))throw new TypeError('finite local view light required');
 return new ShaderMaterial({
   vertexShader:TEMPLATE_VERTEX,fragmentShader:TEMPLATE_FRAGMENT,
   uniforms:{templateLightView:{value:new Vector3(...lightView).normalize()}},
   side:FrontSide,transparent:false,depthTest:true,depthWrite:true,vertexColors:false,
 });
}

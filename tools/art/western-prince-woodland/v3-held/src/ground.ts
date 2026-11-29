import * as T from 'three';
import { type Pt,ease,sat,gamma,SUN,type CrownLayer } from './crowns.ts';

export type SourceGrid={x:number;z:number;w:number;h:number;dx:number;dz:number;rg:number[]};
export type GroundSource={grid:SourceGrid;focus:number[];context:number[];origin:Pt;terrain:{position:number[];triangleOrdinals:number[]};source:{roadBoxes:number[][];buildBoxes:number[][]}};
const round=(v:number)=>Math.round(255*sat(gamma(v)));
const dot=(a:Pt,b:T.Vector3)=>a[0]*b.x+a[1]*b.y+a[2]*b.z;
function distanceRect(x:number,z:number,r:readonly number[]){return Math.hypot(Math.max(r[0]-x,x-r[2],0),Math.max(r[1]-z,z-r[3],0));}
/** Closed signed class / dry safety, excluding the original protected source
 * geometry. No invented boundaries. This only licenses detached paint. */
export function interiorRange(source:GroundSource,x:number,z:number){
 const {grid:{x:gx,z:gz,w,h,dx,dz,rg},source:{roadBoxes,buildBoxes}}=source;
 const i=Math.floor((x-gx)/dx),j=Math.floor((z-gz)/dz);
 const a=(m:number,n:number)=>rg[2*(n*w+m)+1]??0;
 const good=(m:number,n:number)=>{
  if(m<1||n<1||m>=w-1||n>=h-1||rg[2*(n*w+m)]!==10)return false;
  for(let a0=-1;a0<=1;a0++)for(let b0=-1;b0<=1;b0++)if(a(m+a0,n+b0)<232)return false;
  return true;
 };
 if(!good(i,j))return 0;
 let range=18;
 for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++){
  const m=i+p,n=j+q;if(good(m,n))continue;
  const X=gx+m*dx,Z=gz+n*dz;
  range=Math.min(range,distanceRect(x,z,[X,Z,X+dx,Z+dz]));
 }
 for(const r of roadBoxes)range=Math.min(range,distanceRect(x,z,r));
 for(const r of buildBoxes)range=Math.min(range,distanceRect(x,z,r));
 return range;
}
type Tri={x:number;z:number;y:number;nx:number;ny:number;nz:number;ax:number;az:number;bx:number;bz:number;cx:number;cz:number;inv:number;x0:number;x1:number;z0:number;z1:number};
export function oldSurface(source:GroundSource){
 const p=source.terrain.position,ts:Tri[]=[];
 for(let i=0;i<p.length;i+=9){
  const [a,b,c,d,e,f,g,h,j]=p.slice(i,i+9);
  const N=new T.Vector3(d-a,e-b,f-c).cross(new T.Vector3(g-a,h-b,j-c)).normalize();
  if(N.y<0)N.negate();
  if(!(N.y>0))throw Error('Not the original upward receiver');
  ts.push({x:a,z:c,y:b,nx:N.x,ny:N.y,nz:N.z,ax:a,az:c,bx:d,bz:f,cx:g,cz:j,inv:1/((f-j)*(a-g)+(g-d)*(c-j)),x0:Math.min(a,d,g),x1:Math.max(a,d,g),z0:Math.min(c,f,j),z1:Math.max(c,f,j)});
 }
 const bb=[Math.min(...ts.map(t=>t.x0)),Math.min(...ts.map(t=>t.z0)),Math.max(...ts.map(t=>t.x1)),Math.max(...ts.map(t=>t.z1))];
 const box=new Map<string,Tri[]>(),s=24;
 for(const t of ts)for(let j=Math.floor(t.z0/s);j<=Math.floor(t.z1/s);j++)for(let i=Math.floor(t.x0/s);i<=Math.floor(t.x1/s);i++){
  const k=i+':'+j,a=box.get(k);if(a)a.push(t);else box.set(k,[t]);
 }
 return {bb,at(x:number,z:number){for(const t of box.get(Math.floor(x/s)+':'+Math.floor(z/s))??[]){
  if(x<t.x0||x>t.x1||z<t.z0||z>t.z1)continue;
  const a=((t.bz-t.cz)*(x-t.cx)+(t.cx-t.bx)*(z-t.cz))*t.inv;
  const b=((t.cz-t.az)*(x-t.cx)+(t.ax-t.cx)*(z-t.cz))*t.inv;
  if(a>=-1e-9&&b>=-1e-9&&a+b<=1+1e-9)return {y:t.y-(t.nx*(x-t.x)+t.nz*(z-t.z))/t.ny,nx:t.nx,ny:t.ny,nz:t.nz};
 }return undefined}};
}
const U=SUN.clone().cross(new T.Vector3(0,1,0)).normalize(),V=SUN.clone().cross(U).normalize();
const shadowPitch=.64;
/** The opaque authored lobes really cast these shadows. A fixed 9-centre
 * visibility average models small aggregate foliage apertures at this scale;
 * it is not a claim that the physical solar disk is that wide. */
function solarGrid(crowns:readonly CrownLayer[]){
 let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
 for(const layer of crowns){
  const p=layer.geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){
   const q:Pt=[p.getX(i),p.getY(i),p.getZ(i)],x=dot(q,U),y=dot(q,V);
   a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y);
  }
 }
 const ix=Math.floor((a-3)/shadowPitch),iy=Math.floor((b-3)/shadowPitch);
 return {minX:ix*shadowPitch,minY:iy*shadowPitch,W:Math.ceil((c+3)/shadowPitch)-ix,H:Math.ceil((d+3)/shadowPitch)-iy};
}
function shadowField(crowns:CrownLayer,{minX,minY,W,H}:ReturnType<typeof solarGrid>){
 const a=crowns.geometry.getAttribute('position'),e=crowns.geometry.getIndex();
 if(!e)throw Error('Missing exact crown indices');
 const uu=new Float64Array(a.count),vv=new Float64Array(a.count),dd=new Float64Array(a.count);
 for(let i=0;i<a.count;i++){
  const p:Pt=[a.getX(i),a.getY(i),a.getZ(i)];
  uu[i]=dot(p,U);vv[i]=dot(p,V);dd[i]=dot(p,SUN);
 }
 if(W*H>2_000_000)throw Error('Detached shadow chart exceeded cap');
 const d=new Float32Array(W*H).fill(-Infinity);
 for(let j=0;j<e.count;j+=3){
  const a0=e.getX(j),b=e.getX(j+1),c=e.getX(j+2);
  const ax=uu[a0],ay=vv[a0],az=dd[a0],bx=uu[b],by=vv[b],bz=dd[b],cx=uu[c],cy=vv[c],cz=dd[c];
  const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-11)continue;
  const x0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-minX)/shadowPitch-.5)),
    x1=Math.min(W-1,Math.floor((Math.max(ax,bx,cx)-minX)/shadowPitch-.5));
  const y0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-minY)/shadowPitch-.5)),
    y1=Math.min(H-1,Math.floor((Math.max(ay,by,cy)-minY)/shadowPitch-.5));
  for(let y=y0;y<=y1;y++){
   const py=minY+(y+.5)*shadowPitch;
   for(let x=x0;x<=x1;x++){
    const px=minX+(x+.5)*shadowPitch;
    const u=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/det,v=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/det;
    if(u<0||v<0||u+v>1)continue;
    const i=y*W+x,z=u*az+v*bz+(1-u-v)*cz;if(z>d[i])d[i]=z;
   }
  }
 }
 function hits(x:number,y:number,z:number,bias=.09){
  const p:Pt=[x,y,z],u=Math.floor((dot(p,U)-minX)/shadowPitch),v=Math.floor((dot(p,V)-minY)/shadowPitch),q=dot(p,SUN)+bias;
  let n=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(u+i>=0&&u+i<W&&v+j>=0&&v+j<H&&d[(v+j)*W+u+i]>q)n++;
  return n/9;
 }
 return {width:W,height:H,hits};
}
function noise(x:number,z:number){
 const i=Math.floor(x),j=Math.floor(z),a=ease(0,1,x-i),b=ease(0,1,z-j);
 const h=(a0:number,b0:number)=>{let k=Math.imul(a0,374761393)+Math.imul(b0,668265263)+0x6bca3ee3;k=Math.imul(k^(k>>>13),1274126177);return((k^(k>>>16))>>>0)/4294967296};
 return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b;
}
export type GroundMap={rgba:Uint8Array;width:number;height:number;box:readonly number[];texture:T.DataTexture};
/** The issued soil chart is original studio art. It has no imported photo
 * bytes. Artwork modifies colour/direct-light, never geometry or depth. */
export type PreviousGround={solar:ReturnType<typeof solarGrid>;shadowBaseline:Float64Array};
export function makeGround(source:GroundSource,reference:CrownLayer,crown:CrownLayer,previous?:PreviousGround){
 const surf=oldSurface(source),solar=previous?.solar??solarGrid([reference,crown]),a=shadowField(reference,solar),b=shadowField(crown,solar);
 // The same exact light chart tests direct blockers on the actual float
 // crown surfaces. An explicit 0.61m sunward clearance plus a normal
 // offset is a conservative same-bough bias for the .64m chart, not a
 // claim of measured or every-lamina shadow.
 const pC=crown.geometry.getAttribute('position'),nC=crown.geometry.getAttribute('normal');
 const material=crown.geometry.getAttribute('lightOcclusion');let shadedCanopyVertices=0,weightedCanopyAttenuation=0;
 for(const k of crown.spans){if(!k.root.eligible)continue;
  for(let i=k.from;i<k.to;i++){
   const x=pC.getX(i)+.12*nC.getX(i),y=pC.getY(i)+.12*nC.getY(i),z=pC.getZ(i)+.12*nC.getZ(i);
   const shade=b.hits(x,y,z,.61);material.setX(i,shade);
   if(shade!==0)shadedCanopyVertices++;
   weightedCanopyAttenuation+=shade;
  }
 }
 // Original stems only. A bounded local kernel makes the ground material
 // foreground read as rooted understorey, not arbitrarily uniform noise.
 const seats=new Map<string,ReadonlyArray<readonly [number,number,number]>>();
 for(const k of crown.spans){
  const [x,,z,,w]=k.root.row,px=x-source.origin[0],pz=z-source.origin[2],K=(q:number)=>Math.floor(q/20);
  const a=[px,pz,w] as const;
  for(let j=K(pz-1.2*w);j<=K(pz+1.2*w);j++)for(let i=K(px-1.2*w);i<=K(px+1.2*w);i++){
   const id=i+':'+j;const before=seats.get(id);seats.set(id,before?[...before,a]:[a]);
  }
 }
 const [x0,z0,x1,z1]=surf.bb.map((v,i)=>i<2?Math.floor(v):Math.ceil(v));
 const pitch=1.0,W=Math.ceil((x1-x0)/pitch),H=Math.ceil((z1-z0)/pitch);
 if(W*H>440_000)throw Error('Detached terrain texture exceeded cap');
 const old=new Uint8Array(W*H*4),out=new Uint8Array(W*H*4);let changed=0,supported=0,shadowDelta=0,noValue=0,margin=Infinity;
 const shadowBaseline=new Float64Array(W*H);
 if(previous && previous.shadowBaseline.length!==W*H)throw Error('Wrong exact V2 substrate chart');
 const s=source.focus,O=source.origin;
 for(let i=0;i<W*H;i++){
  const x=x0+(i%W+.5)*pitch,z=z0+(Math.floor(i/W)+.5)*pitch,X=x+O[0],Z=z+O[2],v=surf.at(x,z),p=i*4;
  if(!v){old[p+3]=out[p+3]=255;noValue++;continue;}
  // Context attains modest brightness but leaves poster focus in naturally shadowed understory.
  const safe=interiorRange(source,X,Z),wood=ease(0,16,safe);
  const field=noise(x*.016+7.3,z*.015-13.4),blend=.63+.25*field;
  const basal:Pt=[(.148*(1-wood)+.071*wood)*blend,(.131*(1-wood)+.089*wood)*blend,(.092*(1-wood)+.047*wood)*blend];
  const normal=Math.max(0,v.nx*SUN.x+v.ny*SUN.y+v.nz*SUN.z),light0=a.hits(x,v.y,z);
  const d=Math.min(X-s[0]+2,s[2]+2-X,Z-s[1]+2,s[3]+2-Z);
  // Reserve contains every bilinear contribution of an authored positive
  // 1 m texel, even diagonal; this is categorical guard, not ground detail precision.
  const qual=ease(2,11,Math.min(safe,d));const light1=qual>0?b.hits(x,v.y,z):light0;
  const block=light0+(light1-light0)*qual;
  const pigmentShadow=previous?previous.shadowBaseline[i]:block;
  shadowBaseline[i]=block;
  if(qual>0){supported++;margin=Math.min(margin,safe);}
  if(block!==light0)shadowDelta++;
  if(qual===0){for(let j=0;j<3;j++)old[p+j]=out[p+j]=round(basal[j]*(.62+normal*.55*(1-.63*light0)));old[p+3]=out[p+3]=255;continue;}
  const warp=(noise(x*.103+43.72,z*.101-6.34)-.5)*5.7,grain=(noise(x*.29-3.8,z*.24-15.1)-.5);
  const shift=(noise(x*.078-2.91,z*.076+31.2)-.5)*6.1;
  const fine=noise((x+warp)*.164+1.8,(z+shift)*.153-22.1);
  const patch=noise((x+warp)*.066+13,(z+shift)*.064-8);
  let near=0;
  for(const q of seats.get(Math.floor(x/20)+':'+Math.floor(z/20))??[]){
   near+=(1-ease(.30,1.2,Math.hypot(x-q[0],z-q[1])/q[2]))*.72;
  }
  const openness=1-ease(.2,2.9,near),damp=ease(.26,.76,.64*patch+.21*fine+.15*(.5+.5*pigmentShadow));
  const wet=ease(.34,.88,.59*damp+.23*pigmentShadow+.18*(1-openness)),clump=ease(.27,.68,.64*patch+.23*fine+.13*openness);
  // Litter and matte grass/moss share the same old source owner. Relief is
  // encoded as shared slow radiance variation only, never false ground grade.
  const mineral:Pt=[.131,.092,.046],moss:Pt=[.064,.108,.036];
  const thickness=.85+.22*clump+.12*(fine-.5)+.075*grain;
  const soil:Pt=[
   (mineral[0]*(1-wet)+moss[0]*wet)*thickness,
   (mineral[1]*(1-wet)+moss[1]*wet)*thickness,
   (mineral[2]*(1-wet)+moss[2]*wet)*thickness];
  const groundShade=.51+normal*.80*(1-.69*block);
  const oldLight=.62+normal*.55*(1-.63*light0);
  const active=qual*(.49+.25*openness);  // smoother edge, unchanged outside this role
  for(let j=0;j<3;j++){
   old[p+j]=round(basal[j]*oldLight);
   out[p+j]=round((1-active)*basal[j]*oldLight+active*soil[j]*groundShade);
   if(qual===0&&old[p+j]!==out[p+j])throw Error('Studio receiver escaped exact signed role');
  }
  old[p+3]=out[p+3]=255;
  if(old[p]!==out[p]||old[p+1]!==out[p+1]||old[p+2]!==out[p+2])changed++;
 }
 const make=(rgba:Uint8Array):GroundMap=>{
  const texture=new T.DataTexture(rgba,W,H,T.RGBAFormat,T.UnsignedByteType);
  texture.name='Original in-memory forest study colour';texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
  texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.generateMipmaps=false;texture.needsUpdate=true;
  return {rgba,width:W,height:H,box:[x0,z0,x1,z1],texture};
 };
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(source.terrain.position,3));
 const uv=[];for(let i=0;i<source.terrain.position.length;i+=3)uv.push((source.terrain.position[i]-x0)/(x1-x0),(source.terrain.position[i+2]-z0)/(z1-z0));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 return {geometry:geo,old:make(old),finish:make(out),shadowBaseline,stats:{sourceFaces:source.terrain.triangleOrdinals.length,changed,supported,shadowDelta,noValue,chart:[W,H],shadowSize:[[a.width,a.height],[b.width,b.height]],shadowSharedSolarGrid:{...solar,pitch:shadowPitch},shadedCanopyVertices,weightedCanopyAttenuation,smallestPositiveClassGapM:margin}};
}
export function groundMaterial(map:T.DataTexture){
 return new T.ShaderMaterial({side:T.DoubleSide,depthTest:true,depthWrite:true,transparent:false,uniforms:{forestInk:{value:map}},
 vertexShader:`varying vec2 vTex;void main(){vTex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D forestInk;varying vec2 vTex;void main(){gl_FragColor=vec4(texture2D(forestInk,vTex).rgb,1.);
 #include <colorspace_fragment>
}`});
}

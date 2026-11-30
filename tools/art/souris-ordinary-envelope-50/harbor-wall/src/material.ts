/** Original panel-and-stone contrast and weathered old flat cap, in local metres. */
import {DataTexture,RGBAFormat,UnsignedByteType,SRGBColorSpace,NoColorSpace,LinearFilter,LinearMipmapLinearFilter,type Texture} from 'three';
import {EDGES,TOP,type Edge} from './shell.ts';
import {SHELL as S} from './exact-shell.generated.ts';
import type {V2} from './mesh-kernel.ts';
type Fields=readonly[r:number,g:number,b:number,reliefM:number,roughness:number,ao:number];
export type TextureBytes=Readonly<{data:Uint8Array;width:number;height:number}>;
export type Bank=Map<Texture,TextureBytes>;
export const PLINTH=1.58;
const edgeStation=EDGES.map((_,i)=>EDGES.slice(0,i).reduce((x,e)=>x+e.length,0));
const pts=S.corners.map(q=>q.xz),X0=Math.min(...pts.map(p=>p[0])),X1=Math.max(...pts.map(p=>p[0])),
 Z0=Math.min(...pts.map(p=>p[1])),Z1=Math.max(...pts.map(p=>p[1]));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t,clamp=(x:number)=>Math.max(0,Math.min(1,x));
const s=(a:number,b:number,x:number)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v);};
const u8=(x:number)=>Math.round(Math.max(0,Math.min(255,x)));
function h(x:number,y:number,t:number){
 let v=(Math.imul(x|0,0x9e3779b1)^Math.imul(y|0,0x85ebca6b)^t)>>>0;
 v=Math.imul(v^(v>>>16),0x7feb352d)>>>0;v=Math.imul(v^(v>>>15),0x846ca68b)>>>0;
 return ((v^(v>>>16))>>>0)/4294967296;
}
function n(x:number,y:number,k:number){
 const i=Math.floor(x),j=Math.floor(y),a=s(0,1,x-i),b=s(0,1,y-j);
 return mix(mix(h(i,j,k),h(i+1,j,k),a),mix(h(i,j+1,k),h(i+1,j+1,k),a),b);
}
const frac=(x:number)=>x-Math.floor(x);
export function mineralWall(e:Edge,x:number,y:number):Fields{
 const [wx,,wz]=e.point(x,y),k=edgeStation[e.i]+e.length-x,floor=y-e.toe(x),p=n(wx*.40+wz*.17,y*.45,316181);
 const varied=n(k*.51,y*.87,31997),micro=n(k*38,y*54,41957)-.5,damp=(1-s(.25,2.3,floor))*(.49+.51*p);
 if(y<PLINTH){
  // Muted porous old virtual base, not a surveyed masonry bond or platform.
  const v=n(k*.73,y*1.66,98171)-.5,tone=(p-.5)*21+10*v+micro*7;
  const r=(1-.136*damp)*(.93+.07*varied),grain=v*.12;
  return [(119+tone)*r,(111+tone*.92+grain)*r,(95+tone*.84+grain)*r,
   .0018*(.35+varied)+micro*.00050,.919+.06*p,.918+.064*varied];
 }
 // Flat original surface, modeled relief in metres in the normal map only.
 const step=.617,strip=k/step,i=Math.floor(strip),u=frac(strip);
 const score=1-s(.002,.021,Math.min(u,1-u)),bent=s(.030,.093,u)*(1-s(.77,.999,u));
 const m=1-.071*score-.040*damp,variation=(h(i,7,149913)-.5)*9.8+(p-.5)*22+(varied-.5)*12+micro*7.3;
 const aged=s(.64,.93,n(wx*.61-wz*.15,y*.61,89404))*3.4,marine=e.i===2?2.6:e.i===5?1.55:0;
 return [(154+variation+aged-marine)*m,(159+variation*.95+aged*.88)*m,(145+variation*.89+aged*.65+marine)*m,
  bent*.0022-score*.0010+micro*.00037,.829+.112*varied+.034*damp,.958-.025*score+.018*p];
}
export function mineralCap(x:number,z:number):Fields{
 // Rain-worn membrane on the exact old flat cap. Joints/color only, no added geometry.
 const row=z/1.48,i=Math.floor(row),v=frac(row),x0=(x+h(i,13,81712)*7.1)/7.9,j=Math.floor(x0),u=frac(x0);
 const s0=(1-s(.007,.030,Math.min(v,1-v)))*.66+(1-s(.002,.009,Math.min(u,1-u)))*.25;
 const grain=(n(x*43,z*48,789232)-.5)*9,n0=(n(x*.27,z*.39,885112)-.5)*18+(n(x*.46,z*.55,29338)-.5)*11;
 const color=n0+(h(j,i,86771)-.5)*8+grain+s0*5,layer=s(.69,.84,n(x*.61,z*.58,725729))*4.1;
 return [74+color*.89-layer*.54,86+color*.96+layer*.70,75+color*.86+layer*.17,
  s0*.0019+grain*.000045,.86+.081*n(x*3.1,z*3.72,29571)+.027*s0,.973-.020*s0];
}
function data(bank:Bank,p:Uint8Array,w:number,h:number,color:boolean,name:string){
 const out=new Uint8Array(w*h*4);
 for(let i=0,j=0;i<p.length;i+=3,j+=4){out[j]=p[i];out[j+1]=p[i+1];out[j+2]=p[i+2];out[j+3]=255;}
 const t=new DataTexture(out,w,h,RGBAFormat,UnsignedByteType);
 t.name=name;t.colorSpace=color?SRGBColorSpace:NoColorSpace;t.flipY=false;t.needsUpdate=true;t.generateMipmaps=true;
 t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;
 bank.set(t,{data:p,width:w,height:h});return t;
}
type Face=Readonly<{i:number;u:number;v:number;w:number;h:number;width:number;height:number;sample:(x:number,y:number)=>Fields}>;
const G=12;
function bake(bank:Bank,tag:string,W:number,H:number,faces:readonly Face[]){
 const rgb=new Uint8Array(W*H*3),nor=new Uint8Array(W*H*3),mra=new Uint8Array(W*H*3);
 for(const f of faces){
  const {w,h}=f,dx=f.width/w,dy=f.height/h,z=new Float32Array(w*h),b0=new Uint8Array(w*h*3),b1=new Uint8Array(w*h*3);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=(x+.5)*dx,b=f.height-(y+.5)*dy,i=y*w+x,j=i*3;
   const A=f.sample(a-.25*dx,b-.25*dy),B=f.sample(a-.25*dx,b+.25*dy),C=f.sample(a+.25*dx,b-.25*dy),D=f.sample(a+.25*dx,b+.25*dy);
   for(let c=0;c<3;c++)b0[j+c]=u8((A[c]+B[c]+C[c]+D[c])*.25);
   z[i]=(A[3]+B[3]+C[3]+D[3])*.25;
   b1[j]=u8(63.75*(A[5]+B[5]+C[5]+D[5]));b1[j+1]=u8(63.75*(A[4]+B[4]+C[4]+D[4]));
  }
  for(let y=-G;y<h+G;y++)for(let x=-G;x<w+G;x++){
   const a=Math.max(0,Math.min(w-1,x)),b=Math.max(0,Math.min(h-1,y)),l=Math.max(0,a-1),r=Math.min(w-1,a+1),t=Math.max(0,b-1),d=Math.min(h-1,b+1);
   const xSlope=-(z[b*w+r]-z[b*w+l])/((r-l)*dx),ySlope=-(z[d*w+a]-z[t*w+a])/((d-t)*dy),len=Math.hypot(1,xSlope,ySlope);
   const i=3*(b*w+a),j=3*((f.v+y)*W+f.u+x);
   for(let k=0;k<3;k++){rgb[j+k]=b0[i+k];mra[j+k]=b1[i+k];}
   nor[j]=u8((1+xSlope/len)*127.5);nor[j+1]=u8((1+ySlope/len)*127.5);nor[j+2]=u8((1+1/len)*127.5);
  }
 }
 return [data(bank,rgb,W,H,true,tag+' · pigment'),data(bank,nor,W,H,false,tag+' · true-scale tangent topography'),
  data(bank,mra,W,H,false,tag+' · occlusion and roughness')] as const;
}
export function surfaces(enabled:boolean,bank:Bank){
 const w=1536,height=TOP,h=Math.ceil(height*34),tiles:Face[]=[];
 let u=G,v=G;
 for(const e of [...EDGES].sort((a,b)=>b.length-a.length)){
  const l=Math.ceil(e.length*34);
  if(u+l+G>w){u=G;v+=h+G*2;}
  tiles.push({i:e.i,u,v,w:l,h,width:e.length,height,sample:(x,y)=>mineralWall(e,x,y)});u+=l+G*2;
 }
 const H=v+h+G,W=X1-X0,D=Z1-Z0,X=Math.ceil(W*28),Z=Math.ceil(D*28),rw=X+2*G,rh=Z+2*G;
 const roof:Face={i:-1,u:G,v:G,w:X,h:Z,width:W,height:D,sample:(x,z)=>mineralCap(X0+x,Z1-z)};
 const wallUV=(e:Edge,x:number,y:number):V2=>{
   const F=tiles.find(t=>t.i===e.i);if(!F)throw Error('unassigned authored wall');
   return [(F.u+x*F.w/F.width)/w,(F.v+(1-y/height)*F.h)/H];
 };
 return {wallUV,roofUV:(x:number,z:number):V2=>[(G+(x-X0)*X/W)/rw,(G+(z-Z0)*Z/D)/rh],
  wall:enabled?bake(bank,'Painted sage-gray cladding and a muted weathered base',w,H,tiles):undefined,
  roof:enabled?bake(bank,'Original weathered rain-dark flat cap',rw,rh,[roof]):undefined,
  layout:{wall:[w,H],roof:[rw,rh],guard:G}};
}

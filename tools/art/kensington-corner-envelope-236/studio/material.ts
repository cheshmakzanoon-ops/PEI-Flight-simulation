/** Original weathered mineral render, dark timber and matte cap, in local metres. */
import {DataTexture,RGBAFormat,UnsignedByteType,SRGBColorSpace,NoColorSpace,LinearFilter,LinearMipmapLinearFilter,type Texture} from 'three';
import {EDGES,TOP,type Edge} from './shell.ts';
import {SHELL as S} from './exact-shell.generated.ts';
import type {V2} from './mesh-kernel.ts';
type Fields=readonly[r:number,g:number,b:number,reliefM:number,roughness:number,ao:number];
export type TextureBytes=Readonly<{data:Uint8Array;width:number;height:number}>;
export type Bank=Map<Texture,TextureBytes>;
export const PLINTH=1.46;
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
 const [px,,pz]=e.point(x,y),station=edgeStation[e.i]+e.length-x,co=e.i===3||e.i===4?.12:e.i===1||e.i===2?.34:e.i===0||e.i===9?.24:0;
 const brew=n(px*.312+pz*.192,y*.291,22013),miner=n(station*.56,y*.81,75622),pores=n(station*32.3,y*41.6,87834)-.5;
 const damp=(1-s(.24,2.85,y-e.toe(x)))*(.63+.37*n(px*.49+pz*.61,y*.67,23301));
 if(y<PLINTH){
  // Dark rubbed sandstone at contact. A couple of broad physical courses, no fake sidewalk.
  const by=(y+.055)/.211,bj=Math.floor(by),v=frac(by);
  const u0=(station+.278*(bj&1)+h(bj,11,2172)*.153)/.58,bi=Math.floor(u0),u=frac(u0);
  const fit=s(.006,.037,Math.min(u,1-u))*s(.022,.080,Math.min(v,1-v));
  const stone=(h(bi,bj,43781)-.5)*26 + 9*(brew-.5) + pores*5.2,dark=1-damp*.143;
  return [mix(91,122+stone,fit)*dark,mix(83,110+stone*.89,fit)*dark,mix(69,92+stone*.77,fit)*dark,
   fit*(.0022+.0018*miner),.893+.092*miner,.924+.063*fit];
 }
 const chip=(n(px*.94+pz*.41,y*.73,31204)-.5)*11,old=(brew-.5)*19+(miner-.5)*11,
  paint=(old+chip+pores*9.5)*(1-.15*co),ySat=2.9*s(4.4,10.95,y);
 const film=1-.096*damp-.029*(1-s(1.75,3.88,y));
 const hue=[168-7*co,153+6*co,126+4*co];
 const fade=s(.65,.93,miner)*s(1.9,3.4,y)*(1-.32*damp);
 return [(hue[0]+paint+ySat+fade*5)*film,(hue[1]+paint*.93+ySat+fade*4)*film,
  (hue[2]+paint*.85+ySat*.92+fade*4)*film,pores*.0012+(miner-.5)*.0014,(.839+.099*miner+.06*damp),.957-.038*damp+.024*brew];
}
export function mineralCap(x:number,z:number):Fields{
 // Flat existing cap, no equipment, parapets, drainage claim or invented shape.
 const k=z/1.36,i=Math.floor(k),v=frac(k);
 const a=(x+5*h(i,9,43981))/5.51,j=Math.floor(a),u=frac(a);
 const lap=(1-s(.006,.034,Math.min(v,1-v)))*.58+(1-s(.003,.011,Math.min(u,1-u)))*.27;
 const fine=(n(x*48,z*64,7768)-.5)*12,cloud=(n(x*.263,z*.34,2732)-.5)*18+(n(x*.72,z*.51,67181)-.5)*11;
 const worn=(h(j,i,9827)-.5)*6.5+fine+cloud+3.1*lap;
 const organic=s(.68,.86,n(x*.68,z*.73,6571))*5.1;
 return [72+worn*.87-organic*.57,78+worn*.921+organic*.54,69+worn*.87+.17*organic,
   fine*.000058+lap*.0022,.88+.052*n(x*3,z*5,774)+.028*lap,.969-.021*lap];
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
  wall:enabled?bake(bank,'Original aged oatmeal mineral render and contact sandstone',w,H,tiles):undefined,
  roof:enabled?bake(bank,'Original graphite cap weathering without roof modeling',rw,rh,[roof]):undefined,
  layout:{wall:[w,H],roof:[rw,rh],guard:G}};
}

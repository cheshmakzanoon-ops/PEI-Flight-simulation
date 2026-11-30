/** Meter-scale original shingle, rubble and roof pigment. No imagery or source material assertions. */
import {DataTexture,RGBAFormat,UnsignedByteType,SRGBColorSpace,NoColorSpace,LinearFilter,LinearMipmapLinearFilter,type Texture} from 'three';
import {STYLES,SURFACE_CONSTANTS} from './materials.ts';
import {EDGES,FRONT,EAVE,RIDGE,gableSide,type Edge} from './envelope-core.ts';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import type {V2} from './mesh-kernel.ts';
type Fields=readonly[r:number,g:number,b:number,reliefM:number,roughness:number,ao:number];
export type TextureBytes=Readonly<{data:Uint8Array;width:number;height:number}>;
export type Bank=Map<Texture,TextureBytes>;
const {body,foot,seed:seed0}=STYLES[177];
const lerp=(a:number,b:number,v:number)=>a+(b-a)*v;
const c=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(a:number,b:number,x:number)=>{const z=c((x-a)/(b-a));return z*z*(3-2*z);};
const u8=(x:number)=>Math.round(Math.max(0,Math.min(255,x)));
const hash=(x:number,y:number,s:number)=>{
 let a=(Math.imul(x|0,0x9e3779b1)^Math.imul(y|0,0x65af4795)^s)>>>0;
 a=Math.imul(a^(a>>>16),0x7feb352d)>>>0;a=Math.imul(a^(a>>>15),0x846ca68b)>>>0;
 return ((a^(a>>>16))>>>0)/4294967296;
};
const field=(x:number,y:number,s:number)=>{
 const i=Math.floor(x),j=Math.floor(y),a=ease(0,1,x-i),b=ease(0,1,y-j);
 return lerp(lerp(hash(i,j,s),hash(i+1,j,s),a),lerp(hash(i,j+1,s),hash(i+1,j+1,s),a),b);
};
const frac=(x:number)=>x-Math.floor(x);
const corners=S.corners.map(q=>q.xz);
const X0=Math.min(...corners.map(p=>p[0])),X1=Math.max(...corners.map(p=>p[0]));
const Z0=Math.min(...corners.map(p=>p[1])),Z1=Math.max(...corners.map(p=>p[1]));
const Y0=Math.min(...S.corners.map(p=>p.toe));
const starts=EDGES.map((_,i)=>EDGES.slice(0,i).reduce((v,x)=>v+x.length,0));
export const BASE_CAP=.52+Math.max(EDGES[FRONT].toeA,EDGES[FRONT].toeB);
export const CEDAR_COURSE=SURFACE_CONSTANTS.shingle[0],SPLIT_PAIR=.422;
export const ROOF_TAB=[.312,.163] as const;
export function authoredReturn(e:Edge,x:number,y:number):Fields{
 // Original continuous local perimeter provides shingle adjacency. The
 // pre-existing front uses its own unchanged atlas, and is not regenerated here.
 const station=starts[e.index]+e.length-x;
 const [wx,,wz]=e.to3(x,y);
 const moisture=field(wx*.91+wz*.37,y*.68,seed0+17);
 const rain=(1-ease(.11,1.83,y-e.toe(x)))*(.54+.46*moisture);
 const long=(field(wx*.45+wz*.33,y*.53,seed0+80)-.5);
 const grain=field(station*42,y*4.5,seed0+31)-.5;
 if(y<BASE_CAP){
  const q=(y+.031)/.216,j=Math.floor(q),v=frac(q);
  const tx=(station+(j&1)*.282+hash(j,4,seed0+51)*.17)/.602,k=Math.floor(tx),u=frac(tx);
  const gap=ease(.014,.054,Math.min(u,1-u))*ease(.019,.084,Math.min(v,1-v));
  const rubble=(hash(k,j,seed0+336)-.5)*26+9*long+grain*6;
  const wet=1-.155*rain;
  return [lerp(foot[0]*.79,foot[0]+rubble,gap)*wet,lerp(foot[1]*.80,foot[1]+rubble*.93,gap)*wet,
   lerp(foot[2]*.79,foot[2]+rubble*.87,gap)*wet,.0021*gap*(.84+moisture),.899+moisture*.076,.92+.059*gap];
 }
 const q=(y+.009)/CEDAR_COURSE,j=Math.floor(q),v=frac(q);
 const shift=SPLIT_PAIR*(.20+.61*hash(j,85,seed0));
 const dt=(station+shift)/SPLIT_PAIR,pair=Math.floor(dt),u=frac(dt)*SPLIT_PAIR;
 const split=SPLIT_PAIR*(.35+.25*hash(pair,j,seed0+11));
 const id=pair*2+ +(u>=split),loc=u<split?u:u-split,width=u<split?split:SPLIT_PAIR-split;
 const seam=1-ease(.0015,.010,Math.min(loc,width-loc));
 const lip=ease(.019,.141,v);
 const little=hash(id,j,seed0+443)-.5,paint=(hash(id,j,seed0)-.5)*19;
 const course=(hash(j,18,seed0)-.5)*4.2;
 // Several quiet, much wider matte-modulation fields survive mipmapped distance.
 const mellow=long*15.4+.65*(field(wx*.23+wz*.35,y*.35,seed0+91)-.5)*15;
 const sunBleach=ease(3.6,6.7,y)*3.7, baseStain=1-ease(.09,.56,y-BASE_CAP);
 const edge=1-.071*seam-.067*(1-lip)-.072*rain-.031*baseStain;
 const fill=paint+course+mellow+grain*6.5+little*4.8;
 return [(body[0]+fill+sunBleach)*edge,(body[1]+fill*.93+sunBleach*.91)*edge,(body[2]+fill*.84+sunBleach*.47)*edge,
  (.0037+.0010*little)*(1-v)*lip*(1-.38*seam)+grain*.00031,
  .804+.116*moisture+.027*baseStain-.039*lip,.964-.032*seam-.008*(1-lip)];
}
export function authoredRoof(x:number,s:number):Fields{
 // Sloped roof distances are in metres along the signed virtual fall, not raw UV.
 // Muted graphite/worn-green granules; the joins are illustrative asphalt, not survey.
 const [w,h]=ROOF_TAB,roll=s/h,j=Math.floor(roll),v=frac(roll);
 const tx=(x+(j&1)*w*.47)/w,id=Math.floor(tx),u=frac(tx);
 const butt=(1-ease(.012,.119,Math.min(v,1-v)))*.60+(1-ease(.006,.043,Math.min(u,1-u)))*.37;
 const granules=(field(x*52,s*61,620321)-.5)*15,group=(hash(id,j,997310)-.5)*11;
 const erosion=(field(x*.49,s*.62,25493)-.5)*13+(field(x*.193,s*.241,619213)-.5)*11;
 const speck=(field(x*5.1,s*7.4,8273)-.5)*6;
 const shade=erosion+group+granules+speck-butt*5.2;
 return [68+shade*.91,75+shade*.98,70+shade*.88,.0023*(1-butt)+granules*.000049,.913+speck*.00629+.016*butt,.958-.026*butt];
}
function textureFrom(bank:Bank,data:Uint8Array,width:number,height:number,srgb:boolean,name:string){
 const v=new Uint8Array(width*height*4);
 for(let i=0,j=0;i<data.length;i+=3,j+=4){v[j]=data[i];v[j+1]=data[i+1];v[j+2]=data[i+2];v[j+3]=255;}
 const t=new DataTexture(v,width,height,RGBAFormat,UnsignedByteType);
 t.colorSpace=srgb?SRGBColorSpace:NoColorSpace;t.name=name;
 t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.generateMipmaps=true;t.flipY=false;t.needsUpdate=true;
 bank.set(t,Object.freeze({data,width,height}));return t;
}
type Tile=Readonly<{id:number;px:number;py:number;w:number;h:number;len:number;height:number;
 sample:(x:number,y:number)=>Fields}>;
const padding=16;
function bake(bank:Bank,label:string,W:number,H:number,tiles:readonly Tile[]){
 const color=new Uint8Array(W*H*3),normal=new Uint8Array(W*H*3),rm=new Uint8Array(W*H*3);
 // Box-integrate bilateral pixel locations before encoding. Mipmapped glTF
 // has 16px edge continuation on each side across the atlas.
 for(const {px,py,w,h,len,height,sample}of tiles){
  const dx=len/w,dy=height/h,Z=new Float32Array(w*h),rgb=new Uint8Array(w*h*3),ar=new Uint8Array(w*h*3);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i+.5)*dx,y=height-(j+.5)*dy,k=j*w+i;
   const a=sample(x-.25*dx,y-.25*dy),b=sample(x+.25*dx,y-.25*dy),v=sample(x-.25*dx,y+.25*dy),d=sample(x+.25*dx,y+.25*dy);
   for(let s=0;s<3;s++)rgb[k*3+s]=u8((a[s]+b[s]+v[s]+d[s])*.25);
   Z[k]=(a[3]+b[3]+v[3]+d[3])*.25;ar[k*3]=u8(63.75*(a[5]+b[5]+v[5]+d[5]));ar[k*3+1]=u8(63.75*(a[4]+b[4]+v[4]+d[4]));
  }
  for(let row=-padding;row<h+padding;row++)for(let x=-padding;x<w+padding;x++){
   const i=Math.max(0,Math.min(w-1,x)),j=Math.max(0,Math.min(h-1,row));
   const lx=Math.max(0,i-1),rx=Math.min(w-1,i+1),ty=Math.max(0,j-1),by=Math.min(h-1,j+1);
   const u=-(Z[j*w+rx]-Z[j*w+lx])/((rx-lx)*dx),v=-(Z[by*w+i]-Z[ty*w+i])/((by-ty)*dy);
   const d=1/Math.hypot(u,v,1),k=(j*w+i)*3,p=((py+row)*W+px+x)*3;
   for(let s=0;s<3;s++){color[p+s]=rgb[k+s];rm[p+s]=ar[k+s];}
   normal[p]=u8((1+u*d)*127.5);normal[p+1]=u8((1+v*d)*127.5);normal[p+2]=u8((1+d)*127.5);
  }
 }
 return [textureFrom(bank,color,W,H,true,label+' · pigment'),textureFrom(bank,normal,W,H,false,label+' · tangent normal'),
  textureFrom(bank,rm,W,H,false,label+' · AO and roughness')] as const;
}
export function makeSurfaceBank(bank:Bank,enabled:boolean){
 const tiles:Tile[]=[];let x=padding,maxHeight=0;
 const density=39;
 for(const e of EDGES){
  if(e.index===FRONT)continue;
  const w=Math.ceil(e.length*density),height=(gableSide(e.index)?RIDGE:EAVE)-Y0,h=Math.ceil(height*density);
  tiles.push({id:e.index,px:x,py:padding,w,h,len:e.length,height,sample:(u,v)=>authoredReturn(e,u,v+Y0)});
  x+=w+padding*2;maxHeight=Math.max(maxHeight,h);
 }
 const allW=x-padding,allH=maxHeight+padding*2,
  wallMaps=enabled?bake(bank,'Slate-blue sawn cedar and rubble plinth',allW,allH,tiles):undefined;
 const width=X1-X0,scale=Math.hypot(1,(RIDGE-EAVE)/((Z1-Z0)*.5)),length=(Z1-Z0)*scale,
  rw=Math.ceil(width*34),rh=Math.ceil(length*34),roofW=rw+padding*2,roofH=rh+padding*2;
 const roof:Tile={id:-1,px:padding,py:padding,w:rw,h:rh,len:width,height:length,sample:(u,v)=>authoredRoof(u+X0,length-v)};
 const roofMaps=enabled?bake(bank,'Muted worn graphite shingle roof',roofW,roofH,[roof]):undefined;
 const tile=new Map(tiles.map(t=>[t.id,t]));
 return {wallMaps,roofMaps,layout:{wall:[allW,allH] as const,roof:[roofW,roofH] as const,padding},
  wallUV:(edge:Edge,x:number,y:number):V2=>{
   const t=tile.get(edge.index);if(!t)throw Error('unassigned original wall station');
   return [(t.px+x*t.w/edge.length)/allW,(t.py+(t.height+Y0-y)*t.h/t.height)/allH];
  },
  roofUV:(x:number,z:number):V2=>[(padding+(x-X0)*rw/width)/roofW,(padding+(z-Z0)*rh/(Z1-Z0))/roofH]};
}

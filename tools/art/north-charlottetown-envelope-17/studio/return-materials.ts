import {DataTexture,RGBAFormat,UnsignedByteType,SRGBColorSpace,NoColorSpace,LinearFilter,LinearMipmapLinearFilter,type Texture} from 'three';
import {STYLES} from './materials.ts';
import {EDGES,FRONT,TOP,type Edge} from './envelope-core.ts';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import type {V2} from './mesh-kernel.ts';
type Fields=readonly[r:number,g:number,b:number,reliefM:number,roughness:number,ao:number];
export type TextureBytes=Readonly<{data:Uint8Array;width:number;height:number}>;
export type Bank=Map<Texture,TextureBytes>;
const pigment=STYLES[17].body;
const lin=(a:number,b:number,f:number)=>a+(b-a)*f;
const c=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(a:number,b:number,x:number)=>{const z=c((x-a)/(b-a));return z*z*(3-2*z);};
const u8=(x:number)=>Math.round(Math.max(0,Math.min(255,x)));
const hash=(x:number,y:number,s:number)=>{
 let a=(Math.imul(x|0,0x9e3779b1)^Math.imul(y|0,0x65af4795)^s)>>>0;
 a=Math.imul(a^(a>>>16),0x7feb352d)>>>0;a=Math.imul(a^(a>>>15),0x846ca68b)>>>0;
 return ((a^(a>>>16))>>>0)/4294967296;
};
const noise=(x:number,y:number,s:number)=>{
 const i=Math.floor(x),j=Math.floor(y),a=ease(0,1,x-i),b=ease(0,1,y-j);
 return lin(lin(hash(i,j,s),hash(i+1,j,s),a),lin(hash(i,j+1,s),hash(i+1,j+1,s),a),b);
};
const plans= S.corners.map(q=>q.xz);
const X0=Math.min(...plans.map(p=>p[0])),X1=Math.max(...plans.map(p=>p[0]));
const Z0=Math.min(...plans.map(p=>p[1])),Z1=Math.max(...plans.map(p=>p[1]));
const Y0=Math.min(...S.corners.map(p=>p.toe));
export const BASE_CAP=.52+Math.max(EDGES[FRONT].toeA,EDGES[FRONT].toeB);
export const BRICK_METRES=[.219,.074] as const;
const root=140591;
const starts=EDGES.map((_,i)=>EDGES.slice(0,i).reduce((v,x)=>v+x.length,0));
export function authoredReturn(e:Edge,x:number,y:number):Fields{
 const station=starts[e.index]+e.length-x;
 const [wx,,wz]=e.to3(x,y);
 const moisture=noise(wx*.68+wz*.34,y*.77,root+17);
 const wet=(1-ease(.11,1.82,y-e.toe(x)))*(.63+.37*moisture);
 const long=(noise(wx*.28+wz*.31,y*.51,root+28)-.5)*13;
 const granular=(noise(station*61,y*24,root+29)-.5)*6;
 if(y<BASE_CAP){
  // Stagger joint sizes at two scales. This is not an asserted actual foundation.
  const course=Math.floor((y+.06)/.234),res=(y+.06)/.234-course;
  const bx=station+(course&1)*.312,cell=Math.floor(bx/.633),t=bx/.633-cell;
  const joint=ease(.010,.036,Math.min(t,1-t))*ease(.023,.081,Math.min(res,1-res));
  const stone=(hash(cell,course,root+336)-.5)*23+.55*long+granular;
  const shade=1-.145*wet;
  return [lin(100,130+stone,joint)*shade,lin(96,124+stone*.86,joint)*shade,lin(85,112+stone*.73,joint)*shade,
   joint*(.0031+moisture*.0024),.92+moisture*.05,.927+.063*joint];
 }
 const [L,rowHeight]=BRICK_METRES,j=Math.floor(y/rowHeight),v=y/rowHeight-j;
 // Coherent stretcher bond, interrupted by subdued header rows on the
 // return rather than a repeated plane stencil. Source does not supply brickwork.
 const header=j%8===5,length=header?L*.51:L;
 const tx=station+(j&1)*L*.503;
 const i=Math.floor(tx/length),u=tx-i*length;
 const lip=ease(.0037,.0095,Math.min(u,length-u));
 const bed=ease(.036,.145,Math.min(v,1-v));const bond=lip*bed;
 const wetCast=1-.137*wet;
 const fire=(hash(i,j,root+88)-.5)*28+(hash(j,11,root)-.5)*8+long+granular*.56;
 const uplift=2.2*ease(2.4,8.2,y), lower=1-ease(1.4,3.5,y);
 const buff=(hash(i,j,root+443)>.83?5:0)+(header?2.9:0);
 const old=STYLES[17].mortar;
 const earth=(.86+.14*moisture)*(1-.079*wet);
 return [lin(old[0]*earth,(pigment[0]+fire+buff+uplift-5*lower)*wetCast,bond),
   lin(old[1]*earth,(pigment[1]+fire*.76+buff*.81+uplift-2.5*lower)*wetCast,bond),
   lin(old[2]*earth,(pigment[2]+fire*.64+buff*.65+uplift*.9-2.5*lower)*wetCast,bond),
   bond*(.0041+moisture*.002+granular*.00011),.87+.091*moisture-.056*bond,.928+.06*bond];
}
export function authoredRoof(x:number,z:number):Fields{
 // Quiet charcoal granules, weathered seams; no roof drainage or equipment claim.
 const period=1.236,roll=z/period,k=Math.floor(roll),r=roll-k;
 const xs=x+hash(k,16,98773)*5.7,t=xs/5.7,i=Math.floor(t),u=t-i;
 const edge=(1-ease(.008,.030,Math.min(r,1-r)))*.72+(1-ease(.001,.007,Math.min(u,1-u)))*.26;
 const aggregate=(noise(x*68,z*68,620321)-.5)*14;
 const haze=(noise(x*.54,z*.61,25493)-.5)*12+(noise(x*.23,z*.26,619213)-.5)*13;
 const face=(hash(i,k,997310)-.5)*5.5;
 const vol=(noise(x*4.7,z*5.6,8273)-.5)*4.7;
 const v=aggregate+haze+face+vol+edge*5;
 return [78+v*.93,79+v*.98,74+v*.96,.0024*edge+aggregate*.000066,.915+vol*.007-.025*edge,.976-.028*edge];
}
export function textureFrom(bank:Bank,data:Uint8Array,width:number,height:number,srgb:boolean,name:string){
 const v=new Uint8Array(width*height*4);
 for(let i=0,j=0;i<data.length;i+=3,j+=4){v[j]=data[i];v[j+1]=data[i+1];v[j+2]=data[i+2];v[j+3]=255;}
 const t=new DataTexture(v,width,height,RGBAFormat,UnsignedByteType);
 t.colorSpace=srgb?SRGBColorSpace:NoColorSpace;t.name=name;
 t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.generateMipmaps=true;t.flipY=false;t.needsUpdate=true;
 bank.set(t,Object.freeze({data,width,height}));return t;
}
type Tile=Readonly<{id:number;px:number;py:number;w:number;h:number;len:number;height:number;sample:(x:number,y:number)=>Fields}>;
const padding=16;
function bake(bank:Bank,label:string,W:number,H:number,tiles:readonly Tile[]){
 const color=new Uint8Array(W*H*3),normal=new Uint8Array(W*H*3),rm=new Uint8Array(W*H*3);
 // Use nearest continuation into each atlas guard. Independent roof atlas avoids dark bleed onto siding.
 for(const {px,py,w,h,len,height,sample}of tiles){
  const dx=len/w,dy=height/h,Z=new Float32Array(w*h),rgb=new Uint8Array(w*h*3),ar=new Uint8Array(w*h*3);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i+.5)*dx,y=height-(j+.5)*dy,k=j*w+i;
   const a=sample(x-.25*dx,y-.25*dy),b=sample(x+.25*dx,y-.25*dy),v=sample(x-.25*dx,y+.25*dy),w0=sample(x+.25*dx,y+.25*dy);
   for(let s=0;s<3;s++)rgb[k*3+s]=u8((a[s]+b[s]+v[s]+w0[s])*.25);
   Z[k]=(a[3]+b[3]+v[3]+w0[3])*.25;ar[k*3]=u8(63.75*(a[5]+b[5]+v[5]+w0[5]));ar[k*3+1]=u8(63.75*(a[4]+b[4]+v[4]+w0[4]));
  }
  for(let y=-padding;y<h+padding;y++)for(let x=-padding;x<w+padding;x++){
   const i=Math.max(0,Math.min(w-1,x)),j=Math.max(0,Math.min(h-1,y));
   const lx=Math.max(0,i-1),rx=Math.min(w-1,i+1),ty=Math.max(0,j-1),by=Math.min(h-1,j+1);
   const u=-(Z[j*w+rx]-Z[j*w+lx])/((rx-lx)*dx),v=-(Z[by*w+i]-Z[ty*w+i])/((by-ty)*dy);
   const d=1/Math.hypot(u,v,1),k=(j*w+i)*3,p=((py+y)*W+px+x)*3;
   for(let s=0;s<3;s++){color[p+s]=rgb[k+s];rm[p+s]=ar[k+s];}
   normal[p]=u8((1+u*d)*127.5);normal[p+1]=u8((1+v*d)*127.5);normal[p+2]=u8((1+d)*127.5);
  }
 }
 return [textureFrom(bank,color,W,H,true,label+' · pigment'),textureFrom(bank,normal,W,H,false,label+' · tangent normal'),
  textureFrom(bank,rm,W,H,false,label+' · AO and roughness')] as const;
}
export function makeSurfaceBank(bank:Bank,enabled:boolean){
 const tiles:Tile[]=[];let x=padding,y=padding;
 const density=39,allW=1536,height=TOP-Y0,h=Math.ceil(height*density);
 for(const e of EDGES){
  if(e.index===FRONT)continue;const w=Math.ceil(e.length*density);
  if(x+w+padding>allW){x=padding;y+=h+padding*2;}
  tiles.push({id:e.index,px:x,py:y,w,h,len:e.length,height,sample:(u,v)=>authoredReturn(e,u,v+Y0)});
  x+=w+padding*2;
 }
 const allH=y+h+padding,wallMaps=enabled?bake(bank,'Weathered fired brick and sandstone return',allW,allH,tiles):undefined;
 const Ws=X1-X0,Hs=Z1-Z0,rw=Math.ceil(Ws*22),rh=Math.ceil(Hs*22);
 // Horizontal UV +V is physically +Z; the sampler maps its (up) field back to +Z.
 const roof:Tile={id:-1,px:padding,py:padding,w:rw,h:rh,len:Ws,height:Hs,sample:(u,v)=>authoredRoof(u+X0,Z1-v)};
 const roofW=rw+2*padding,roofH=rh+2*padding;
 const roofMaps=enabled?bake(bank,'Weathered graphite flat cap',roofW,roofH,[roof]):undefined;
 const tile=new Map(tiles.map(t=>[t.id,t]));
 return {wallMaps,roofMaps,layout:{wall:[allW,allH] as const,roof:[roofW,roofH] as const,padding},
  wallUV:(edge:Edge,x:number,y:number):V2=>{
   const t=tile.get(edge.index);if(!t)throw Error('unassigned original wall station');
   return [(t.px+x*t.w/edge.length)/allW,(t.py+(TOP-y)*t.h/height)/allH];
  },
  roofUV:(x:number,z:number):V2=>[(padding+(x-X0)*rw/Ws)/roofW,(padding+(z-Z0)*rh/Hs)/roofH]};
}

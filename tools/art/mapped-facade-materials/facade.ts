import {Uint16BufferAttribute} from 'three';
import {SWATCH,PROVINCIAL_WALL} from './generated.ts';
export {PROVINCIAL_WALL};
export const ROLE={'house':1,'residential':2,'row':3,'apartments':4,'school':5} as const;
export type Family=keyof typeof ROLE;
type RGB=readonly [number,number,number];
type Tuple4=readonly [number,number,number,number];
export type Lane=Tuple4;
type OldArrays={P:Float32Array;uv:Float32Array;roof:Float32Array;facade:Uint8Array;town?:Int16Array};
export type Enrolled=Readonly<{
 /** Caller must prove the whole source feature, compare the exact signed typed lane
  * and enroll only regular exterior walls in the existing app's generic branch. */
 key:string;kind:Family;walls:readonly Readonly<{start:number;edge:number}>[];
 pureStockOnly:true; completeExterior:true;
}>;
type OldWall={width:number;lowestToe:number;highestToe:number;groundHead:number;from:RGB;to:RGB};
const zero:Lane=[0,0,0,0];
const close=(a:number,b:number)=>Math.abs(a-b)<=.016;
const lerp=(a:number,b:number,w:number)=>a*(1-w)+b*w;
const cap=(x:number,l=0,h=1)=>Math.min(h,Math.max(l,x));
const smooth=(a:number,b:number,p:number)=>{const c=cap((p-a)/(b-a));return c*c*(3-2*c);};
const mix=(a:RGB,b:RGB,w:number)=>a.map((x,i)=>lerp(x,b[i],w)) as unknown as RGB;
const scale=(c:RGB,w:number)=>c.map(a=>a*w) as unknown as RGB;
export function buildSeed(s:string){
 let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;
 return h>>>0;
}
/** Read exact old emitter's contiguous oriented two-triangle quad, not a new wall. */
export function oldWall(a:OldArrays,start:number):OldWall|undefined{
 if(!Number.isSafeInteger(start)||start<0||start%3||start+6>a.roof.length)return;
 if(a.P.length!==a.roof.length*3||a.uv.length!==a.roof.length*2||a.facade.length!==a.roof.length||
    (a.town&&a.town.length!==a.roof.length*3))return;
 const v=(i:number,j:number)=>a.P[(start+i)*3+j],u=(i:number,j:number)=>a.uv[(start+i)*2+j];
 const col= (i:number,j:number)=>v(i,0)===v(j,0)&&v(i,2)===v(j,2);
 const same=(i:number,j:number)=>col(i,j)&&v(i,1)===v(j,1)&&u(i,0)===u(j,0)&&u(i,1)===u(j,1);
 for(let i=0;i<6;i++){
  const k=start+i;
  if(a.roof[k]!==0||a.facade[k]!==0||(a.town&&(a.town[3*k]!==0||a.town[3*k+1]!==0||a.town[3*k+2]!==0))||
   ![v(i,0),v(i,1),v(i,2),u(i,0),u(i,1)].every(Number.isFinite))return;
 }
 if(!same(0,3)||!same(2,4)||!col(0,1)||!col(2,5))return;
 const W=u(5,0),H0=v(1,1)-v(0,1),H1=v(2,1)-v(5,1),dist=Math.hypot(v(5,0)-v(0,0),v(5,2)-v(0,2));
 if(W<=.15||!close(dist,W)||!close(u(1,1),H0)||!close(u(2,1),H1)||
   u(0,0)!==0||u(1,0)!==0||u(5,1)!==0||u(0,1)!==0||u(2,0)!==W||H0<=0||H1<=0)return;
 return {width:W,lowestToe:Math.min(v(0,1),v(5,1)),highestToe:Math.max(v(0,1),v(5,1)),groundHead:Math.min(v(1,1),v(2,1)),
  from:[v(0,0),v(0,1),v(0,2)],to:[v(5,0),v(5,1),v(5,2)]};
}
/** Conservative separable box filters; exact zero guards in CPU and GLSL. */
export function box(x:number,aa:number,lo:number,hi:number){
 if(!(aa>0&&hi>lo))return 0;
 return cap((Math.min(x+aa*.5,hi)-Math.max(x-aa*.5,lo))/aa);
}
function area(x:number,lo:number,hi:number){const f=Math.floor(x);return f*(hi-lo)+cap(x-f-lo,0,hi-lo);}
export function periodic(x:number,aa:number,lo:number,hi:number){
 if(!(aa>0&&hi>lo))return 0;
 return cap((area(x+.5*aa,lo,hi)-area(x-.5*aa,lo,hi))/aa);
}
const slot=(x:number,aa:number,c:number,r:number)=>box(x,aa,c-r,c+r);
export function packWall(kind:Family,width:number,height:number,floor:number,seed:number,edge:number):Lane{
 if(!Object.hasOwn(ROLE,kind)||![width,height,floor,seed,edge].every(Number.isFinite)||
  width<2.6||width>120||height<2.7||height>25||floor< -8||floor>235||
  !Number.isInteger(seed)||!Number.isSafeInteger(edge)||edge<0)return zero;
 const p=seed>>>0,style=(p^(Math.imul(edge+1,0x9e3779b1)))>>>0;
 return [Math.round(width*80),Math.floor(height*80),Math.round((floor+8)*80),ROLE[kind]*512+((p>>>9)&7)*64+(style&63)];
}
export function makeLane(a:OldArrays,enrolled:readonly Enrolled[]){
 const staged:{start:number;data:Lane}[]=[], seen=new Set<number>(),keyed=new Set<string>();
 for(const e of enrolled){
  if(e.pureStockOnly!==true||e.completeExterior!==true||!Object.hasOwn(ROLE,e.kind)||!e.key||keyed.has(e.key)||e.walls.length<3||e.walls.length>128)return;
  keyed.add(e.key);
  const M=e.walls.map(w=>({w,g:oldWall(a,w.start)})).sort((a,b)=>a.w.edge-b.w.edge);
  if(M.some(({w,g},i)=>!g||w.edge!==i)||new Set(M.map(o=>o.g!.from[0]+','+o.g!.from[2])).size!==M.length)return;
  for(let j=0;j<M.length;j++){
   const {w,g}=M[j],next=M[(j+1)%M.length].g!.from;
   if(g!.to.some((v,k)=>v!==next[k]))return; // exact shared original toe, closed exterior
   for(let i=w.start;i<w.start+6;i++){if(seen.has(i))return;seen.add(i);}
  }
  const high=Math.max(...M.map(o=>o.g!.highestToe)),low=Math.min(...M.map(o=>o.g!.lowestToe));
  if(high-low>1.10)continue; // unstable stock relative base; keep whole building on legacy treatment
  const floor=Math.ceil((high+.39)*80)*.0125;
  const head=Math.min(...M.map(o=>o.g!.groundHead)),height=head-floor;
  const seed=buildSeed(e.key);
  for(const {w,g} of M){
   const data=packWall(e.kind,g!.width,height,floor,seed,w.edge);
   if(data[3])staged.push({start:w.start,data});
  }
 }
 if(!staged.length)return;
 const words=new Uint16Array(a.roof.length*4);
 for(const {start,data} of staged)for(let i=0;i<6;i++)words.set(data,(start+i)*4);
 return {attribute:new Uint16BufferAttribute(words,4,false),walls:staged.length,bytes:words.byteLength};
}
type Controls={gain:number;roof:number;facade:number;d:number;lane:Lane};
export function addedWeight({gain,roof,facade,d,lane:p}:Controls){
 if(gain!==1||roof!==0||facade!==0||!Number.isFinite(d)||d<0||d>=1050||
    p.some(x=>!Number.isInteger(x))||p[0]<208||p[0]>9600||p[1]<216||p[1]>2000||p[2]<0||p[2]>19440||
    p[3]<512||p[3]>=3072)return 0;
 return 1-smooth(520,1050,d);
}
/** CPU mirror for illustrative pixel-footprint samples, not a WebGL result. */
export function finish(stock:RGB,p:Lane,x:number,yAbsolute:number,dx:number,dy:number):RGB{
 const W=p[0]*.0125,H=p[1]*.0125,kind=Math.floor(p[3]/512),i=Math.floor((p[3]%512)/64),variant=p[3]%64;
 const home=kind<=2,row=kind===3,school=kind===5,bias=variant%2;
 const y=yAbsolute-(p[2]*.0125-8),aa=[Math.max(.001,dx),Math.max(.001,dy)],pad=Math.min(W*.20,home?.54:school?1.17:.82);
 const end=box(x,aa[0],pad,W-pad);
 let xGlass=0,xFrame=0,yGlass=0,yFrame=0,xPair=0;
 let cy=cap(.30*H+.26,1,2.42),ry=cap(.17*H,.57,1.04);
 if(home){
  const a=W*(W<4.45?.46+.06*bias:.27+.062*bias),b=W*(.68+.047*bias),r=Math.min(W*.105,kind===1?.76:.865);
  xGlass=slot(x,aa[0],a,r)+(W<4.45?0:slot(x,aa[0],b,r*.82));
  xFrame=slot(x,aa[0],a,r+(W<4.45?.20:.19))+(W<4.45?0:slot(x,aa[0],b,r*.82+.19));
  const up=smooth(4.55,6.4,H)*(kind===1?.91:.64), second=Math.max(cy+ry+1.01,.72*H);
  yGlass=slot(y,aa[1],cy,ry)+up*slot(y,aa[1],second,.49);
  yFrame=slot(y,aa[1],cy,ry+.175)+up*slot(y,aa[1],second,.665);
 }else{
  const usable=Math.max(1.75,W-2*pad),pitch=usable/cap(Math.floor(usable/(row?5.88:school?7.80:5.63)+.5),1,school?24:17);
  const a=(x-pad)/pitch,ax=aa[0]/pitch,t=row?.025:.060;
  xGlass=school?periodic(a,ax,.13,.78):periodic(a,ax,.18,.42+t)+periodic(a,ax,.57,.76+t);
  xFrame=school?periodic(a,ax,.091,.821):periodic(a,ax,.138,.465+t)+periodic(a,ax,.525,.803+t);
  xPair=periodic(a,ax,.03,.10)+periodic(a,ax,.83,.93);
  const ped=school?Math.max(.96,Math.min(1.56,H*.258)):.66,body=Math.max(1.4,H-ped-.53);
  const dy0=body/cap(Math.floor(body/(row?2.68:school?4.2:3.42)+.45),1,school?3:6),
   q=(y-ped)/dy0,fy=aa[1]/dy0,bodyMask=box(y,aa[1],ped,H-.53);
  yGlass=periodic(q,fy,school?.33:.29,school?.635:.70)*bodyMask;
  yFrame=periodic(q,fy,school?.271:.222,school?.697:.763)*bodyMask;
 }
 const frames=cap(xFrame*yFrame*end),glass=cap(xGlass*yGlass*end,0,frames);
 const pigment=school?mix(SWATCH[2],SWATCH[5],(i%2)*.78):kind===4?mix(SWATCH[i],SWATCH[7],.37):SWATCH[i];
 let paint=mix(stock,pigment,school?.60:kind===4?.53:.64);
 const plinth=box(y,aa[1],-8,Math.min(.54,H*.135)),crown=slot(y,aa[1],H-.16,home?.13:.19),underside=slot(y,aa[1],H-.48,home?.18:.21);
 const z=home?.18:row?.215:school?.25:.20,lap=periodic(y/z,aa[1]/z,.02,.19)*(1-smooth(.095,.64,aa[1]));
 paint=scale(paint,1-.15*plinth-.10*underside-(school?.035:.083)*lap-.090*xPair*end);
 paint=mix(paint,mix(paint,[.58,.565,.48],.44),.72*crown);
 let trim=mix(paint,[.58,.565,.515],home?.44:school?.28:.37);
 const recess=mix(paint,[.050,.074,.083],home?.73:school?.69:.72);
 const sill=slot(y,aa[1],cy-ry-.115,.120);
 trim=mix(trim,scale(paint,.80),.34+.22*sill);
 return paint.map((c,j)=>c*(1-frames)+trim[j]*(frames-glass)+recess[j]*glass) as unknown as RGB;
}
export function compare(old:RGB,oldTint:RGB,c:Controls,x:number,y:number,dx:number,dy:number):RGB{
 const w=addedWeight(c);
 return w>0&&[x,y,dx,dy].every(Number.isFinite)&&dx>0&&dy>0?mix(old,finish(oldTint,c.lane,x,y,dx,dy),w):old;
}
export const OLD_HEAD=' else if(roof<.5){\n  vec2 grid=uv2d/vec2(2.62,3.08);';
export const OLD_END='  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);\n }else if(facade>5.5){';
const justOnce=(body:string,a:string)=>body.split(a).length===2;
const VARY='varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const VMAIN='void main(){vec4 p=modelMatrix*vec4(position,1.);';
const FMAIN='#include <logdepthbuf_fragment>';
/** Exact caller-supplied untouched stock shader pair only; not a live mount.
 * Always execute all stock generic window derivatives before applying the artwork.
 * Actual mark bytes/stock ptr/native identity proof is an independent future gate. */
export function forkSources(V:string,F:string,trusted:{V:string;F:string}){
 if(V!==trusted.V||F!==trusted.F||!justOnce(V,VARY)||!justOnce(F,VARY)||!justOnce(V,VMAIN)||!justOnce(F,FMAIN)||
    !justOnce(F,OLD_HEAD)||!justOnce(F,OLD_END)||/townWallFit|pfaData|pfaGain/.test(V+F))return;
 const vertex=V.replace(VARY,VARY+'\n attribute vec4 pfaData;flat out vec4 pfaWall;\n')
  .replace(VMAIN,'void main(){pfaWall=pfaData;vec4 p=modelMatrix*vec4(position,1.);');
 const fragment=F.replace(VARY,VARY+'\n flat in vec4 pfaWall;uniform float pfaGain;\n'+PROVINCIAL_WALL)
  .replace(FMAIN,FMAIN+'\n vec2 pfaAA=max(vec2(fwidth(uv2d.x),fwidth(wp.y)),vec2(.001));\n')
  .replace(OLD_HEAD,' else if(roof<.5){\n  float pfaW=(pfaGain==1.&&roof==0.&&facade==0.&&pfaWall.x>=208.&&pfaWall.x<=9600.&&pfaWall.y>=216.&&pfaWall.y<=2000.&&pfaWall.z>=0.&&pfaWall.z<=19440.&&pfaWall.w>=512.&&pfaWall.w<3072.)?1.-smoothstep(520.,1050.,d):0.;\n  vec3 pfaTint=c;\n  vec2 grid=uv2d/vec2(2.62,3.08);')
  .replace(OLD_END,'  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);\n  if(pfaW>0.)c=mix(c,pfaFinish(pfaTint,pfaWall,vec2(uv2d.x,wp.y),pfaAA),pfaW);\n }else if(facade>5.5){');
 return {vertex,fragment};
}

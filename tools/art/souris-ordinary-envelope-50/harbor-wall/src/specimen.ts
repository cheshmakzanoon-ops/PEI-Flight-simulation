/** Small original architectural service-scale family. No use or real opening layout is asserted. */
import {Group,Mesh,MeshPhysicalMaterial,MeshStandardMaterial} from 'three';
import {SHELL as S} from './exact-shell.generated.ts';
import {MeshKernel,type V,type V2,type SurfacePoint} from './mesh-kernel.ts';
import {TOP,EDGES,rel,cap,toe,scope,type Edge} from './shell.ts';
import {PLINTH,surfaces,type Bank} from './material.ts';
import {ENTRY} from './entry.ts';

export const MAX_PAD=.087,RECESS=.24;
export type Style='showroom'|'paired'|'clerestory'|'utility'|'entry'|'louvre';
type Opening=Readonly<{side:number;x:number;w:number;b:number;t:number;style:Style}>;
const O=(side:number,x:number,w:number,b:number,t:number,style:Style):Opening=>Object.freeze({side,x,w,b,t,style});
export const OPENINGS=Object.freeze([
 O(4,6.46,5.42,1.744,3.88,'showroom'), O(4,15.60,3.86,3.08,4.13,'clerestory'),O(4,24.21,5.11,1.89,3.76,'paired'),
 O(3,ENTRY.station,ENTRY.width,ENTRY.b,ENTRY.head,'entry'), O(3,11.72,3.66,1.835,3.745,'paired'),O(3,18.34,1.38,2.14,3.43,'utility'),
 O(5,5.70,2.76,2.03,3.77,'paired'),O(5,14.75,2.17,2.39,3.58,'utility'),
 O(2,8.41,1.48,3.16,3.63,'louvre'),O(2,17.31,1.16,2.82,3.82,'utility'),
 O(0,2.90,1.28,2.33,3.62,'utility'),
]);
const corner=S.corners.map(x=>x.xz);
export function interior(x:number,z:number){
 let yes=false;
 for(let i=0,j=corner.length-1;i<corner.length;j=i++){
  const a=corner[j],b=corner[i];
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;
 }
 return yes;
}
function segment(a:V2,b:V2,L:V2,H:V2){
 let lo=0,hi=1;
 for(let k=0;k<2;k++){
  const d=b[k]-a[k];
  if(d===0){if(a[k]<L[k]||a[k]>H[k])return false;continue;}
  const x=(L[k]-a[k])/d,y=(H[k]-a[k])/d;
  lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));
  if(lo>hi)return false;
 }
 return true;
}
export function support(e:Edge,l:number,r:number,dep:number){
 if(!Number.isFinite(dep)||l<.031||r<=l||r>e.length-.031||dep===0||dep>MAX_PAD||dep< -RECESS)return false;
 const local=([x,z]:V2):V2=>{const [a,,b]=rel(e,[x,0,z]);return [a,b];};
 const margin=2.95e-6;
 if(EDGES.some(g=>g!==e&&segment(local(g.left),local(g.right),[l-margin,Math.min(0,dep)-margin],[r+margin,Math.max(dep,0)+margin])))return false;
 const p=e.point((l+r)*.5,0,dep*.5);return interior(p[0],p[2])===(dep<0);
}
type Pad=Readonly<{side:number;kind:string;x:V2;y:V2;z:V2}>;
const over=(a:V2,b:V2)=>a[0]<b[1]-1e-10&&b[0]<a[1]-1e-10,
 mono=(x:number):V=>[x,x*.996,x*.991];
const box=(l:number,r:number,b:number,t:number):readonly[V2,V2,V2,V2]=>[[l,b],[r,b],[r,t],[l,t]];
function glass(name:string,color:number,roughness:number,ior:number,specularIntensity:number){
 // Opaque weathered backed panes, but a dielectric directional response moves
 // with the real light/lens. Never transmission, bakes, emphasis of stock windows or a map.
 return new MeshPhysicalMaterial({name,color,roughness,metalness:0,ior,specularIntensity,vertexColors:true});
}
export function finishSouris(withTextures=true,wallOnly?:readonly number[]){
 if(wallOnly&&(!wallOnly.length||new Set(wallOnly).size!==wallOnly.length||wallOnly.some(i=>!Number.isInteger(i)||i<0||i>=EDGES.length)))
  throw Error('bad explicit selected wall');
 const k=new MeshKernel(),textures:Bank=new Map(),tt=surfaces(withTextures,textures),pads:Pad[]=[];
 const materials=[
  new MeshStandardMaterial({name:'Original weathered sage-green thin-panel walls and rough lower mineral foot',color:withTextures?0xffffff:0x9da293,roughness:1}),
  new MeshStandardMaterial({name:'Rain-dark finish on the exact original broad flat roof',color:withTextures?0xffffff:0x4b564b,roughness:1}),
  new MeshStandardMaterial({name:'Unmeasured underside at the original virtual slope',color:0x59574c,roughness:1}),
  new MeshStandardMaterial({name:'Muted folded fascia, casing and short rain-breaks',color:0x646d62,roughness:.84,vertexColors:true}),
  new MeshStandardMaterial({name:'Carved low mortar sill and grade-fitting cast threshold',color:0x9f9b87,roughness:.92,vertexColors:true}),
  new MeshStandardMaterial({name:'Real deep old-facing inward corners',color:0x85897d,roughness:.96,vertexColors:true}),
  new MeshStandardMaterial({name:'Rich low gray-green rolled stop and inset muntin',color:0x505c55,roughness:.78,vertexColors:true}),
  new MeshStandardMaterial({name:'Slightly rubbed slate-green painted entry',color:0x586757,roughness:.81,vertexColors:true}),
  new MeshStandardMaterial({name:'Nonluminous shutter lath and matte backing',color:0x4f564e,roughness:.92,vertexColors:true}),
  glass('Subdued blue-green dielectric backed display glass',0x506b71,.25,1.47,.78),
  glass('Soft worn olive dielectric backed glass',0x62716a,.34,1.45,.64),
  glass('Hazy upper dielectric glass without transparency',0x7b8582,.42,1.44,.57),
  new MeshStandardMaterial({name:'Patinated low-key hardware',color:0x6f654c,roughness:.72,vertexColors:true})
 ];
 for(const i of [0,1]){
  const t=i===0?tt.wall:tt.roof;if(!t)continue;
  Object.assign(materials[i],{map:t[0],normalMap:t[1],roughnessMap:t[2],aoMap:t[2],aoMapIntensity:.49});
  materials[i].normalScale.set(.81,.81);
 }
 for(const e of EDGES){
  if(wallOnly&&!wallOnly.includes(e.i))continue;
  const w=e.length,at=e.point;
  const P=(x:number,y:number):SurfacePoint=>({p:at(x,y),uv:tt.wallUV(e,x,y)});
  const h=(x:number,y:number,z:number,a:number):SurfacePoint=>({p:at(x,y,z),c:mono(a)});
  const open=OPENINGS.filter(x=>x.side===e.i).map(o=>({...o,l:o.x-o.w*.5,r:o.x+o.w*.5}));
  const pane=(i:number,l:number,r:number,b:number,t:number,z:number,c=.92,d=c)=>
   k.quad(i,h(l,b,z,c),h(r,b,z,c),h(r,t,z,d),h(l,t,z,d));
  const horizontal=(i:number,l:number,r:number,y:number,z0:number,z1:number,c=.90)=>
   k.quad(i,h(l,y,z1,c),h(r,y,z1,c),h(r,y,z0,c),h(l,y,z0,c));
  function bevel(i:number,l:number,r:number,b:number,t:number,z0:number,z1:number,s:number){
   if(!(r-l>2*s&&t-b>2*s&&z1>z0))throw Error('closed pad is too small');
   const A=box(l,r,b,t).map(([x,y])=>h(x,y,z0,.78)),B=box(l+s,r-s,b+s,t-s).map(([x,y])=>h(x,y,z1,.99));
   k.quad(i,B[0],B[1],B[2],B[3]);
   for(let j=0;j<4;j++){const f=(j+1)%4;k.quad(i,A[j],A[f],B[f],B[j]);}
  }
  const skin=(i:number,l:number,r:number,b:number,t:number,dep:number,s:number,name:string)=>{
   const X:V2=[l,r],Y:V2=[b,t];
   if(!support(e,l,r,dep)||b<=Math.max(e.toe(l),e.toe(r))+.04||t>=TOP-.018||
    open.some(o=>over(X,[o.l,o.r])&&over(Y,[o.b,o.t]))||
    pads.some(q=>q.side===e.i&&q.z[1]>0&&over(X,q.x)&&over(Y,q.y)))throw Error('unattached part: '+e.i+' '+name);
   pads.push({side:e.i,kind:name,x:X,y:Y,z:[0,dep]});
   bevel(i,l,r,b,t,0,dep,s);
  };
  for(const [j,o]of open.entries()){
   const {l,r,b,t,style}=o,D=-RECESS;
   if(!support(e,l,r,D)||b<=Math.max(e.toe(l),e.toe(r))+.18||t>=TOP-.72||
    open.some(x=>x!==o&&over([x.l,x.r],[l,r])&&over([x.b,x.t],[b,t])))throw Error('unfitted opening');
   pads.push({side:e.i,kind:'physical '+style,x:[l,r],y:[b,t],z:[D,0]});
   k.quad(5,h(l,b,D,.64),h(l,t,D,.73),h(l,t,0,.99),h(l,b,0,.88));
   k.quad(5,h(r,b,0,.88),h(r,t,0,.98),h(r,t,D,.74),h(r,b,D,.64));
   k.quad(5,h(l,t,D,.70),h(r,t,D,.70),h(r,t,0,.97),h(l,t,0,.97));
   horizontal(4,l,r,b,D,0);
   const bead=style==='entry'?.081:style==='showroom'?.077:.058,step=style==='louvre'?-.141:-.109;
   bevel(6,l,l+bead,b,t,D,step,.012);bevel(6,r-bead,r,b,t,D,step,.012);
   bevel(6,l+bead,r-bead,t-bead,t,D,step,.012);
   if(style!=='entry')bevel(6,l+bead,r-bead,b,b+bead,D,step,.012);
   if(style==='entry'){
    const A=l+.201,B=r-.193,half=(B+A)*.5,bt=t-.619,ht=t-.190;
    // The lower paint and high transom partition one back panel. No coplanar
    // glass-over-paint draw, detached floating decal or transparency layer.
    pane(7,l,r,b,bt,D,.74,.89);
    pane(7,l,A,bt,ht,D,.89,.93);pane(7,B,r,bt,ht,D,.89,.93);
    pane(7,l,r,ht,t,D,.93,.94);pane(11,A,B,bt,ht,D,.78,.94);
    // A restrained high glazed transom over true older solid fielded panels;
    // no hidden interior, luminous squares or modern hardware assertions.
    bevel(7,A,half-.037,b+.192,t-.790,D,-.156,.034);
    bevel(7,half+.037,B,b+.192,t-.790,D,-.159,.034);
    bevel(6,A-.025,B+.024,t-.742,t-.686,D,-.119,.015);
    bevel(12,r-.151,r-.111,b+.91,b+1.077,D,-.166,.010);
    skin(4,l-ENTRY.overX,r+ENTRY.overX,b-ENTRY.footHeight,b,ENTRY.maxOut,ENTRY.bevel,'true virtual-grade cast foot, no separate step');
    skin(3,l-.062,r+.062,t+.037,t+.158,.068,.019,'simple raised entry lintel');
   }else if(style==='louvre'){
    pane(8,l,r,b,t,D,.65,.75);
    for(let s=0;s<4;s++){
     const y=b+.09+s*.084;
     bevel(8,l+.083,r-.083,y,y+.032,D,-.134,.009);
    }
    skin(3,l-.051,r+.05,t+.016,t+.096,.045,.015,'quiet folded louvre head');
   }else{
    const divisions=style==='showroom'?[.27,.595,.82]:style==='paired'?[.43,.71]:style==='clerestory'?[.41]:[];
    const cols=[l,...divisions.map(a=>l+a*o.w),r],rail=style==='showroom'||style==='paired';
    const y0=style==='showroom'?b+.204:style==='paired'?b+.121:b;
    if(y0>b)pane(6,l,r,b,y0,D,.78,.87);
    const dy=(t-y0),middle=rail?y0+dy*(style==='showroom'?.684:.754):t;
    for(let i=0;i<cols.length-1;i++){
     const [u,v]=cols.slice(i,i+2),pig=9+(j+e.i+i)%3;
     pane(pig,u,v,y0,middle,D,.76+.038*i,.90+.013*i);
     if(rail)pane(i%2===0?11:10,u,v,middle,t,D,.83+.02*i,.96);
    }
    const tm=style==='showroom'?.038:.026;
    for(const q of cols.slice(1,-1))bevel(6,q-tm,q+tm,b+bead,t-bead,D,-.091,.014);
    if(rail)for(let i=0;i<cols.length-1;i++){
     const a=i?cols[i]+tm:l+bead,c=i<cols.length-2?cols[i+1]-tm:r-bead;
     const y=middle+(style==='showroom'&&i===2?-.036:0);
     bevel(6,a,c,y-.023,y+.023,D,-.099,.012);
    }
    skin(4,l-.053,r+.053,b-.077,b,style==='showroom'?.079:.062,.016,'low scraped cast sill');
    skin(3,l-.051,r+.051,t+.021,t+.090,.049,.016,'small folded caps under the fascia');
   }
  }
  const xs=[...new Set([0,w,...open.flatMap(o=>[o.l,o.r])])].sort((a,b)=>a-b),
   ys=[...new Set([PLINTH,TOP,...open.flatMap(o=>[o.b,o.t])])].sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++){
   const l=xs[i-1],r=xs[i],mid=(l+r)*.5;
   if(ys[0]<=Math.max(e.toe(l),e.toe(r)))throw Error('original authored contact datum changed');
   k.quad(0,P(l,e.toe(l)),P(r,e.toe(r)),P(r,ys[0]),P(l,ys[0]));
   for(let j=1;j<ys.length;j++){
    const b=ys[j-1],t=ys[j],y=(b+t)*.5;
    if(!open.some(q=>q.l<mid&&q.r>mid&&q.b<y&&q.t>y))k.quad(0,P(l,b),P(r,b),P(r,t),P(l,t));
   }
  }
  // Leave tiny original jog #1 structurally intact, no trim crossing its sharp return.
  if(w>1.5){
   skin(3,.11,w-.11,TOP-.207,TOP-.031,e.i===3||e.i===4?.062:.044,.021,'shallow folded fascia beneath the stock roof');
   const q=open.find(o=>o.style==='entry'),runs:V2[]=q?[[.25,q.l-.152],[q.r+.14,w-.25]]:[[.25,w-.25]];
   for(const [l,r] of runs)skin(4,l,r,PLINTH-.063,PLINTH+.014,.044,.015,'stone and panel meeting course');
  }
  if(e.i===4||e.i===3)skin(6,.137,w-.137,4.615,4.720,.037,.015,'subtle upper reveal strip, not a second story');
 }
 const roof=(i:number):SurfacePoint=>{const v=cap(i);return {p:v,uv:tt.roofUV(v[0],v[2])};};
 if(!wallOnly)for(const [a,b,c]of S.roofTri){k.tr(1,roof(a),roof(b),roof(c));k.tr(2,toe(a),toe(c),toe(b));}
 const mesh=new Mesh(k.geometry(),materials);mesh.name='Six original walls, exact cap, illustrated low-rise joinery';
 mesh.userData={oldStockTile:S.owner,oldRow:S.row,exactVirtualPitch:'flat',notActualOpenings:true};
 const group=new Group();group.name='Souris low-rise · detached panel and shade study';group.userData={...scope,
  geometryOldBasis:S.selectedPosition,opaqueBackedDielectric:true,realCurrentGlass:false,originalRenderedSetup:false};group.add(mesh);
 let done=false;
 return {group,mesh,textures,pads,layout:tt.layout,dispose(){
  if(done)return;done=true;group.removeFromParent();group.clear();mesh.geometry.dispose();materials.forEach(m=>m.dispose());for(const t of textures.keys())t.dispose();textures.clear();
 }};
}

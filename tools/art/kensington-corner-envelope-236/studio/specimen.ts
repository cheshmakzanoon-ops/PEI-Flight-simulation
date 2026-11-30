/** Original illustrated corner shell. Only wall outlines, cap, grade are inherited. */
import {Group,Mesh,MeshStandardMaterial} from 'three';
import {SHELL as S} from './exact-shell.generated.ts';
import {MeshKernel,type V,type V2,type SurfacePoint} from './mesh-kernel.ts';
import {TOP,EDGES,ROAD_EDGE,STUDIO_HERO,rel,cap,toe,scope,type Edge} from './shell.ts';
import {PLINTH,surfaces,type Bank} from './material.ts';

export const MAX_PAD=.093,RECESS=.247;
export type Style='shop'|'shortshop'|'sash'|'pair'|'service'|'entry';
type Opening=Readonly<{side:number;x:number;w:number;b:number;t:number;style:Style}>;
const O=(side:number,x:number,w:number,b:number,t:number,style:Style):Opening=>Object.freeze({side,x,w,b,t,style});
export const OPENINGS=Object.freeze([
 // Two visible old wings get different lower rhythms. No actual use is inferred.
 O(5,3.02,3.51,1.63,3.58,'shop'),O(5,9.10,2.28,1.77,3.47,'shortshop'),
 O(5,2.20,1.47,4.84,6.44,'pair'),O(5,6.27,1.07,4.94,6.48,'sash'),O(5,10.70,1.53,4.76,6.45,'pair'),
 O(5,2.35,1.44,7.88,9.36,'pair'),O(5,6.11,1.04,8.00,9.37,'sash'),O(5,10.63,1.38,7.92,9.39,'sash'),
 O(3,3.13,2.79,1.76,3.44,'shop'),O(3,7.51,1.04,2.11,3.48,'sash'),
 O(3,2.37,1.14,4.90,6.40,'sash'),O(3,6.43,1.64,4.83,6.46,'pair'),
 O(3,2.42,1.11,7.99,9.36,'sash'),O(3,6.51,1.57,8.00,9.34,'pair'),
 // One genuine inset door *illustration* on the road-facing old corner.
 O(8,2.09,1.36,1.584,3.60,'entry'),O(8,5.72,2.47,1.82,3.57,'shortshop'),
 O(8,2.23,1.16,4.87,6.46,'sash'),O(8,6.04,1.51,4.86,6.40,'pair'),
 O(8,4.54,1.43,7.89,9.36,'pair'),
 O(7,1.87,1.63,1.82,3.58,'shortshop'),O(7,1.87,.98,4.98,6.42,'sash'),O(7,1.83,.91,8.02,9.28,'sash'),
 O(4,4.56,.81,1.93,3.25,'service'),O(4,3.06,1.07,5.01,6.38,'sash'),O(4,4.20,.94,8.09,9.39,'service'),
 O(0,5.14,1.14,4.80,6.36,'sash'),O(0,5.12,.79,8.12,9.40,'service'),
 O(1,2.52,.82,2.23,3.50,'service'),O(1,6.43,1.24,5.04,6.40,'sash'),
 O(2,4.08,1.18,5.05,6.49,'sash'),O(2,4.16,1.05,8.01,9.25,'sash'),
 O(9,2.73,.85,2.15,3.39,'service'),O(9,7.20,1.23,4.92,6.41,'sash'),O(9,12.46,1.31,4.84,6.37,'sash'),
 O(9,9.57,.83,8.04,9.36,'service')
]);
const ring=S.corners.map(x=>x.xz);
export function inside(x:number,z:number){
 let yes=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[j],b=ring[i];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;
 }
 return yes;
}
function segment(a:V2,b:V2,L:V2,H:V2){
 let l=0,h=1;for(let k=0;k<2;k++){
  const d=b[k]-a[k];if(d===0){if(a[k]<L[k]||a[k]>H[k])return false;continue;}
  const u=(L[k]-a[k])/d,v=(H[k]-a[k])/d;
  l=Math.max(l,Math.min(u,v));h=Math.min(h,Math.max(u,v));if(l>h)return false;
 }
 return true;
}
export function support(e:Edge,l:number,r:number,d:number){
 if(!Number.isFinite(d)||l<.038||l>=r||r>e.length-.038||d===0||d>MAX_PAD||d< -RECESS)return false;
 const loc=([x,z]:V2):V2=>{const [a,,b]=rel(e,[x,0,z]);return [a,b];};
 const p=2.9e-6;
 if(EDGES.some(q=>q!==e&&segment(loc(q.left),loc(q.right),[l-p,Math.min(0,d)-p],[r+p,Math.max(d,0)+p])))return false;
 const v=e.point((l+r)*.5,0,d*.5);return inside(v[0],v[2])===(d<0);
}
type Pad=Readonly<{side:number;kind:string;x:V2;y:V2;z:V2}>;
const over=(a:V2,b:V2)=>a[0]<b[1]-1e-9&&b[0]<a[1]-1e-9;
const C=(a:number,r=1,b=1):V=>[a,a*r,a*b];
const face=(l:number,r:number,b:number,t:number):readonly [V2,V2,V2,V2]=>[[l,b],[r,b],[r,t],[l,t]];
const crafted=new Set([3,5,7,8]);
const tinting=(e:number,local:number,x:number,y:number,light:number)=>.83+.10*light+.064*(.5+.5*Math.sin(x*.89+y*.37+e*3.145+local*.916));

export function finishedCorner(realTextures=true){
 const add=new MeshKernel(),bank:Bank=new Map(),tex=surfaces(realTextures,bank),pads:Pad[]=[];
 const m=[
  new MeshStandardMaterial({name:'Mottled lime-washed mineral body with sandstone weather at foot',color:realTextures?0xffffff:0xa59677,roughness:1}),
  new MeshStandardMaterial({name:'Original virtual flat cap, sympathetic graphite finish',color:realTextures?0xffffff:0x4a4d44,roughness:1}),
  new MeshStandardMaterial({name:'Unmeasured underside on existing virtual toe contour',color:0x5d5447,roughness:1}),
  new MeshStandardMaterial({name:'Warm cream cast lintels, cornices and narrow standing jambs',color:0xc9b591,roughness:.87,vertexColors:true}),
  new MeshStandardMaterial({name:'Slate-stone sills, lower drip and entry threshold faces',color:0x8d877a,roughness:.91,vertexColors:true}),
  new MeshStandardMaterial({name:'Unlit by design only through real recess, no baked image',color:0x99907a,roughness:.98,vertexColors:true}),
  new MeshStandardMaterial({name:'Painted muted moss timber mouldings and pale internal sash',color:0x65756b,roughness:.78,vertexColors:true}),
  new MeshStandardMaterial({name:'Rubbed off-white wood upper rails',color:0xb6aa8b,roughness:.82,vertexColors:true}),
  new MeshStandardMaterial({name:'Older bottle-green painted fielded entry panels',color:0x55685a,roughness:.79,vertexColors:true}),
  new MeshStandardMaterial({name:'Opaque low slate-green glazing',color:0x53696a,roughness:.48,vertexColors:true}),
  new MeshStandardMaterial({name:'Opaque gentle gray-blue glazing',color:0x63777e,roughness:.39,vertexColors:true}),
  new MeshStandardMaterial({name:'Opaque worn warm-gray showcase glazing',color:0x777b74,roughness:.46,vertexColors:true}),
  new MeshStandardMaterial({name:'Small subdued patinated door fitting',color:0x7b7051,roughness:.66,vertexColors:true}),
 ];
 for(const [material,maps] of [[m[0],tex.wall],[m[1],tex.roof]] as const)if(maps){
  Object.assign(material,{map:maps[0],normalMap:maps[1],roughnessMap:maps[2],aoMap:maps[2],aoMapIntensity:.53});
  material.normalScale.set(.85,.85);
 }
 for(const e of EDGES){
  const w=e.length,p=e.point;
  const a=OPENINGS.filter(o=>o.side===e.i).map(o=>({...o,l:o.x-o.w*.5,r:o.x+o.w*.5})),
   wall=(x:number,y:number):SurfacePoint=>({p:p(x,y),uv:tex.wallUV(e,x,y)}),
   c=(x:number,y:number,z:number,v:number):SurfacePoint=>({p:p(x,y,z),c:C(v,.996,.987)});
  const plane=(i:number,l:number,r:number,b:number,t:number,z:number,light0=.92,light1=light0)=>
   add.quad(i,c(l,b,z,light0),c(r,b,z,light0),c(r,t,z,light1),c(l,t,z,light1));
  const rim=(i:number,l:number,r:number,y:number,z0:number,z1:number,v:number)=>
   add.quad(i,c(l,y,z1,v),c(r,y,z1,v),c(r,y,z0,v),c(l,y,z0,v));
  const bevel=(i:number,l:number,r:number,b:number,t:number,z0:number,z1:number,s:number,v=.80)=>{
   if(!(r-l>2*s&&t-b>2*s&&z1>z0))throw Error('degenerate local corner moulding');
   const A=face(l,r,b,t).map(([x,y])=>c(x,y,z0,v)),B=face(l+s,r-s,b+s,t-s).map(([x,y])=>c(x,y,z1,.992));
   add.quad(i,B[0],B[1],B[2],B[3]);
   for(let j=0;j<4;j++){const k=(j+1)%4;add.quad(i,A[j],A[k],B[k],B[j]);}
  };
  function skin(i:number,l:number,r:number,b:number,t:number,d:number,s:number,name:string){
   const X:V2=[l,r],Y:V2=[b,t];
   if(!support(e,l,r,d)||t>=TOP-.018||b<=Math.max(e.toe(l),e.toe(r))+.04||
      a.some(u=>over(X,[u.l,u.r])&&over(Y,[u.b,u.t]))||
      pads.some(q=>q.side===e.i&&q.z[1]>0&&over(X,q.x)&&over(Y,q.y)))
    throw Error('outward authored scope '+e.i+' '+name);
   pads.push({side:e.i,kind:name,x:X,y:Y,z:[0,d]});
   bevel(i,l,r,b,t,0,d,s,e.i===4?.75:.82);
  }
  for(const [q,o]of a.entries()){
   const {l,r,b,t,style}=o,D=-RECESS;
   if(!(support(e,l,r,D)&&b>Math.max(e.toe(l),e.toe(r))+.18&&t<TOP-.87&&t>b+.51)||
    a.some(u=>u!==o&&over([l,r],[u.l,u.r])&&over([b,t],[u.b,u.t])))throw Error('recess scope '+e.i);
   pads.push({side:e.i,kind:'recess '+style,x:[l,r],y:[b,t],z:[D,0]});
   add.quad(5,c(l,b,D,.66),c(l,t,D,.77),c(l,t,0,1.0),c(l,b,0,.90));
   add.quad(5,c(r,b,0,.91),c(r,t,0,1),c(r,t,D,.76),c(r,b,D,.65));
   add.quad(5,c(l,t,D,.71),c(r,t,D,.71),c(r,t,0,.97),c(l,t,0,.97));
   rim(4,l,r,b,D,0,.88);
   const ground=style==='shop'||style==='shortshop'||style==='entry',cas=ground?.098:.067,St=ground?6:7,stop=ground?-.119:-.142;
   bevel(St,l,l+cas,b,t,D,stop,.013);bevel(St,r-cas,r,b,t,D,stop,.013);
   bevel(St,l+cas,r-cas,t-cas,t,D,stop,.013);
   if(style!=='entry')bevel(St,l+cas,r-cas,b,b+cas,D,stop,.013);
   if(style==='entry'){
    plane(8,l,r,b,t,D,.73,.94);
    const u=l+.213,v=r-.198,C=(u+v)*.5;
    bevel(8,u,v,b+.22,b+.91,D,-.180,.037);
    bevel(8,u,C-.042,b+1.04,t-.30,D,-.157,.029);
    bevel(8,C+.042,v,b+1.04,t-.30,D,-.159,.029);
    bevel(12,r-.160,r-.117,b+.992,b+1.154,D,-.161,.009,.68);
    skin(4,l-.071,r+.060,b-.185,b,.092,.019,'integral cast threshold foot in the old virtual grade, no detached step');
    skin(3,l-.086,r+.084,t+.020,t+.201,.076,.022,'quiet projecting entrance head');
   }else{
    // All glass is opaque, with different reflectance/roughness per backed pane.
    const joints=style==='shop'?[l+.276*o.w,l+.685*o.w]:style==='shortshop'?[l+.465*o.w]:
     style==='pair'?[l+.513*o.w]:[];
    const xs=[l,...joints,r],yl=ground?b+.224:b, yj=b+(t-b)*(ground?.736:style==='service'?.576:style==='pair'?.483:.57);
    if(ground)plane(6,l,r,b,yl,D,.74,.83);
    for(let k=0;k<xs.length-1;k++){
     const v=k===0?9:(q+e.i+k)%3+9, u=k===0?10:(q+e.i+k+1)%3+9;
     const x=(xs[k]+xs[k+1])*.5;
     plane(v,xs[k],xs[k+1],yl,yj,D,tinting(e.i,q,x,yl,.10)-.13,tinting(e.i,q,x,yj,.39)-.04);
     plane(u,xs[k],xs[k+1],yj,t,D,tinting(e.i,q,x,yj,.28),tinting(e.i,q,x,t,1));
    }
    const railCuts=[l+cas,...joints,r-cas],beam=ground?.040:.028;
    for(let k=0;k<railCuts.length-1;k++){
     const l=railCuts[k]+(k?beam:0),r=railCuts[k+1]-(k<joints.length?beam:0);
     const top=yj+(style==='shortshop'&&k%2?-.026:0);
     bevel(St,l,r,top-.016,top+.034,D,ground?-.083:-.110,.012);
    }
    for(const x of joints)bevel(St,x-beam,x+beam,b+cas,t-cas,D,ground?-.078:-.104,.016);
    if(ground)for(let k=0;k<railCuts.length-1;k++){
     const l=railCuts[k]+(k?beam:0),r=railCuts[k+1]-(k<joints.length?beam:0);
     bevel(6,l,r,yl-.033,yl+.026,D,-.100,.015);
    }
    skin(4,l-.051,r+.056,b-.078,b,ground?.085:.068,.018,'weathered sloped sill');
    if(ground){
     skin(3,l-.067,r+.063,t+.022,t+.139,.065,.016,'grouped display cap');
    }else skin(3,l-.033,r+.035,t+.016,t+.105,.038,.012,'quiet upper hood');
   }
  }
  // Source wall plane only, excise exactly the authored aperture rectangles.
  // Continuous source sloping toe plus coincident original roof line.
  const xs=[...new Set([0,w,...a.flatMap(o=>[o.l,o.r])])].sort((a,b)=>a-b);
  const ys=[...new Set([PLINTH,TOP,...a.flatMap(o=>[o.b,o.t])])].sort((a,b)=>a-b);
  for(let j=1;j<xs.length;j++){
   const l=xs[j-1],r=xs[j],cx=(l+r)*.5; if(!(ys[0]>e.toe(l)&&ys[0]>e.toe(r)))throw Error('source toe crossed lower datum');
   add.quad(0,wall(l,e.toe(l)),wall(r,e.toe(r)),wall(r,ys[0]),wall(l,ys[0]));
   for(let k=1;k<ys.length;k++){
    const b=ys[k-1],t=ys[k],cy=(b+t)*.5;
    if(!a.some(o=>o.l<cx&&o.r>cx&&o.b<cy&&o.t>cy))
     add.quad(0,wall(l,b),wall(r,b),wall(r,t),wall(l,t));
   }
  }
  if(w>1.2){
   const entry=a.find(v=>v.style==='entry');
   for(const [l,r]of entry?[[.18,entry.l-.13],[entry.r+.13,w-.18]]:[[.18,w-.18]])
    skin(4,l,r,PLINTH-.077,PLINTH+.028,.042,.015,'rubbed lower cover course');
   skin(3,.111,w-.111,TOP-(crafted.has(e.i)?.184:.157),TOP-.025,crafted.has(e.i)?.070:.048,.018,'under the unchanged flat roof edge');
   if(crafted.has(e.i)){
    skin(3,.182,w-.181,3.903,4.040,.062,.020,'restrained horizontal change in hierarchy');
    skin(3,.194,w-.195,7.26,7.34,.033,.013,'lighter upper drawn stone division');
   }
   if(e.i===3||e.i===8||e.i===5){
    skin(3,.054,.171,1.55,3.777,.042,.018,'short end post');
    skin(3,w-.175,w-.050,1.56,3.778,.042,.018,'short end post');
   }
  }
 }
 const r=(i:number):SurfacePoint=>{const p=cap(i);return {p,uv:tex.roofUV(p[0],p[2])};};
 for(const [a,b,c]of S.roofTri){add.tr(1,r(a),r(b),r(c));add.tr(2,toe(a),toe(c),toe(b));}
 const mesh=new Mesh(add.geometry(),m);
 mesh.name='Ten original walls, illustrated joinery and true original cap';
 mesh.userData={sourceTile:S.owner,sourceOrdinal:S.row,exactOriginalCap:true};
 const group=new Group();
 group.name='Broadway corner · mineral-render specimen';
 group.userData={...scope,originalQ236Positions:S.selectedPosition,illustratedRecessCount:OPENINGS.length,actualOwnerClaim:false};
 group.add(mesh);
 let live=true;
 return {group,mesh,textures:bank,pads,layout:tex.layout,dispose(){
  if(!live)return;live=false;group.removeFromParent();group.clear();mesh.geometry.dispose();m.forEach(m=>m.dispose());
  for(const p of bank.keys())p.dispose();bank.clear();
 }};
}

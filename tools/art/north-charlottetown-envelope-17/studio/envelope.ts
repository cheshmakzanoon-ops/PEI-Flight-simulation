/** Original shell dimensions, finite hand-seated joinery. Never mounted in the simulation. */
import {Color,Group,Mesh,MeshStandardMaterial,Texture} from 'three';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {EDGES,FRONT,TOP,originalRoof,originalToe,publicScope,type Edge} from './envelope-core.ts';
import {formFinishedFacade} from './finished-face.ts';
import {BASE_CAP,makeSurfaceBank,type Bank} from './return-materials.ts';
import {MeshKernel,type V,type SurfacePoint,type V2} from './mesh-kernel.ts';
export const INSET=.22;
export const RETURN_MAX_OUTSET=.091;
export const FRONT_MAX_OUTSET=.115;
export type Joinery=Readonly<{side:number;x:number;width:number;b:number;t:number;profile:'paired'|'tall'|'service'}>;
// Original architectural composition, not evidence of openings from the source. This small
// sparse allocation uses deep reveals only on broad, safely supported bays; most returns stay quiet.
export const RETURN_JOINERY:readonly Joinery[]=Object.freeze([
 {side:0,x:2.4,width:1.12,b:2.08,t:3.43,profile:'tall'},
 {side:0,x:7.55,width:1.24,b:1.99,t:3.48,profile:'paired'},
 {side:0,x:15.18,width:.92,b:2.19,t:3.51,profile:'tall'},
 {side:0,x:2.4,width:1.13,b:4.96,t:6.45,profile:'tall'},
 {side:0,x:7.55,width:1.38,b:4.99,t:6.46,profile:'paired'},
 {side:0,x:11.37,width:1.19,b:5.17,t:6.43,profile:'tall'},
 {side:0,x:15.18,width:1.23,b:5.02,t:6.46,profile:'paired'},
 {side:0,x:2.4,width:1.16,b:8.05,t:9.44,profile:'tall'},
 {side:0,x:7.55,width:1.29,b:8.07,t:9.48,profile:'paired'},
 {side:0,x:11.37,width:1.04,b:8.12,t:9.44,profile:'tall'},
 {side:0,x:15.18,width:1.19,b:8.06,t:9.43,profile:'paired'},
 {side:2,x:2.08,width:.78,b:2.39,t:3.49,profile:'service'},
 {side:6,x:1.68,width:.87,b:5.34,t:6.46,profile:'service'},
 {side:7,x:2.67,width:1.05,b:2.11,t:3.48,profile:'tall'},
 {side:7,x:6.43,width:.84,b:2.35,t:3.49,profile:'service'},
 {side:7,x:2.62,width:1.20,b:5.01,t:6.44,profile:'paired'},
 {side:7,x:6.44,width:1.23,b:5.07,t:6.48,profile:'tall'},
 {side:7,x:2.58,width:1.14,b:8.12,t:9.49,profile:'tall'},
 {side:7,x:6.38,width:1.22,b:8.02,t:9.42,profile:'paired'},
 {side:9,x:2.21,width:1.34,b:2.06,t:3.56,profile:'paired'},
 {side:9,x:5.55,width:.82,b:2.42,t:3.55,profile:'service'},
 {side:9,x:2.20,width:1.32,b:5.06,t:6.53,profile:'paired'},
 {side:9,x:5.48,width:1.21,b:5.21,t:6.52,profile:'tall'},
 {side:9,x:2.21,width:1.20,b:8.11,t:9.47,profile:'paired'},
 {side:9,x:5.50,width:.96,b:8.24,t:9.42,profile:'tall'},
].map(q=>Object.freeze(q as Joinery)));
const corners=S.corners.map(c=>c.xz);
export function insidePlan(x:number,z:number){
 let w=false;
 for(let i=0,j=corners.length-1;i<corners.length;j=i++){
  const [xx,zz]=corners[i],[ax,az]=corners[j];
  if((zz>z)!==(az>z) && x<(ax-xx)*(z-zz)/(az-zz)+xx)w=!w;
 }
 return w;
}
// Entire orthogonal XZ prism, not merely an endpoint/vertex containment test.
function segmentHitsRect(p:V2,q:V2,x0:number,x1:number,y0:number,y1:number){
 let lo=0,hi=1;
 const a=[x0,y0],b=[x1,y1];
 for(let axis=0;axis<2;axis++){
  const dx=q[axis]-p[axis];
  if(dx===0){if(p[axis]<a[axis]||p[axis]>b[axis])return false;continue;}
  const t=(a[axis]-p[axis])/dx,u=(b[axis]-p[axis])/dx;
  lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
  if(lo>hi)return false;
 }
 return true;
}
export function exactPrism(e:Edge,l:number,r:number,depth:number){
 if(!Number.isFinite(depth)||l<.034||r>e.length-.034||!(r>l)||depth===0||depth< -INSET||depth>RETURN_MAX_OUTSET)return false;
 const [ox,oz]=e.out;
 const xy=(P:V2):V2=>[(P[0]-e.a[0])*oz-(P[1]-e.a[1])*ox,(P[0]-e.a[0])*ox+(P[1]-e.a[1])*oz];
 for(const q of EDGES)if(q!==e&&segmentHitsRect(xy(q.a),xy(q.b),l-3e-6,r+3e-6,Math.min(0,depth)-3e-6,Math.max(0,depth)+3e-6))return false;
 const m=e.to3((l+r)*.5,0,depth*.5);
 return insidePlan(m[0],m[2])===(depth<0);
}
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const C=(r:number,g=r,b=r):V=>[r,g,b];
type Pad=Readonly<{side:number;kind:string;x:[number,number];y:[number,number];z:[number,number]}>;
const breakEdge=new Set([0,7,9]);
const beltEdges=new Set([0,7,9]);
function assignMaps(m:MeshStandardMaterial,maps:ReturnType<typeof makeSurfaceBank>['wallMaps'],scale:number,strength:number){
 if(!maps)return;Object.assign(m,{map:maps[0],normalMap:maps[1],roughnessMap:maps[2],aoMap:maps[2],aoMapIntensity:strength});
 m.normalScale.set(scale,scale);
}
export function finishedEnvelope(maps=true){
 const front=formFinishedFacade(17,maps);if(!front)throw Error('original detached front missing');
 const e=EDGES[FRONT];
 if(!(e.length===front.width&&e.toeA===front.base[0]&&e.toeB===front.base[1]&&TOP===front.top&&e.a[0]===0&&e.a[1]===0&&e.out[1]===1))
  throw Error('original long wall datum does not exactly agree');
 const bank:Bank=new Map();
 if(front.atlas){
  const m=front.mesh.material[0],a=front.atlas;
  ([['map',a.base],['normalMap',a.normal],['roughnessMap',a.roughAO]]as const).forEach(([role,data])=>{
   const t=m[role];if(!(t instanceof Texture))throw Error('old authored front textures changed');
   bank.set(t,{data,width:a.width,height:a.height});
  });
 }
 const tex=makeSurfaceBank(bank,maps), add=new MeshKernel(),pads:Pad[]=[];
 const surface=[
  new MeshStandardMaterial({name:'Weathered stretcher-and-header brick and sandstone base on returns',color:maps?0xffffff:0x945d41,roughness:1,vertexColors:true}),
  new MeshStandardMaterial({name:'Weathered graphite membrane on the original flat cap',color:maps?0xffffff:0x4a4e4c,roughness:1,vertexColors:true}),
  new MeshStandardMaterial({name:'Hidden closure following the old toe contour',color:0x615b51,roughness:1}),
  new MeshStandardMaterial({name:'Cut sandstone pilasters, arched heads and cornice',color:0xbfac92,roughness:.79,vertexColors:true}),
  new MeshStandardMaterial({name:'Muted stone caps, foot belt and sills',color:0xb9ab90,roughness:.92,vertexColors:true}),
  new MeshStandardMaterial({name:'Quiet weathered masonry opening sides',color:0x856957,roughness:.89,vertexColors:true}),
  new MeshStandardMaterial({name:'Old ivory paint interpretation on rails',color:0xb6aa95,roughness:.78,vertexColors:true}),
  new MeshStandardMaterial({name:'Opaque slate-gray pane illustration',color:0x5f6e71,roughness:.42,metalness:0,vertexColors:true})
 ];
 assignMaps(surface[0],tex.wallMaps,.83,.54);assignMaps(surface[1],tex.roofMaps,.90,.53);
 for(const a of EDGES){
  if(a.index===FRONT)continue;
  const f=a.to3,w=a.length;
  const T=(x:number,y:number,z=0):SurfacePoint=>({p:f(x,y,z),uv:tex.wallUV(a,x,y)});
  const tint=(x:number,y:number,z:number,v:number,u?:number):SurfacePoint=>({p:f(x,y,z),c:C(v,v,u??v)});
  const plan=RETURN_JOINERY.filter(q=>q.side===a.index).map(q=>({...q,l:q.x-q.width*.5,r:q.x+q.width*.5}));
  const horizontal=(k:number,l:number,r:number,y:number,z0:number,z1:number,c0:number)=>
    add.quad(k,tint(l,y,z1,c0),tint(r,y,z1,c0),tint(r,y,z0,c0),tint(l,y,z0,c0));
  const plane=(k:number,l:number,r:number,b:number,t:number,z:number,b0=1,b1=b0)=>
    add.quad(k,tint(l,b,z,b0),tint(r,b,z,b0),tint(r,t,z,b1),tint(l,t,z,b1));
  const skin=(k:number,l:number,r:number,b:number,t:number,dep:number,bev:number,name:string)=>{
   if(pads.some(q=>q.side===a.index&&q.z[1]>0&&l<q.x[1]&&r>q.x[0]&&b<q.y[1]&&t>q.y[0]))
    throw Error('two incompatible raised trim skins touch; '+a.index+' '+name);
   if(!exactPrism(a,l,r,dep)||t>=TOP-.017||b<=Math.max(a.toe(l),a.toe(r))+.04||!(r-l>bev*2&&t-b>bev*2)||
     plan.some(q=>l<q.r&&r>q.l&&b<q.t&&t>q.b))throw Error('raised trim outside physical support; '+a.index+' '+name);
   pads.push({side:a.index,kind:name,x:[l,r],y:[b,t],z:[0,dep]});
   const A=[tint(l,b,0,.78),tint(r,b,0,.78),tint(r,t,0,.83),tint(l,t,0,.83)];
   const B=[tint(l+bev,b+bev,dep,.91),tint(r-bev,b+bev,dep,.91),tint(r-bev,t-bev,dep,.99),tint(l+bev,t-bev,dep,.99)];
   add.quad(k,B[0],B[1],B[2],B[3]);
   for(let j=0;j<4;j++){const i=(j+1)%4;add.quad(k,A[j],A[i],B[i],B[j]);}
  };
  function voussoirs(l:number,r:number,t:number){
   const x0=l-.082,x1=r+.082,span=x1-x0;
   const bottom=t+.024,drift=.131+span*.039,head=.144;
   const tb=bottom+drift+head+0.002;
   if(!exactPrism(a,x0,x1,.071)||tb>TOP-.017||
     pads.some(q=>q.side===a.index&&q.z[1]>0&&x0<q.x[1]&&x1>q.x[0]&&bottom<q.y[1]&&tb>q.y[0]))
    throw Error('arched masonry shell escaped its own bounded original wall');
   pads.push({side:a.index,kind:'jointed segmental crown relief',x:[x0,x1],y:[bottom,tb],z:[0,.071]});
   const y=(x:number)=>{const u=(x-x0)*2/span-1;return bottom+drift*(1-u*u);};
   for(let i=0;i<7;i++){
    const l=x0+i*span/7+(i?.004:0),r=x0+(i+1)*span/7-(i<6?.004:0);
    const inset=.013,front=i===3?.071:.057,lo=.010,T=i===3?head-.001:head-.019;
    const A=[tint(l,y(l),0,.79),tint(r,y(r),0,.80),tint(r,y(r)+T,0,.90),tint(l,y(l)+T,0,.91)];
    const p=l+inset,q=r-inset,v=i%2?.94:.98;
    const B=[tint(p,y(p)+lo,front,v),tint(q,y(q)+lo,front,v),tint(q,y(q)+T-lo,front,.995),tint(p,y(p)+T-lo,front,.995)];
    add.quad(3,B[0],B[1],B[2],B[3]);
    for(let c=0;c<4;c++){const n=(c+1)%4;add.quad(3,A[c],A[n],B[n],B[c]);}
   }
  }
  for(const q of plan){
   if(!exactPrism(a,q.l,q.r,-INSET)||q.b<BASE_CAP+.37||q.t>TOP-1.05||
       plan.some(p=>q!==p&&q.l<p.r&&q.r>p.l&&q.b<p.t&&q.t>p.b))throw Error('inconsistent return layout '+a.index);
   const {l,r,b,t,profile}=q,D=-INSET;
   pads.push({side:a.index,kind:'return illustration '+profile,x:[l,r],y:[b,t],z:[D,0]});
   // Four real sheltered jambs. Beads sit inside this cavity.
   add.quad(5,tint(l,b,D,.69),tint(l,t,D,.76),tint(l,t,0,1),tint(l,b,0,.92));
   add.quad(5,tint(r,b,0,.94),tint(r,t,0,1),tint(r,t,D,.80),tint(r,b,D,.69));
   add.quad(5,tint(l,t,D,.74),tint(r,t,D,.74),tint(r,t,0,.98),tint(l,t,0,.98));
   horizontal(4,l,r,b,D,0,.97);
   const recess=-.145,bead=.063,z=-.124;
   const gloss=.87+(a.index%4)*.021+(profile==='service'?-.028:0);
   plane(7,l,r,b,t,D,gloss*.72,gloss);
   // Four cover strips plus an independently inset sash. Colours act only as pigment.
   plane(3,l,l+bead,b,t,recess,.84,1);plane(3,r-bead,r,b,t,recess,.84,1);
   plane(3,l+bead,r-bead,b,b+bead,recess,.82,.96);plane(3,l+bead,r-bead,t-bead,t,recess,.90,1);
   plane(6,l+.013,l+.039,b+.065,t-.065,z,.82,1);plane(6,r-.039,r-.013,b+.065,t-.065,z,.82,1);
   const y=b+(t-b)*(profile==='service'?.61:.52),mid=(l+r)*.5;
   plane(6,l+bead,r-bead,y-.018,y+.018,-.110,.92,.99);
   if(profile==='paired'){
    plane(6,mid-.024,mid+.024,b+bead,y-.018,-.108,.84,.95);plane(6,mid-.024,mid+.024,y+.018,t-bead,-.108,.87,1);
   }
   skin(4,l-.052,r+.052,b-.066,b,.085,.014,'sloping sill front');
   // A deposited shadow line apart from the casing; no simulated facade lighting.
   if((a.index===9&&q.x<3&&t<7)||(a.index===7&&q.x<3&&t<7&&profile==='paired')||
      (a.index===0&&q.x>7&&q.x<8&&t<7))voussoirs(l,r,t);
   else skin(3,l-.041,r+.041,t+.018,t+.093,.037,.013,'small rubbed stone lintel');
  }
  // Each horizontal old face band uses only its own relevant cut lines.
  // No all-rows-by-all-columns Cartesian grid, duplicated surface or new elevation.
  add.quad(0,T(0,a.toe(0)),T(w,a.toe(w)),T(w,BASE_CAP),T(0,BASE_CAP));
  const ys=[...new Set([BASE_CAP,TOP,...plan.flatMap(q=>[q.b,q.t])])].sort((m,n)=>m-n);
  for(let k=1;k<ys.length;k++){
   const b=ys[k-1],t=ys[k],cy=(b+t)*.5,active=plan.filter(q=>cy>q.b&&cy<q.t).sort((m,n)=>m.l-n.l);
   let x=0;
   for(const q of active){add.quad(0,T(x,b),T(q.l,b),T(q.l,t),T(x,t));x=q.r;}
   add.quad(0,T(x,b),T(w,b),T(w,t),T(x,t));
  }
  // All paint bands are under the immutable flat top. The short corner pieces
  // stop at deliberate local joint gaps, not speculative roof extensions.
  const end=.094,max=w-end;
  const h0=TOP-(breakEdge.has(a.index)?.192:.178),h1=TOP-.045;
  skin(3,end,max,h0,h1,breakEdge.has(a.index)?.049:.036,.021,'short eave/fascia');
  if(breakEdge.has(a.index)){
   const left=a.index!==9;
   const l=left?.057:w-.203,r=left?.203:w-.057;
   // Thin, independent quoin courses, each in the same real support plane.
   for(let c=0;c<18;c++){
    const y=BASE_CAP+.049+c*.510,top=Math.min(h0-.032,y+.446);
    if(top-y<.170)continue;
    const d=c%2===0?.099:0;
    skin(3,left?l:l-d,left?r+d:r,y,top,.053+(c%2)*.008,.019,'sandstone quoin '+c);
   }
  }
  if(w>3.3){
   const low=BASE_CAP-.113;
   skin(4,.217,w-.217,low,BASE_CAP-.004,.050,.017,'shallow stone cover course');
  }
  if(beltEdges.has(a.index))for(const [i,y]of [4.184,7.201].entries())
   skin(4,.356,w-.356,y-.049,y+.061,i?.035:.048,.016,'masonry string course '+(i+1));
  if(breakEdge.has(a.index))skin(3,.185,w-.185,h0-.168,h0-.069,.047,.018,'lower cornice bed');
 }
 // Seal the raised face strip at its two existing outboard ends; both are clear of the source footprint.
 const base0=BASE_CAP-.13,W=front.width;
 if(insidePlan(.001,.050)||insidePlan(W-.001,.050))throw Error('unexpected adjoining front wing');
 add.quad(4,[0,base0,0],[0,base0,.07],[0,BASE_CAP,.07],[0,BASE_CAP,0]);
 add.quad(4,[W,base0,.07],[W,base0,0],[W,BASE_CAP,0],[W,BASE_CAP,.07]);
 // The original roof and the unseen bottom closure include no new plan vertices.
 const R=(index:number):SurfacePoint=>{const p=originalRoof(index);return {p,uv:tex.roofUV(p[0],p[2])};};
 for(const [i,j,k]of S.roofTriangles){add.tr(1,R(i),R(j),R(k));add.tr(2,originalToe(i),originalToe(k),originalToe(j));}
 const body=new Mesh(add.geometry(),surface);body.name='Ten-wall shell · brick returns, flat roof and true toe closure';
 body.userData={roofTriangleCount:8,originalToeRing:true,worldAnchor:false,sourcePlanM2:S.preservedPlanAreaM2};
 front.mesh.name='Exact inherited brick façade with its twenty-seven physical recesses';front.mesh.userData={...front.mesh.userData,
  noPlacement:true,originalPhysicalSpecimen:true,actualMeasuredOpenings:false};
 const group=new Group();group.name='Fired brick whole envelope · detached specimen 17';group.add(body,front.mesh);
 group.userData={...publicScope,originalSourcePosition:S.archivePosition,exactExistingFront:true,retainedExistingRecessM:INSET,
  newSideWindowCount:RETURN_JOINERY.length,illustrativeReturnFinish:true,virtualPlanAreaM2:S.preservedPlanAreaM2};
 const dispose=()=>{
  group.removeFromParent();body.removeFromParent();body.geometry.dispose();surface.forEach(m=>m.dispose());
  [...(tex.wallMaps??[]),...(tex.roofMaps??[])].forEach(t=>t.dispose());front.dispose();
 };
 return {group,body,front,textures:bank,pads,layout:tex.layout,dispose};
}

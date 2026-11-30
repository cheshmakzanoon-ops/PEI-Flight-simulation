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
 {side:0,x:2.44,width:1.14,b:2.10,t:3.47,profile:'tall'},
 {side:0,x:6.39,width:.89,b:4.97,t:6.11,profile:'tall'},
 {side:6,x:2.22,width:.75,b:2.59,t:3.53,profile:'service'},
 {side:7,x:2.86,width:1.11,b:2.04,t:3.57,profile:'tall'},
 {side:7,x:2.70,width:1.04,b:4.96,t:6.24,profile:'tall'},
 {side:9,x:2.42,width:.87,b:5.13,t:6.20,profile:'service'},
 {side:11,x:2.17,width:1.34,b:2.00,t:3.48,profile:'paired'},
 {side:11,x:2.17,width:1.23,b:4.88,t:6.30,profile:'paired'},
 {side:11,x:5.88,width:.65,b:2.64,t:3.54,profile:'service'},
 {side:12,x:4.51,width:1.53,b:2.03,t:3.55,profile:'paired'},
 {side:12,x:4.51,width:1.42,b:4.88,t:6.19,profile:'paired'},
 {side:15,x:2.46,width:1.08,b:2.02,t:3.48,profile:'tall'},
 {side:15,x:2.46,width:1.02,b:4.89,t:6.21,profile:'tall'},
 {side:15,x:5.72,width:1.27,b:4.84,t:6.25,profile:'paired'},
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
const breakEdge=new Set([0,6,7,8,9,11,12,13,15]);
const beltEdges=new Set([7,11,12,15]);
function assignMaps(m:MeshStandardMaterial,maps:ReturnType<typeof makeSurfaceBank>['wallMaps'],scale:number,strength:number){
 if(!maps)return;Object.assign(m,{map:maps[0],normalMap:maps[1],roughnessMap:maps[2],aoMap:maps[2],aoMapIntensity:strength});
 m.normalScale.set(scale,scale);
}
export function finishedEnvelope(maps=true){
 const front=formFinishedFacade(73,maps);if(!front)throw Error('original detached front missing');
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
  new MeshStandardMaterial({name:'Weatherboards and stone support on returned volumes',color:maps?0xffffff:0x829185,roughness:1,vertexColors:true}),
  new MeshStandardMaterial({name:'Weathered graphite membrane on the original flat cap',color:maps?0xffffff:0x4a4e4c,roughness:1,vertexColors:true}),
  new MeshStandardMaterial({name:'Hidden closure following the old toe contour',color:0x615b51,roughness:1}),
  new MeshStandardMaterial({name:'Weathered painted timber corner boards and fascia',color:0xb7b09b,roughness:.79,vertexColors:true}),
  new MeshStandardMaterial({name:'Quiet stone caps, foot belt and sills',color:0xa09b88,roughness:.92,vertexColors:true}),
  new MeshStandardMaterial({name:'Shadowed joinery and return jambs',color:0x8c8979,roughness:.89,vertexColors:true}),
  new MeshStandardMaterial({name:'Rubbed sash and stop beads',color:0xbab5a5,roughness:.78,vertexColors:true}),
  new MeshStandardMaterial({name:'Opaque dim cool-gray pane illustration',color:0x667476,roughness:.42,metalness:0,vertexColors:true})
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
   skin(3,l-.041,r+.041,t+.018,t+.093,.037,.013,'painted cap head');
  }
  // Exact support plane, simultaneously partitioned at all authored edge apertures.
  const xs=[...new Set([0,w,...plan.flatMap(q=>[q.l,q.r])])].sort((m,n)=>m-n);
  const ys=[...new Set([BASE_CAP,TOP,...plan.flatMap(q=>[q.b,q.t])])].sort((m,n)=>m-n);
  for(let j=1;j<xs.length;j++){
   const l=xs[j-1],r=xs[j],cx=(l+r)*.5;
   add.quad(0,T(l,a.toe(l)),T(r,a.toe(r)),T(r,BASE_CAP),T(l,BASE_CAP));
   for(let k=1;k<ys.length;k++){
    const b=ys[k-1],t=ys[k],cy=(b+t)*.5;
    if(!plan.some(q=>cx>q.l&&cx<q.r&&cy>q.b&&cy<q.t))add.quad(0,T(l,b),T(r,b),T(r,t),T(l,t));
   }
  }
  // All paint bands are under the immutable flat top. The short corner pieces
  // stop at deliberate local joint gaps, not speculative roof extensions.
  const end=.094,max=w-end;
  const h0=TOP-(breakEdge.has(a.index)?.192:.178),h1=TOP-.045;
  skin(3,end,max,h0,h1,breakEdge.has(a.index)?.049:.036,.021,'short eave/fascia');
  if(breakEdge.has(a.index)){
   const left=a.index===0||a.index===6||a.index===8||a.index===11||a.index===13||a.index===15;
   const l=left?.057:w-.203,r=left?.203:w-.057;
   skin(3,l,r,BASE_CAP+.024,h0-.019,.058,.019,'outer painted corner board');
  }
  if(w>3.3){
   const low=a.index===13||a.index===15?BASE_CAP-.094:BASE_CAP-.113;
   skin(4,.217,w-.217,low,BASE_CAP-.004,.050,.017,'shallow stone cover course');
  }
  if(beltEdges.has(a.index))skin(3,.247,w-.247,4.152,4.227,.031,.013,'recessed division between illustrative storeys');
 }
 // One thin left end of the inherited raised plinth was open in isolation.
 // Close its exposed end exactly at its old shape; the right one is already
 // screened by an original re-entrant return and adding a panel there would cross it.
 const base0=BASE_CAP-.13;
 add.quad(4,[0,base0,0],[0,base0,.07],[0,BASE_CAP,.07],[0,BASE_CAP,0]);
 // The original roof and the unseen bottom closure include no new plan vertices.
 const R=(index:number):SurfacePoint=>{const p=originalRoof(index);return {p,uv:tex.roofUV(p[0],p[2])};};
 for(const [i,j,k]of S.roofTriangles){add.tr(1,R(i),R(j),R(k));add.tr(2,originalToe(i),originalToe(k),originalToe(j));}
 const body=new Mesh(add.geometry(),surface);body.name='Sixteen-edge shell · finished returns, flat roof and underside';
 body.userData={roofTriangleCount:14,originalToeRing:true,worldAnchor:false,sourcePlanM2:S.preservedPlanAreaM2};
 front.mesh.name='Exact inherited sage façade with its twelve physical recesses';front.mesh.userData={...front.mesh.userData,
  noPlacement:true,originalPhysicalSpecimen:true,actualMeasuredOpenings:false};
 const group=new Group();group.name='Sage weatherboard whole envelope · detached specimen 73';group.add(body,front.mesh);
 group.userData={...publicScope,originalSourcePosition:S.archivePosition,exactExistingFront:true,retainedExistingRecessM:INSET,
  newSideWindowCount:RETURN_JOINERY.length,illustrativeReturnFinish:true,virtualPlanAreaM2:S.preservedPlanAreaM2};
 const dispose=()=>{
  group.removeFromParent();body.removeFromParent();body.geometry.dispose();surface.forEach(m=>m.dispose());
  [...(tex.wallMaps??[]),...(tex.roofMaps??[])].forEach(t=>t.dispose());front.dispose();
 };
 return {group,body,front,textures:bank,pads,layout:tex.layout,dispose};
}

/** A compact wood envelope, not a property reconstruction. The signed gable is left alone. */
import {Group,Mesh,MeshStandardMaterial,Texture} from 'three';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {EDGES,FRONT,EAVE,capPoint,toePoint,ROOF_SLOPES,GABLE_INFILL,from3,gableSide,gableOf,publicScope,type Edge} from './envelope-core.ts';
import {fittedCedarFront} from './fit-front.ts';
import {BASE_CAP,makeSurfaceBank,type Bank} from './return-materials.ts';
import {MeshKernel,type V,type SurfacePoint,type V2} from './mesh-kernel.ts';

export const INSET=.22;
export const RETURN_MAX_OUTSET=.081;
export const FRONT_MAX_OUTSET=.115;
export type Joinery=Readonly<{side:number;x:number;width:number;b:number;t:number;profile:'paired'|'tall'|'utility'|'entry'}>;
// Intentional unequal groupings, quiet narrow light, and a real inset side-entry study.
// These are not stock opening coordinates, current dwelling/use or surveyed fit claims.
export const RETURN_JOINERY:readonly Joinery[]=Object.freeze([
 {side:1,x:2.66,width:.79,b:1.48,t:2.77,profile:'tall'},
 {side:1,x:5.96,width:1.04,b:.109,t:2.34,profile:'entry'},
 {side:1,x:9.88,width:1.94,b:1.34,t:2.73,profile:'paired'},
 {side:2,x:2.96,width:.75,b:1.67,t:2.67,profile:'utility'},
 {side:2,x:8.45,width:1.71,b:1.47,t:2.87,profile:'paired'},
 {side:2,x:12.71,width:.82,b:1.32,t:2.53,profile:'tall'},
 {side:3,x:3.84,width:1.18,b:1.31,t:2.70,profile:'tall'},
 {side:3,x:9.48,width:.66,b:1.82,t:2.69,profile:'utility'},
].map(q=>Object.freeze(q as Joinery)));
type Pad=Readonly<{side:number;kind:string;support:'wall'|'gable';x:V2;y:V2;z:V2;
 exactFace?:Readonly<[V2,V2,V2,V2]>}>;
const plan=S.corners.map(c=>c.xz);
export function insidePlan(x:number,z:number){
 let w=false;
 for(let i=0,j=plan.length-1;i<plan.length;j=i++){
  const [xx,zz]=plan[i],[ax,az]=plan[j];
  if((zz>z)!==(az>z)&&x<(ax-xx)*(z-zz)/(az-zz)+xx)w=!w;
 }
 return w;
}
function segmentHitsRect(p:V2,q:V2,x0:number,x1:number,z0:number,z1:number){
 let lo=0,hi=1;
 const a=[x0,z0],b=[x1,z1];
 for(let axis=0;axis<2;axis++){
  const dx=q[axis]-p[axis];
  if(dx===0){if(p[axis]<a[axis]||p[axis]>b[axis])return false;continue;}
  const t=(a[axis]-p[axis])/dx,u=(b[axis]-p[axis])/dx;
  lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
  if(lo>hi)return false;
 }
 return true;
}
/** Whole closed plan prism, with exterior/inside membership and other source-edge rejection. */
export function exactPrism(e:Edge,l:number,r:number,d:number){
 if(!Number.isFinite(d)||l<.040||r>e.length-.040||!(r>l)||d===0||d< -INSET||d>RETURN_MAX_OUTSET)return false;
 const xy=([x,z]:V2):V2=>{const p=from3(e,[x,0,z]);return [p[0],p[2]];};
 const p=2.9e-6;
 for(const q of EDGES)if(q!==e&&segmentHitsRect(xy(q.a),xy(q.b),l-p,r+p,Math.min(0,d)-p,Math.max(0,d)+p))return false;
 const m=e.to3((l+r)*.5,0,d*.5);
 return insidePlan(m[0],m[2])===(d<0);
}
function assignMaps(m:MeshStandardMaterial,maps:ReturnType<typeof makeSurfaceBank>['wallMaps'],scale:number,strength:number){
 if(!maps)return;
 Object.assign(m,{map:maps[0],normalMap:maps[1],roughnessMap:maps[2],aoMap:maps[2],aoMapIntensity:strength});
 m.normalScale.set(scale,scale);
}
const V3=(r:number,g=r,b=r):V=>[r,g,b];
const overlap=(p:V2,q:V2)=>p[0]<q[1]-1e-10&&q[0]<p[1]-1e-10;
const ring=(l:number,r:number,b:number,t:number):[V2,V2,V2,V2]=>[[l,b],[r,b],[r,t],[l,t]];
const bounds=(n:ReadonlyArray<number>):V2=>[Math.min(...n),Math.max(...n)];

export function finishedEnvelope(maps=true){
 const front=fittedCedarFront(maps);
 if(!front)throw Error('original detached cedar front missing');
 const q=EDGES[FRONT];
 if(!(q.length===front.width&&q.toeA===front.base[0]&&q.toeB===front.base[1]&&EAVE===front.top&&q.a[0]===0&&q.a[1]===0&&q.out[1]===1))
  throw Error('original wall datum disagrees with retained cedar front');
 const bank:Bank=new Map();
 if(front.atlas){
  const m=front.mesh.material[0],a=front.atlas;
  ([['map',a.base],['normalMap',a.normal],['roughnessMap',a.roughAO]]as const).forEach(([role,data])=>{
   const t=m[role];if(!(t instanceof Texture))throw Error('old front texture custody changed');
   bank.set(t,{data,width:a.width,height:a.height});
  });
 }
 const tex=makeSurfaceBank(bank,maps),add=new MeshKernel(),pads:Pad[]=[];
 const surface=[
  new MeshStandardMaterial({name:'Slate-blue cedar and muted rubble on original returns and gable faces',color:maps?0xffffff:0x718da0,roughness:1,vertexColors:true}),
  new MeshStandardMaterial({name:'Matte worn olive graphite along the original gable',color:maps?0xffffff:0x45504a,roughness:1,vertexColors:true}),
  new MeshStandardMaterial({name:'Unmeasured underside closure at exact original toe',color:0x5f5d51,roughness:1}),
  new MeshStandardMaterial({name:'Rubbed ivory wood cover strips, chamfered heads and rake boards',color:0xcbbda3,roughness:.82,vertexColors:true}),
  new MeshStandardMaterial({name:'Rounded sill edge and muted painted footing',color:0x9ba7a3,roughness:.91,vertexColors:true}),
  new MeshStandardMaterial({name:'Inward return surfaces in painted timber',color:0x8d9290,roughness:.89,vertexColors:true}),
  new MeshStandardMaterial({name:'Weathered sash, meeting rails and stops',color:0xb9b4a3,roughness:.83,vertexColors:true}),
  new MeshStandardMaterial({name:'Opaque subdued gray-green pane illustration',color:0x647d87,roughness:.47,vertexColors:true}),
  new MeshStandardMaterial({name:'Painted dusky green recessed panel door',color:0x697658,roughness:.79,vertexColors:true}),
  new MeshStandardMaterial({name:'Fine matte vent and inset cedar detail',color:0x566165,roughness:.92,vertexColors:true}),
  new MeshStandardMaterial({name:'Darkened small iron fitting on the study door',color:0x645d4c,roughness:.72,vertexColors:true})
 ];
 assignMaps(surface[0],tex.wallMaps,.87,.53);assignMaps(surface[1],tex.roofMaps,.80,.49);
 const bodyGroups=[];
 for(const e of EDGES){
  if(e.index===FRONT)continue;
  const f=e.to3,w=e.length;
  const T=(x:number,y:number):SurfacePoint=>({p:f(x,y),uv:tex.wallUV(e,x,y)});
  const tint=(x:number,y:number,d:number,v:number):SurfacePoint=>({p:f(x,y,d),c:V3(v,.996*v,.990*v)});
  const arr=RETURN_JOINERY.filter(q=>q.side===e.index).map(q=>({...q,l:q.x-q.width*.5,r:q.x+q.width*.5}));
  const rim=(k:number,l:number,r:number,y:number,z0:number,z1:number,c:number)=>
   add.quad(k,tint(l,y,z1,c),tint(r,y,z1,c),tint(r,y,z0,c),tint(l,y,z0,c));
  const plane=(k:number,l:number,r:number,b:number,t:number,z:number,a=.94,c=a)=>
   add.quad(k,tint(l,b,z,a),tint(r,b,z,a),tint(r,t,z,c),tint(l,t,z,c));
  const bevel=(k:number,l:number,r:number,b:number,t:number,z0:number,z1:number,s:number,a=.79,c=.99)=>{
   if(!(r-l>2*s&&t-b>2*s&&z1>z0))throw Error('zero or crossing bevel');
   const A=ring(l,r,b,t).map(([x,y])=>tint(x,y,z0,a)),B=ring(l+s,r-s,b+s,t-s).map(([x,y])=>tint(x,y,z1,c));
   add.quad(k,B[0],B[1],B[2],B[3]);
   for(let j=0;j<4;j++){const n=(j+1)%4;add.quad(k,A[j],A[n],B[n],B[j]);}
  };
  const skin=(k:number,l:number,r:number,b:number,t:number,d:number,s:number,kind:string)=>{
   const x:V2=[l,r],y:V2=[b,t];
   if(!exactPrism(e,l,r,d)||t>=EAVE-.015||b<=Math.max(e.toe(l),e.toe(r))+.032||
    arr.some(p=>overlap(x,[p.l,p.r])&&overlap(y,[p.b,p.t]))||
    pads.some(p=>p.side===e.index&&p.support==='wall'&&p.z[1]>0&&overlap(x,p.x)&&overlap(y,p.y)))
     throw Error('outward part escaped its old wall or crossed another part; '+e.index+' '+kind);
   pads.push({side:e.index,kind,support:'wall',x,y,z:[0,d]});
   bevel(k,l,r,b,t,0,d,s);
  };
  for(const o of arr){
   const {l,r,b,t,profile}=o,D=-INSET;
   if(!exactPrism(e,l,r,D)||b<=Math.max(e.toe(l),e.toe(r))+.04||t>=EAVE-.76||
      arr.some(p=>p!==o&&overlap([p.l,p.r],[l,r])&&overlap([p.b,p.t],[b,t])))throw Error('return opening escapes old face '+e.index);
   pads.push({side:e.index,kind:'recess '+profile,support:'wall',x:[l,r],y:[b,t],z:[D,0]});
   // No skin spans the void except the receded physical backing.
   add.quad(5,tint(l,b,D,.74),tint(l,t,D,.78),tint(l,t,0,.99),tint(l,b,0,.90));
   add.quad(5,tint(r,b,0,.90),tint(r,t,0,.99),tint(r,t,D,.78),tint(r,b,D,.74));
   add.quad(5,tint(l,t,D,.73),tint(r,t,D,.73),tint(r,t,0,.95),tint(l,t,0,.95));
   rim(4,l,r,b,D,0,.88);
   const bead=profile==='entry'?.087:.066,stop=-.132;
   // Four bevelled covers end at actual jambs; none are white projected lines.
   bevel(3,l,l+bead,b,t,D,stop,.014);
   bevel(3,r-bead,r,b,t,D,stop,.014);
   bevel(3,l+bead,r-bead,t-bead,t,D,stop,.014);
   if(profile!=='entry')bevel(3,l+bead,r-bead,b,b+bead,D,stop,.014);
   if(profile==='entry'){
    plane(8,l,r,b,t,D,.76,.95);
    const i=l+bead+.104,end=r-bead-.101;
    bevel(8,i,end,b+.212,b+.875,D,-.181,.034,.69,.85);
    // Twin tall fielded panels are physically shaped, joinery rather than window stamps.
    const sep=(i+end)*.5;
    bevel(8,i,sep-.027,b+1.045,t-.271,D,-.168,.027,.74,.93);
    bevel(8,sep+.027,end,b+1.045,t-.271,D,-.169,.027,.74,.91);
    bevel(10,r-bead-.079,r-bead-.038,b+1.00,b+1.17,D,-.159,.010,.64,.88);
    skin(4,l-.034,r+.033,b-.041,b,.072,.011,'low entry threshold (no step)');
    skin(3,l-.062,r+.060,t+.026,t+.154,.052,.019,'sheltered door head');
   }else{
    const mid=(l+r)*.5,y=b+(t-b)*(profile==='paired'?.53:profile==='tall'?.61:.65);
    const shade=e.index===2?.88:o.x>8?.96:.91;
    plane(7,l,r,b,t,D,.73*shade,shade);
    if(profile==='paired'){
     const a=mid-.043,c=mid+.043;
     bevel(6,a,c,b+bead,t-bead,D,-.110,.017,.85,.96);
     bevel(6,l+bead,a,y-.023,y+.021,D,-.114,.012,.83,.93);
     bevel(6,c,r-bead,y-.049,y-.004,D,-.114,.012,.85,.96);
    }else if(profile==='tall'){
     bevel(6,l+bead,r-bead,y-.023,y+.015,D,-.110,.011,.86,.95);
    }
    skin(4,l-.064,r+.063,b-.080,b,.079,.015,'old-style slanted sill');
    skin(3,l-.043,r+.040,t+.020,t+.085,.039,.014,'short painted drip head');
   }
  }
  const xs=[...new Set([0,w,...arr.flatMap(o=>[o.l,o.r])])].sort((a,b)=>a-b);
  const ys=[...new Set([BASE_CAP,EAVE,...arr.flatMap(o=>[o.b,o.t])])].sort((a,b)=>a-b);
  for(let j=1;j<xs.length;j++){
   const l=xs[j-1],r=xs[j],cx=(l+r)*.5;
   if(!(e.toe(l)<ys[0]&&e.toe(r)<ys[0]))throw Error('old toe ramp escaped lower opening reserve');
   add.quad(0,T(l,e.toe(l)),T(r,e.toe(r)),T(r,ys[0]),T(l,ys[0]));
   for(let k=1;k<ys.length;k++){
    const b=ys[k-1],t=ys[k],cy=(b+t)*.5;
    if(!arr.some(o=>cx>o.l&&cx<o.r&&cy>o.b&&cy<o.t))
     add.quad(0,T(l,b),T(r,b),T(r,t),T(l,t));
   }
  }
  // Quiet seating only: plinth trim is broken at the real cut, never over a door.
  const entry=arr.find(o=>o.profile==='entry');
  const intervals:V2[]=entry?[[.25,entry.l-.17],[entry.r+.17,w-.25]]:[[.25,w-.25]];
  for(const [l,r]of intervals)skin(4,l,r,BASE_CAP-.121,BASE_CAP-.022,.044,.014,'muted base cover course');
  skin(3,.075,.217,BASE_CAP+.014,EAVE-.199,.041,.013,'short corner board L');
  skin(3,w-.217,w-.075,BASE_CAP+.014,EAVE-.199,.045,.014,'short corner board R');
  if(!gableSide(e.index))skin(3,.164,w-.164,EAVE-.171,EAVE-.034,.054,.018,'shallow eave board under actual roof');
  bodyGroups.push({side:e.index,openingCount:arr.length});
 }
 // True original six-facet upper shell. The wall atlas uses actual slope rims
 // without replacing or stretching either of the signed gable cap triangles.
 for(const [i,t] of GABLE_INFILL.entries()){
  const g=gableOf(EDGES[i===0?1:3]);
  const T=(id:number):SurfacePoint=>{const p=capPoint(id),[x,y]=from3(g.e,p);return {p,uv:tex.wallUV(g.e,x,y)};};
  add.tr(0,T(t[0]),T(t[1]),T(t[2]));
  const edge=g.e.index,base=EAVE,center=g.mid+(i===0?-.18:.19);
  function gableTrim(k:number,A:readonly[V2,V2,V2,V2],depth:number,name:string,z0=0){
   const x=bounds(A.map(a=>a[0])),y=bounds(A.map(a=>a[1]));
   if(!exactPrism(g.e,x[0],x[1],depth)||!(depth>z0&&z0>=0)||A.some(p=>p[1]<=base+.052||p[1]>=g.ceiling(p[0])-.078))
    throw Error('ornament attempted to alter source gable silhouette');
   pads.push({side:edge,support:'gable',kind:name,x,y,z:[z0,depth],exactFace:A});
   const at=([x,y]:V2,z:number,t:number)=>({p:g.point(x,y,z),c:V3(t,.998*t,.99*t)});
   const C=A.map(p=>at(p,z0,.81)),D=A.map(p=>at(p,depth,.98));
   add.quad(k,D[0],D[1],D[2],D[3]);
   for(let j=0;j<4;j++){const n=(j+1)%4;add.quad(k,C[j],C[n],D[n],D[j]);}
  }
  // They are slender original rake-face accents laid *below* each source rake.
  for(const [l,r]of [[.78,g.mid-.15],[g.mid+.15,g.e.length-.78]]as const){
   const a=g.ceiling(l)-.106,b=g.ceiling(r)-.106;
   gableTrim(3,[[l,a-.135],[r,b-.135],[r,b],[l,a]],.041,'rake trim below original slope line');
  }
  // One small deliberately unmeasured timber louver, not a punched attic hole.
  const l=center-.242,r=center+.242,lo=base+.579,hi=lo+.585;
  gableTrim(9,ring(l,r,lo,hi),.034,'dark wooden vent backing');
  for(const [n,s]of [[0,l],[1,r-.048]]as const)gableTrim(3,ring(s,s+.048,lo,hi),.058,'vent side stop '+n,.034);
  for(let s=0;s<5;s++){
   const y=lo+.077+s*.095;
   gableTrim(9,ring(l+.054,r-.054,y,y+.029),.061,'inset vent lath '+s,.034);
  }
 }
 // Both exposed end slips are inside the *existing* outward plinth face.
 const base0=BASE_CAP-.13,W=front.width;
 if(insidePlan(.001,.05)||insidePlan(W-.001,.05))throw Error('source return crosses old front plinth');
 add.quad(4,[0,base0,0],[0,base0,.07],[0,BASE_CAP,.07],[0,BASE_CAP,0]);
 add.quad(4,[W,base0,.07],[W,base0,0],[W,BASE_CAP,0],[W,BASE_CAP,.07]);
 const R=(id:number):SurfacePoint=>{const p=capPoint(id);return {p,uv:tex.roofUV(p[0],p[2])};};
 for(const [i,j,k]of ROOF_SLOPES)add.tr(1,R(i),R(j),R(k));
 for(const [i,j,k]of S.bottomClosureTri)add.tr(2,toePoint(i),toePoint(j),toePoint(k));
 const body=new Mesh(add.geometry(),surface);body.name='Cedar returns, exact signed gable and original stepped toe';
 body.userData={roofSlopes:4,originalGableFaces:2,originalToeRing:true,worldAnchor:false,sourcePlanM2:S.preservedPlanAreaM2};
 front.mesh.name='Prior authored cedar face seated by one lateral mirror';
 front.mesh.userData={...front.mesh.userData,notInPlayer:true,noPlacement:true,existingFaceShapePreservedByReflection:true,actualMeasuredOpenings:false};
 const group=new Group();group.name='Painted cedar whole envelope · detached specimen 177';group.add(body,front.mesh);
 group.userData={...publicScope,originalSourcePosition:S.archivePosition,exactInheritedFrontShape:true,retainedExistingRecessM:INSET,priorCedarPanelTransformed:'one local lateral mirror',
  newReturnWindowCount:7,illustrativeEntryCount:1,illustrativeFinish:true,virtualPlanAreaM2:S.preservedPlanAreaM2};
 let done=false;
 const dispose=()=>{if(done)return;done=true;group.removeFromParent();body.removeFromParent();body.geometry.dispose();
  surface.forEach(m=>m.dispose());[...(tex.wallMaps??[]),...(tex.roofMaps??[])].forEach(t=>t.dispose());front.dispose();};
 return {group,body,front,textures:bank,pads,layout:tex.layout,bodyGroups,dispose};
}

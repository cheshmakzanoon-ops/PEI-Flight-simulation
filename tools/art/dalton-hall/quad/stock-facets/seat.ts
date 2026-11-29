import * as T from 'three';

export type XZ = readonly [x:number,z:number];
export type XYZ = readonly [x:number,y:number,z:number];
export type Tri<Q> = readonly [Q,Q,Q];
export type Floor = { face:number; points:Tri<XYZ> };
export type Plan = { face:number; points:Tri<XZ> };
export type Box = readonly [x0:number,z0:number,x1:number,z1:number];
export type Seat = { position:Float32Array; normal:Float32Array; receiverFace:Uint16Array; pathFace:Uint16Array };

export const LIFT = .033;  // Render separation from the old submitted plane; NOT height or contact.
const A_EPS = 1e-12;

export const signed = (a:XZ,b:XZ,c:XZ) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export const bounds = (q:readonly XZ[]):Box => [Math.min(...q.map(x=>x[0])),Math.min(...q.map(x=>x[1])),
 Math.max(...q.map(x=>x[0])),Math.max(...q.map(x=>x[1]))];
export const boxBetween = (p:Box,q:Box) => Math.hypot(Math.max(0,p[0]-q[2],q[0]-p[2]),Math.max(0,p[1]-q[3],q[1]-p[3]));
export const xz = ([x,,z]:XYZ):XZ => [x,z];
export const polygonArea = (q:readonly XZ[]) => q.slice(1,-1).reduce((s,b,i)=>s+signed(q[0],b,q[i+2])*.5,0);
function ccw(t:Tri<XZ>):Tri<XZ>{
 const a=signed(...t);
 if(!Number.isFinite(a)||Math.abs(a)<=A_EPS)throw Error('degenerate or invalid source triangle');
 return a>0?t:[t[0],t[2],t[1]];
}
const pointBetween = (a:XZ,b:XZ,t:number):XZ => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function unique(q:XZ[]){
 return q.filter((b,i)=>{const a=q[(i+q.length-1)%q.length];return b[0]!==a[0]||b[1]!==a[1]});
}
export function clipConvex(subject:readonly XZ[],boundary:Tri<XZ>):XZ[]{
 const edge=ccw(boundary);let q=subject.slice();
 for(let k=0;k<3&&q.length;k++){
  const a=edge[k],b=edge[(k+1)%3],n:XZ[]=[];
  for(let i=0;i<q.length;i++){
   const u=q[i],v=q[(i+1)%q.length],du=signed(a,b,u),dv=signed(a,b,v);
   if(du>=0)n.push(u);
   if((du<0&&dv>0)||(du>0&&dv<0))n.push(pointBetween(u,v,du/(du-dv)));
  }
  q=unique(n);
 }
 return q;
}
export function plane(t:Tri<XYZ>){
 const [a,b,c]=t;const x0=xz(a),x1=xz(b),x2=xz(c),den=signed(x0,x1,x2);
 if(!Number.isFinite(den)||Math.abs(den)<=A_EPS||!t.flat().every(Number.isFinite))throw Error('invalid exact receiver face');
 const dx=((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]))/den;
 const dz=((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/den;
 return {y:(x:number,z:number)=>a[1]+dx*(x-a[0])+dz*(z-a[2]),dx,dz};
}

/** Each vertex is solved again at recorded local Float32 XZ; geometry never forges an old source stamp. */
export function seatPath(plan:readonly Plan[],ground:readonly Floor[]){
 if(!plan.length||!ground.length||plan.length>4096||ground.length>25088)throw Error('invalid bounded path data');
 for(const rows of [plan,ground])if(new Set(rows.map(q=>q.face)).size!==rows.length||
  !rows.every(q=>Number.isInteger(q.face)&&q.face>=0&&q.face<=65535))throw Error('bad original face IDs');
 const out:number[]=[],norm:number[]=[],receiverFace:number[]=[],pathFace:number[]=[];
 const prepared=ground.map(q=>{const t=ccw(q.points.map(xz) as unknown as Tri<XZ>);return {...q,t,box:bounds(t),p:plane(q.points)};});
 let sourceArea=0,clipArea=0,minLift=Infinity,maxLift=-Infinity,
  maxPointFacetLeak=0,maxSlope=0,smallestTri=Infinity,maxAuthoredPlanLoss=0;
 const areaBySource:number[]=[],support=new Set<number>();
 for(const poly of plan){
  const orig=ccw(poly.points),box=bounds(orig),a=polygonArea(orig);let covered=0;
  sourceArea+=a;
  for(const face of prepared){
   if(boxBetween(box,face.box)>0)continue;
   const clipped=clipConvex(orig,face.t),area=polygonArea(clipped);
   if(area<=A_EPS)continue;
   covered+=area;clipArea+=area;
   const p=face.p,slope=Math.hypot(p.dx,p.dz),L=Math.hypot(slope,1);
   const normal=[-p.dx/L,1/L,-p.dz/L];
   for(let i=1;i+1<clipped.length;i++){
    const xy=[clipped[0],clipped[i],clipped[i+1]].map(q=>q.map(Math.fround) as unknown as XZ);
    const [a,b,c]=xy,pa=signed(a,b,c);
    if(Math.abs(pa)<=A_EPS)continue;
    for(const [x,z] of (pa>0?[a,c,b]:[a,b,c])){
     const y=Math.fround(p.y(x,z)+LIFT),gap=y-p.y(x,z);
     if(!Number.isFinite(y))throw Error('nonfinite output');
     out.push(x,y,z);norm.push(...normal);minLift=Math.min(minLift,gap);maxLift=Math.max(maxLift,gap);
     for(let e=0;e<3;e++){
      const u=face.t[e],v=face.t[(e+1)%3];
      maxPointFacetLeak=Math.max(maxPointFacetLeak,-signed(u,v,[x,z])/Math.hypot(v[0]-u[0],v[1]-u[1]));
     }
    }
    smallestTri=Math.min(smallestTri,Math.abs(pa)*.5);
    maxSlope=Math.max(maxSlope,slope);support.add(face.face);
    receiverFace.push(face.face);pathFace.push(poly.face);
   }
  }
  // A separate fixed independently decoded terrain lattice makes positive hole+overlap cancellation impossible.
  // Arbitrary/missing/malformed owner inputs never produce an official stage.
  if(Math.abs(a-covered)>Math.max(1e-9,a*1e-8))throw Error('incomplete or overlapping original receiver facets');
  areaBySource.push(covered);maxAuthoredPlanLoss=Math.max(maxAuthoredPlanLoss,Math.abs(a-covered));
 }
 if(!out.length||receiverFace.length>4096||maxPointFacetLeak>8e-6||Math.max(Math.abs(minLift-LIFT),Math.abs(maxLift-LIFT))>5e-6)
  throw Error('typed outward or vertical error exceeds frozen support');
 const result:Seat={position:new Float32Array(out),normal:new Float32Array(norm),pathFace:new Uint16Array(pathFace),receiverFace:new Uint16Array(receiverFace)};
 let typedArea=0;
 for(let i=0;i<result.position.length;i+=9){
  const p=result.position,t=[0,3,6].map(j=>[p[i+j],p[i+j+2]]) as unknown as Tri<XZ>;
  if(!(signed(...t)<0))throw Error('non-upward typed walkway triangle');
  typedArea-=signed(...t)*.5;
 }
 if(Math.abs(typedArea-sourceArea)>2e-3)throw Error('typed contraction exceeded allowance');
 return {result,report:{sourceArea,clipArea,typedArea,minLift,maxLift,maxPointFacetLeak,maxSlope,smallestTri,maxAuthoredPlanLoss,
  originalReceiverFloors:[...support].sort((a,b)=>a-b),sourceFaceCount:plan.length,drawTriangles:receiverFace.length,
  fullyCoveredSourceFaces:areaBySource.length,liftDesign:LIFT}};
}

/** Factory for detached studio/App-context QA only. Standard atmosphere and all live owner logic are unqualified. */
export function makeWalkSurface(seat:Seat,origin:XZ){
 const n=seat.position.length;
 if(!origin.every(Number.isFinite)||!n||n%9||n>4096*9||seat.normal.length!==n||
  seat.receiverFace.length*9!==n||seat.pathFace.length*9!==n||
  !seat.position.every(Number.isFinite)||!seat.normal.every(Number.isFinite))throw Error('invalid sealed walk payload');
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(seat.position.slice(),3));
 g.setAttribute('normal',new T.BufferAttribute(seat.normal.slice(),3));
 g.computeBoundingSphere();
 // Muted matte stone-tone interpretation from the checked-in studio palette. No source imagery,
 // current pavement material/colour claim, invented seams, texture sampling or clock dependence.
 const material=new T.MeshStandardMaterial({name:'Dalton mapped approach (illustrative matte)',color:0x9c8878,roughness:.91,metalness:0});
 const mesh=new T.Mesh(g,material);mesh.position.set(origin[0],0,origin[1]);mesh.name='Detached Dalton mapped footway top';
 mesh.castShadow=false;mesh.receiveShadow=false;return mesh;
}

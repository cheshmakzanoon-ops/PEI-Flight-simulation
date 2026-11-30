/** Three independent, unregistered architectural-depth prototypes. */
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
 Vector3, type Vector3Tuple } from 'three';
import { PROFILES } from './profiles.generated.ts';

type Point=Readonly<Vector3Tuple>;
type Hole=Readonly<{xl:number;xr:number;lo:number;hi:number;pair:boolean}>;
const DEPTH=.22;
const SILL=.115;
const PLINTH=.07;
const palette:Record<number,readonly [number,number,number,number,number,number]> = {
 17:[0xa39884,0x7c766c,0xc2b6a2,0x373a38,0x5a646e,0x5c584f],
 73:[0xb5aca0,0x85817b,0xd0c3b1,0x444540,0x697279,0x706958],
 177:[0x928c7e,0x726c61,0xbfb6a5,0x363b39,0x616e6c,0x615947]
};
const materials=['Wall cladding','Masonry plinth','Window casing','Mullion and meeting rail','Recessed glazing','Weathered sill stone'];
export type StructuralResult={mesh:Mesh<BufferGeometry, MeshStandardMaterial[]>;openings:readonly Hole[];
 width:number;top:number;base:readonly number[];recess:number;dispose:()=>void};
export function formDetachedFacade(row:number):StructuralResult|undefined{
 const q=PROFILES.panels.find(v=>v.row===row),colors=palette[row];
 if(!q||!colors)return;
 const {width:W,top:H,base:B,floors,bays}=q;
 const strip=Math.max(...B)+.52;
 const apron=Math.min(.38,(H-strip)*.13);
 const usableLo=strip+apron,usableHi=H-.36;
 const floor=(usableHi-usableLo)/floors,spacing=(W-1.46)/bays;
 const p: number[][]=colors.map(()=>[]), n: number[][]=colors.map(()=>[]);
 const holes:Hole[]=[];
 for(let f=0;f<floors;f++)for(let i=0;i<bays;i++){
  const shape=floors===1?(i===2?1.38:1.17):floors===2?(i===2||i===3?1.45:1.20):(i===4?1.56:(i===3||i===5?1.29:1.18));
  const w=Math.min(spacing*.57,shape);
  const x=.73+(i+.5)*spacing;
  const h=Math.min(floor*.55,floors===1?1.45:floors===3?1.43:1.54);
  const y=usableLo+(f+.47)*floor;
  holes.push({xl:x-w/2,xr:x+w/2,lo:y-h/2,hi:y+h/2,pair:i%3!==1||floors===3});
 }
 const normal=new Vector3(),a0=new Vector3(),b0=new Vector3(),c0=new Vector3();
 const face=(index:number,a:Point,b:Point,c:Point,d:Point)=>{
  a0.set(...a);b0.set(...b).sub(a0);c0.set(...c).sub(a0);normal.crossVectors(b0,c0);
  if(normal.lengthSq()<=1e-17)throw new Error('degenerate designed façade cell');
  normal.normalize();const words=normal.toArray();
  for(const v of [a,b,c,a,c,d]){p[index].push(...v);n[index].push(...words);}
 };
 const front=(k:number,x:number,y:number,x1:number,y1:number,z:number)=>face(k,[x,y,z],[x1,y,z],[x1,y1,z],[x,y1,z]);
 const top=(k:number,x:number,y:number,x1:number,back:number,frontZ:number)=>
  face(k,[x,y,frontZ],[x1,y,frontZ],[x1,y,back],[x,y,back]);
 const atB=(x:number)=>B[0]+(B[1]-B[0])*x/W;
 const baseY=strip-.13;
 const sharedX=[...new Set([0,W,...holes.flatMap(q=>[q.xl,q.xr])])].sort((a,b)=>a-b);
 const sharedY=[...new Set([strip,H,H-.09,...holes.flatMap(q=>[q.lo,q.hi])])].sort((a,b)=>a-b);
 // The inclined source bottom line and planar maximum never change.
 face(1,[0,atB(0),0],[W,atB(W),0],[W,baseY,0],[0,baseY,0]);
 front(5,0,baseY,W,strip,PLINTH);top(5,0,strip,W,0,PLINTH);
 front(1,0,baseY,W,strip,0);
 for(let i=1;i<sharedX.length;i++)for(let j=1;j<sharedY.length;j++){
  const x=sharedX[i-1],z=sharedX[i],y=sharedY[j-1],h=sharedY[j];
  const a=(x+z)*.5,b=(y+h)*.5;
  if(holes.some(q=>a>q.xl&&a<q.xr&&b>q.lo&&b<q.hi))continue;
  front(j===sharedY.length-1?5:0,x,y,z,h,0);
 }
 for(const {xl:l,xr:r,lo:b,hi:t,pair} of holes){
  const z=-DEPTH;
  // Complete jambs and soffits at real depth; no normals-only recess.
  face(1,[l,b,z],[l,t,z],[l,t,0],[l,b,0]);
  face(1,[r,b,0],[r,t,0],[r,t,z],[r,b,z]);
  top(5,l,b,r,z,0);
  face(1,[l,t,z],[r,t,z],[r,t,0],[l,t,0]);
  // Seal the back plane with one glazing surface; layered independent trim
  // remains within the aperture, never above the source height.
  front(4,l,b,r,t,z);
  const cas=.073;const trim=-.148;
  front(2,l,b,l+cas,t,trim);front(2,r-cas,b,r,t,trim);
  front(2,l+cas,b,r-cas,b+cas,trim);front(2,l+cas,t-cas,r-cas,t,trim);
  const sy=b+(t-b)*.53;front(3,l+cas,sy-.023,r-cas,sy+.023,-.130);
  if(pair){const mid=(l+r)*.5;front(3,mid-.023,b+cas,mid+.023,t-cas,-.130);}
  // Stone physically projects and has a top plane and end caps.
  const slo=b-.065;
  front(5,l,slo,r,b,SILL);top(5,l,b,r,z,SILL);
  face(5,[l,slo,0],[l,slo,SILL],[l,b,SILL],[l,b,0]);
  face(5,[r,slo,SILL],[r,slo,0],[r,b,0],[r,b,SILL]);
 }
 const geometry=new BufferGeometry();
 let offset=0;
 for(let i=0;i<p.length;i++){
  if(p[i].length>0)geometry.addGroup(offset,p[i].length/3,i);
  offset+=p[i].length/3;
 }
 geometry.setAttribute('position',new Float32BufferAttribute(p.flat(),3));
 geometry.setAttribute('normal',new Float32BufferAttribute(n.flat(),3));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const selected=colors.map((color,i)=>new MeshStandardMaterial({
  name:materials[i],color,roughness:[.82,.94,.66,.55,.32,.85][i],metalness:i===4?.04:0
 }));
 const mesh=new Mesh(geometry,selected);
 mesh.name='Illustrated façade depth '+row;
 mesh.userData={source:PROFILES.stockPositionSHA256,sourceOldRelativeFace:row,independentSample:true,noPlacement:true,
  originalOutlineWidthAndRoofPlane:true,openingLayoutIllustrative:true,notInPlayer:true};
 let active=true;
 const dispose=()=>{if(active){active=false;mesh.removeFromParent();geometry.dispose();selected.forEach(m=>m.dispose());}};
 return {mesh,openings:holes,width:W,top:H,base:B,recess:DEPTH,dispose};
}
export function makeFacadeStudy(row:number){
 const panel=formDetachedFacade(row);
 if(!panel)return;
 const group=new Group();group.name=panel.mesh.name;group.add(panel.mesh);
 return {group,...panel};
}

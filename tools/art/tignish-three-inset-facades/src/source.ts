/** Read-only admission and stock-retention plan for exactly three historically visible Tignish faces. */
import {BufferAttribute,BufferGeometry,Matrix4,REVISION} from 'three';
import {construct,geometryOf,need,type V2,type V3,type Wall,type Join} from './joinery.ts';
export const ID='q22301',COUNT=33276,MATRIX=[1,0,0,0,0,1,0,0,0,0,1,0,-63974.981448863546,0,-52595.58887544196,1]as const;
export const TARGETS=[[237,14490],[262,16119],[354,21222]] as const;
export const SOURCE_DIGESTS={
 'OLD-WALL-WORDS.json':'1a267100a1a030d30fe971943c21e52fe508ea54d9bbf295dcce5e0af8ab36a2',
 'FACE-SCOPE.json':'c6018b79982895911961fdfdd98e24f1f8e9901ab0a8155b7074337714c19f45',
 'original-P.f32':'e29f0026b2347bf1e8a0f8aee7531119263d361b827ce20e4dcf9f6fc5c51fdd',
 'q22301.wire.gz':'8e9d176981e278c8e9faba0aada6287d5330a073419a9fb1c3af2befa7c9bce4',
}as const;
export const sha256=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(b).buffer)),x=>x.toString(16).padStart(2,'0')).join('');
type Inputs=Readonly<Record<keyof typeof SOURCE_DIGESTS,Uint8Array>>;
type Vertex=readonly[V3,V2,V3,V3];
type SignedWall=Readonly<{span:readonly[number,number];width:number;normal:V3;tint:V3;localVertices:readonly Vertex[]}>;
type Role={ordinal:number;faces:readonly SignedWall[]};
type Feature={footprint:readonly V2[];height:number;minHeight?:number;holes?:unknown[]};
const eq=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.from(a).every((v,i)=>Object.is(v,b[i]));
const distance=(a:V2,b:V2)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const xz=(p:V3):V2=>[p[0],p[2]];
const triPoint=(p:Float32Array,i:number):V3=>[p[3*i],p[3*i+1],p[3*i+2]];
const clamp=(a:number)=>Math.max(0,Math.min(1,a));
function project(geo:V2):V2 {
 const a=6378137,e=6.69437999014e-3,r=Math.PI/180,lat=46.5,q=1-e*Math.sin(lat*r)**2;
 return [(geo[0]+63.2)*a*r*Math.cos(lat*r)/Math.sqrt(q)-MATRIX[12],(lat-geo[1])*a*(1-e)*r/q**1.5-MATRIX[14]];
}
const mix=(a:V2,b:V2,t:number):V2=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const minDist=(p:V2,a:V2,b:V2)=>{
 const x=b[0]-a[0],y=b[1]-a[1],d=x*x+y*y;need(d>1e-6,'degenerate official footprint point span');return distance(p,mix(a,b,clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/d)));
};
function inside(q:V2,poly:readonly V2[]){
 let b=false;
 for(const [i,a]of poly.entries()){
  const t=poly[(i+1)%poly.length];
  if((a[1]>q[1])!==(t[1]>q[1])&&q[0]<(t[0]-a[0])*(q[1]-a[1])/(t[1]-a[1])+a[0])b=!b;
 }
 return b;
}
const det=(a:V2,b:V2,c:V2)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function segmentDistance(a:V2,b:V2,c:V2,d:V2){
 const side1=det(a,b,c),side2=det(a,b,d),side3=det(c,d,a),side4=det(c,d,b);
 if(side1*side2<0&&side3*side4<0)return 0;
 return Math.min(minDist(a,c,d),minDist(b,c,d),minDist(c,a,b),minDist(d,a,b));
}
function attestPhysicalRoom(g:Join,f:Feature){
 need(f.footprint.length>=4&&f.footprint.length<=10&&(!f.holes||f.holes.length===0),'not exact single original mapped footprint');
 const old=f.footprint.map(project),A=xz(g.wall.a),B=xz(g.wall.b),edges=old.map((a,i)=>[a,old[(i+1)%old.length]] as const);
 const hits=edges.flatMap(([p,q],i)=>((distance(A,p)<.0004&&distance(B,q)<.0004)||(distance(B,p)<.0004&&distance(A,q)<.0004))?[i]:[]);
 need(hits.length===1,'rendered side not registered to one original mapped edge');
 const id=hits[0],borders=edges.filter((_,i)=>i!==id),to=(u:number,d:number)=>xz(g.map([u,g.wall.A[1],d]));
 const reserves=g.design.openings.map(o=>{
  const [a,,b,]=o.rect,front=[to(a,0),to(b,0)]as const;
  const c=to(a,g.design.reserves.maximumInset),d=to(b,g.design.reserves.maximumInset);
  // Convex aperture plan rectangle is inside the source ring: deep and midpoint
  // inboard, no other original segment approaches/intersects its closed boundary.
  need([c,d,to((a+b)*.5,.075)].every(p=>inside(p,old)),'authored opening points away from signed footprint');
  const tile=[front[0],front[1],d,c];
  const reserve=Math.min(...tile.flatMap((p,i)=>borders.map(([x,y])=>segmentDistance(p,tile[(i+1)%tile.length],x,y))));
  need(reserve>.35,'complete recess approaches another physical perimeter wall');
  return {side:id,nonOwnerPerimeterClearM:reserve};
 });
 const physical=g.faces.flatMap(t=>t.pts).map((chart,i)=>{
  const p=triPoint(g.P,i),direction=g.axes.normal;
  return {artInward:chart[2],geometryInward:-((p[0]-A[0])*direction[0]+(p[2]-A[1])*direction[2])};
 });
 const f32RoundError=Math.max(...physical.map(x=>Math.abs(x.geometryInward-x.artInward)));
 need(f32RoundError<.00018,'typed PS32 leaves signed wall-plane budget');
 return {sourceEdge:id,NRCanTerrainNotClaimed:true,f32RoundErrorM:f32RoundError,
  sourceFootprintCount:old.length,sourceHeightField:f.height,sourceMinHeightField:f.minHeight??null,reserves};
}
export function exactComplement(){
 const e=new Uint16Array(COUNT-6*TARGETS.length);let n=0;
 for(let i=0;i<COUNT;i++)if(!TARGETS.some(([,lo])=>i>=lo&&i<lo+6))e[n++]=i;
 need(n===e.length,'wrong original scope removal');
 return e;
}
const attrs={position:3,normal:3,color:3,uv:2,topFlag:1,facadeStyle:1} as const;
const names=Object.keys(attrs) as Array<keyof typeof attrs>;
type Words={signedTile:{id:string;wire:string;drawingVertexCount:number;words:Record<keyof typeof attrs,string>;nativeUV:string;stockV:string;stockF:string};
 roles:Role[];protectedWholeTiles:string[];protectedSameTile:number[]};
type Projection={selected:{owner:number;span:[number,number];eligible:boolean;oldSolid:{cut:number;pixels:number}[]}[]};
export async function prepareTignishDepth(input:Inputs){
 need(REVISION==='187'&&new Uint8Array(new Uint16Array([1]).buffer)[0]===1,'unsupported exact Three/typed ABI');
 const keys=Object.keys(SOURCE_DIGESTS)as (keyof Inputs)[];
 need(Object.keys(input).length===keys.length&&keys.every(k=>input[k] instanceof Uint8Array),'missing original signed custody');
 const raw=Object.fromEntries(keys.map(k=>[k,Uint8Array.from(input[k])]))as Record<keyof Inputs,Uint8Array<ArrayBuffer>>;
 for(const key of keys)need(await sha256(raw[key])===SOURCE_DIGESTS[key],'wrong resolved q22301 input '+key);
 const w=JSON.parse(new TextDecoder().decode(raw['OLD-WALL-WORDS.json']))as Words;
 const projective=JSON.parse(new TextDecoder().decode(raw['FACE-SCOPE.json']))as Projection;
 const bytes=await new Response(new Blob([raw['q22301.wire.gz']]).stream().pipeThrough(new DecompressionStream('gzip'))).json() as {features:Feature[]};
 const P=new Float32Array(raw['original-P.f32'].buffer);
 need(w.signedTile.id===ID&&w.signedTile.wire===SOURCE_DIGESTS['q22301.wire.gz']&&w.signedTile.drawingVertexCount===COUNT&&
  P.length===COUNT*3&&bytes.features.length===593&&projective.selected.length===TARGETS.length&&w.protectedWholeTiles.join()==='q221232'&&w.protectedSameTile.join()==='90,371','wrong scope shape');
 const parts:Join[]=[],ownerProof=[];
 for(const [k,[owner,lo]]of TARGETS.entries()){
  const s=projective.selected[k],role=w.roles.find(r=>r.ordinal===owner);
  const d=role?.faces.find(x=>x.span[0]===lo);
  need(s.owner===owner&&eq(s.span,[lo,lo+6])&&s.eligible&&d&&eq(d.span,[lo,lo+6]),'projective and signed wall owners differ');
  need(d.localVertices.length===6&&d.localVertices.every((p,i)=>eq(p[0],triPoint(P,lo+i)))&&
   eq(d.localVertices[0][0],d.localVertices[3][0])&&eq(d.localVertices[2][0],d.localVertices[4][0]),'original local face record not exactly stock');
  const [a,A,B,,,b]=d.localVertices.map(x=>x[0]),m:Wall={owner,span:[lo,lo+6],width:d.width,a,A,B,b,normal:d.normal,tint:d.tint};
  const art=construct(m),certificate=attestPhysicalRoom(art,bytes.features[owner]);
  parts.push(art);
  ownerProof.push({owner,stockSpan:d.span,sourceFace:{originalCorners:[a,A,B,b],widthM:art.baseline.width,heightM:art.baseline.height},oldRoleCentreSupport:s.oldSolid,
   physical:certificate,style:art.design.style,oldSourceTint:d.tint,sourcePlaneCoverage:art.chartCoverage,
   openings:art.design.openings,depthM:[.028,.088,.164,.242],parts:art.triangles});
 }
 const matrices={sourceModelF64:[...MATRIX],sourceCapturedModelF32:Array.from(Float32Array.from(MATRIX))};
 const digest=Object.freeze({...w.signedTile.words});
 // Prepare exact typed copies after CPU source admission, not a mount. A
 // fresh root-sorted natural GPU control must still qualify any future use.
 const complementFor=async(g:BufferGeometry,mode:'node-only'|'observed-chromium')=>{
  need(mode==='node-only'||mode==='observed-chromium','wrong finite original source profile');
  need(!g.index&&!g.indirect&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
   !Object.values(g.morphAttributes).some(a=>a?.length)&&Object.keys(g.attributes).length===names.length,'foreign original extent or draw mode');
  const rows=names.map(key=>{
   const a=g.getAttribute(key);
   need(a instanceof BufferAttribute&&a.itemSize===attrs[key]&&a.count===COUNT&&!a.normalized&&
    (key==='facadeStyle'?a.array instanceof Uint8Array:a.array instanceof Float32Array),'wrong original ABI '+key);
   return {key,a,version:a.version,copy:a.array.slice()};
  });
  for(const {key,copy}of rows)
   need(await sha256(new Uint8Array(copy.buffer,copy.byteOffset,copy.byteLength))===(key==='uv'&&mode==='observed-chromium'?w.signedTile.nativeUV:digest[key]),'wrong exact original '+key);
  need(rows.every(({key,a,version})=>g.getAttribute(key)===a&&a.version===version),'foreign original epoch during custody check');
  const b=new BufferGeometry();
  for(const {key,copy}of rows)b.setAttribute(key,new BufferAttribute(copy,attrs[key],false));
  b.setIndex(new BufferAttribute(exactComplement(),1));b.computeBoundingBox();b.computeBoundingSphere();
  return b;
 };
 return {parts,ownerProof,matrices,source:ID,model:()=>new Matrix4().fromArray([...MATRIX]),makeGeometry:()=>geometryOf(parts),
  complementFor,exactComplement,stockProgramMetadata:{vertex:w.signedTile.stockV,fragment:w.signedTile.stockF},
  scope:'detached original architecture interpretation, no real openings/use/roof/grade, GPU or install'};
}

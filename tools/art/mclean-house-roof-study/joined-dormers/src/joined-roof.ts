/** Detached join of two already authored cases to the interpreted front
 * bell of a measured-hip roof. No placement, grade, foundation, images,
 * measured dormer geometry or app integration is claimed. */
import * as T from 'three';
import {createMcLeanHistoricBellStudy} from './mclean-historic-bell-study.ts';
import {createMcLeanFrontDormerStudy,MCLEAN_DORMER_ROLE as DROLE} from './mclean-front-dormer-study.ts';
import {MCLEAN_UPPER_HIP as HIP} from './mclean-upper-hip.generated.ts';

export type LOD='near'|'mid';
export type XY=readonly [number,number];
export type P3=readonly [number,number,number];
type Tri2=readonly [XY,XY,XY];
type V={p:P3;n:P3;c:P3;uv:XY;role:number};
export type Face={v:[V,V,V];part:number;origin:string;original?:number};
const p0=HIP.vertices[1],p1=HIP.vertices[2];
const len=Math.hypot(p1[0]-p0[0],p1[2]-p0[2]);
const tx=(p1[0]-p0[0])/len,tz=(p1[2]-p0[2])/len;
export const FRONT:P3=[tz,0,-tx],TAN:P3=[tx,0,tz];
const RND=1e8, EPS=7e-8;
const FLASH=.032;
export const VROLE={hip:0,bell:1,eave:2,artificialUnderside:3,dormerBase:8,flashing:20,cheek:21} as const;
export const GLASS_ROLE=VROLE.dormerBase+DROLE.glass;
export const DETACHED_SCOPE=Object.freeze({
  site:'McLean House Inn, 16 Washington Street, Souris (not the Main Street shop)',
  measuredUpperYear:2020,absoluteAnalysisCutY:HIP.baseY,lowerFrontHistoricalInterpretation:true,
  placement:false,asBuilt:false,foundation:false,worldCoordinates:false,photoPixels:false,stockMount:false,
  existingPrincipalFootMismatchM:[1.36,1.76],untouchedAssemblies:['body/eaves as existing','east sunroom','west additions','terrain'],
  flashingInwardAttachmentM:FLASH
});
function need(b:unknown,msg:string):asserts b{if(!b)throw Error(msg);}
const sub=(a:P3,b:P3):P3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:P3,b:P3):P3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a:P3,b:P3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const f3=(a:P3):P3=>a.map(Math.fround) as unknown as P3;
const heat=(x:number)=>Math.round(x*RND);
const k2=(a:XY)=>heat(a[0])+','+heat(a[1]);
const q2=(a:XY):XY=>[heat(a[0])/RND,heat(a[1])/RND];
const samp=(a:XY,b:XY,f:number):XY=>q2([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);
const key3=(a:P3)=>a.map(v=>v===0?0:v).join(',');
const t2=(p:XY,a:XY,b:XY)=>{
 const x=b[0]-a[0],y=b[1]-a[1];return ((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y);
};
const edge=(a:XY,b:XY,p:XY)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const on=(p:XY,a:XY,b:XY)=>{
 const t=t2(p,a,b);
 return t>-EPS&&t<1+EPS&&Math.abs(edge(a,b,p))<EPS*Math.hypot(b[0]-a[0],b[1]-a[1]);
};
const pairs=<T0>(a:readonly T0[])=>a.map((v,i)=>[v,a[(i+1)%a.length]] as const);
const area=(a:readonly XY[])=>.5*pairs(a).reduce((s,[a,b])=>s+a[0]*b[1]-a[1]*b[0],0);
const keyEdge=(a:XY,b:XY)=>k2(a)+'>'+k2(b);
const unit=(a:P3):P3=>{
 const n=Math.hypot(...a);need(n>1e-10,'zero normal/degenerate physical facet');return [a[0]/n,a[1]/n,a[2]/n];
};
const lerp3=(a:P3,b:P3,t:number):P3=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const chart=(p:P3):XY=>q2([(p[0]-p0[0])*tx+(p[2]-p0[2])*tz,p[1]]);
export const depth=(p:P3)=>(p[0]-p0[0])*FRONT[0]+(p[2]-p0[2])*FRONT[2];
function normal(a:V,b:V,c:V){return unit(cross(sub(b.p,a.p),sub(c.p,a.p)));}
function clean2(a:XY[]){
 const b=a.filter((v,i)=>!i||k2(v)!==k2(a[i-1]));
 if(b.length>1&&k2(b[0])===k2(b.at(-1)!))b.pop();
 return b;
}
function clip2(poly:readonly XY[],tri:Tri2):XY[]{
 let p=[...poly];
 for(const [a,b]of pairs(tri)){
  if(p.length<3)return [];
  let old=p.at(-1)!,u=edge(a,b,old);
  const q:XY[]=[];
  for(const x of p){
   const v=edge(a,b,x);
   if((u>=-1e-10)!==(v>=-1e-10))q.push(samp(old,x,u/(u-v)));
   if(v>=-1e-10)q.push(x);
   old=x;u=v;
  }
  p=clean2(q);
 }
 return area(p)>1e-9?p:[];
}
function contains(p:XY,b:readonly XY[]){
 let hit=false;
 for(const [q,a]of pairs(b))if((q[1]>p[1])!==(a[1]>p[1])&&p[0]<q[0]+(a[0]-q[0])*(p[1]-q[1])/(a[1]-q[1]))hit=!hit;
 return hit;
}
function splitEdge(a:XY,b:XY,blocked:readonly XY[]){
 const p=blocked.filter(v=>on(v,a,b));
 return [...new Map([a,b,...p].map(v=>[k2(v),v])).values()].sort((x,y)=>t2(x,a,b)-t2(y,a,b));
}
/** Build exact retained boundary loops by cancelling coincident, opposite
 * edges between the CCW original and clockwise cut intersections. The old
 * front sides' outside edges are never subdivided by an opening. */
function subtractTriangle(tri:Tri2,cuts:readonly XY[][]):XY[][]{
 const map=new Map<string,readonly [XY,XY]>();
 const insert=cuts.flat();
 const add=(a:XY,b:XY)=>{
  if(k2(a)===k2(b))return;
  const f=keyEdge(a,b),r=keyEdge(b,a);
  if(map.delete(r))return;
  need(!map.has(f),'ambiguous oriented face along opening');map.set(f,[a,b]);
 };
 const loop=(q:readonly XY[])=>{
  for(const [a,b]of pairs(q)){const chain=splitEdge(a,b,insert);for(let i=1;i<chain.length;i++)add(chain[i-1],chain[i]);}
 };
 loop(tri);
 for(const s of cuts)loop([...s].reverse());
 const next=new Map<string,XY>(),start=new Map<string,XY>();
 for(const [a,b]of map.values()){
  need(!next.has(k2(a))&&!start.has(k2(b)),'touching loops leave unsplit boundary at opening');
  next.set(k2(a),b);start.set(k2(b),a);
 }
 need([...next.keys()].every(x=>start.has(x)),'unclosed cut graph');
 const out:XY[][]=[];
 while(next.size){
  const k=[...next.keys()][0];let j=k;const piece:XY[]=[];
  do {const q=next.get(j);need(q,'unclosed or nested cut graph');piece.push(start.get(j)!);next.delete(j);j=k2(q);}while(j!==k);
  need(piece.length>=3&&Math.abs(area(piece))>1e-9,'zero-area polygon after clipping');
  out.push(piece);
 }
 return out;
}
function triangulate(loops:readonly XY[][]){
 const out:Tri2[]=[],outside=loops.filter(x=>area(x)>0),holes=loops.filter(x=>area(x)<0);
 let appliedHoles=0;
 for(const c of outside){
  const h=holes.filter(x=>contains(x[0],c));appliedHoles+=h.length;
  const p=[c,...h].flat();
  const v=(q:XY[])=>q.map(x=>new T.Vector2(x[0],x[1]));
  const raw=T.ShapeUtils.triangulateShape(v(c),h.map(v));
  const todo=raw.map(([a,b,c])=>[p[a],p[b],p[c]] as const);
  let n=0;
  while(todo.length){
   need(++n<2048,'unexpected boundary refinement');
   const a=todo.pop()!;if(Math.abs(area(a))<1e-12)continue;
   let split=false;
   for(let i=0;i<3&&!split;i++){
    const x=a[i],y=a[(i+1)%3],z=a[(i+2)%3];
    const mid=p.find(q=>on(q,x,y)&&t2(q,x,y)>1e-5&&t2(q,x,y)<1-1e-5);
    if(mid){todo.push([x,mid,z],[mid,y,z]);split=true;}
   }
   if(!split)out.push(area(a)>0?a:[a[0],a[2],a[1]]);
  }
 }
 need(appliedHoles===holes.length,'unassigned planar opening');
 return out;
}
function pAttr(g:T.BufferGeometry,n:string,i:number):P3{
 const a=g.getAttribute(n);return [a.getX(i),a.getY(i),a.getZ(i)];
}
function uvAttr(g:T.BufferGeometry,n:string,i:number):XY{
 const a=g.getAttribute(n);return [a.getX(i),a.getY(i)];
}
function load(quality:LOD){
 const roof=createMcLeanHistoricBellStudy(quality),dormer=createMcLeanFrontDormerStudy(quality);
 const roofFaces:Face[]=[],dormerFaces:Face[]=[],ro=roof.mesh.geometry,do0=dormer.mesh.geometry;
 for(const [g,isRoof]of [[ro,true],[do0,false]] as const){
  for(let i=0;i<g.getAttribute('position').count;i+=3){
   const v=[i,i+1,i+2].map(k=>({
    p:pAttr(g,'position',k),n:pAttr(g,'normal',k),c:pAttr(g,'color',k),
    uv:uvAttr(g,isRoof?'mcBCourse':'mcDormerOptics',k),
    role:isRoof?g.getAttribute('mcBRole').getX(k):VROLE.dormerBase+g.getAttribute('mcDormerRole').getX(k)
   })) as [V,V,V];
   const part=isRoof?0:g.getAttribute('mcDormerPart').getX(i);
   const id=isRoof?0:g.getAttribute('mcDormerId').getX(i);
   (isRoof?roofFaces:dormerFaces).push({v,part,original:i/3,origin:isRoof?'roof':'dormer-'+id});
  }
 }
 roof.close();dormer.close();
 return {roofFaces,dormerFaces};
}
export function makeJoinedRoof(quality:LOD='near'){
 const {roofFaces:r,dormerFaces:d}=load(quality);
 const baseParts=new Set<number>();
 const rings=[1,2].map(id=>{
  const faces=d.filter(f=>f.origin==='dormer-'+id),part=Math.min(...faces.map(f=>f.part));
  baseParts.add(part);
  const points=new Map<string,{xy:XY;p:P3}>();
  for(const f of faces.filter(f=>f.part===part&&f.v[0].role===VROLE.dormerBase+DROLE.outerPaint))
   for(const v of f.v)if(Math.abs(depth(v.p)-.705)<5e-7)points.set(k2(chart(v.p)),{xy:chart(v.p),p:v.p});
  const a=[...points.values()],n=a.length;
  need(n===(quality==='near'?19:11),'wrong original outer arch boundary');
  const c=a.reduce<XY>((p,q)=>[p[0]+q.xy[0]/n,p[1]+q.xy[1]/n],[0,0]);
  a.sort((x,y)=>Math.atan2(x.xy[1]-c[1],x.xy[0]-c[0])-Math.atan2(y.xy[1]-c[1],y.xy[0]-c[0]));
  const q=a.map(x=>x.xy);need(area(q)>0,'flipped original arch contour');
  return {id,part,a,q,intersections:new Map<string,XY>(q.map(v=>[k2(v),v]))};
 });
 need(rings[0].q.every(x=>!contains(x,rings[1].q))&&rings[1].q.every(x=>!contains(x,rings[0].q)),'overlapping cases');
 const perSide=quality==='near'?20:12, side=[6+perSide,6+2*perSide-2];
 const roofBoundary=new Map<string,P3>();
 const output:Face[]=[];
 const removedAt:number[]=[];let clippedArea=0,retainedArea=0,originalArea=0;
 // Input endpoint words take priority over derived interpolation everywhere.
 const oldAt=new Map<string,P3>();
 for(const f of r.slice(...side))for(const v of f.v)oldAt.set(k2(chart(v.p)),v.p);
 for(const [i,f]of r.entries()){
  if(i<side[0]||i>=side[1]){output.push(f);continue;}
  const ch=f.v.map(v=>chart(v.p)) as unknown as Tri2;
  const t:Tri2=area(ch)>0?ch:[ch[0],ch[2],ch[1]];
  const candidates=rings.map(k=>({k,clipped:clip2(k.q,t)})).filter(x=>x.clipped.length);
  if(!candidates.length){output.push(f);continue;}
  removedAt.push(i);originalArea+=area(t);
  for(const {k,clipped}of candidates){
   clippedArea+=area(clipped);
   for(const q of clipped)
    if(pairs(k.q).some(([a,b])=>on(q,a,b)))k.intersections.set(k2(q),q);
  }
  const loops=subtractTriangle(t,candidates.map(x=>x.clipped));
  const ts=triangulate(loops);
  retainedArea+=ts.reduce((s,a)=>s+area(a),0);
  const den=edge(ch[0],ch[1],ch[2]);
  const vtx=(g:XY):V=>{
   const old=f.v.find(v=>k2(chart(v.p))===k2(g));
   const w=[edge(ch[1],ch[2],g)/den,edge(ch[2],ch[0],g)/den,edge(ch[0],ch[1],g)/den];
   need(w.every(x=>x>-1e-6),'split sample escaped original physical triangle');
   const sum=(get:(v:V)=>readonly number[],h:number)=>f.v.reduce((s,v,i)=>s+w[i]*get(v)[h],0);
   const calc=f3([sum(x=>x.p,0),sum(x=>x.p,1),sum(x=>x.p,2)]);
   const k=k2(g),exact=oldAt.get(k)??roofBoundary.get(k)??calc;
   need(Math.hypot(...sub(exact,calc))<1.2e-6,'two retained facets disagree at shared cut');
   roofBoundary.set(k,exact);
   if(old)return old;
   return {p:exact,n:unit([sum(v=>v.n,0),sum(v=>v.n,1),sum(v=>v.n,2)]),
    c:f.v[0].c,uv:[sum(v=>v.uv,0),sum(v=>v.uv,1)],role:VROLE.bell};
  };
  const orig=normal(...f.v);
  for(const [a,b,c]of ts){
   let v=[vtx(a),vtx(b),vtx(c)] as [V,V,V];
   if(dot(normal(...v),orig)<0)v=[v[0],v[2],v[1]];
   output.push({v,part:0,origin:'retessellated-front-band',original:i});
  }
 }
 need(Math.abs(retainedArea+clippedArea-originalArea)<2e-6,'original band area not conserved');
 const apertureArea=rings.reduce((s,r)=>s+area(r.q),0);
 need(Math.abs(apertureArea-clippedArea)<2e-6,'opening cut is not entire issued arch');
 const rgb=(hex:number):P3=>{const c=new T.Color(hex);return [c.r,c.g,c.b];};
 const flash=rgb(0x50554d),painted=rgb(0x697368);
 const joins=[];
 for(const k of rings){
  let points=0,cheeks=0,flashTris=0,small=Infinity,max=0;
  const emit=(a:P3,b:P3,c:P3,aim:P3,role:number)=>{
   let q:[P3,P3,P3]=[a,b,c];let n=unit(cross(sub(b,a),sub(c,a)));
   if(dot(n,aim)<0){q=[a,c,b];n=[-n[0],-n[1],-n[2]];}
   need(dot(n,aim)>.999,'flushed cheek lost its planar outward normal');
   const vertex=(p:P3):V=>({p,n,c:role===VROLE.flashing?flash:painted,uv:[0,0],role});
   output.push({part:0,origin:'welded-case-'+k.id,v:[vertex(q[0]),vertex(q[1]),vertex(q[2])]});
  };
  for(const [a,b]of pairs(k.a)){
   const q=splitEdge(a.xy,b.xy,[...k.intersections.values()]);
   const body=q.map(g=>{
    const p=roofBoundary.get(k2(g));need(p,'moving roof opening boundary is not retained patch');
    small=Math.min(small,.705-depth(p));max=Math.max(max,.705-depth(p));
    return p;
   });
   need(small>FLASH+.02,'insufficient physical cheek beyond 32mm flashed joint: '+ small);
   const seam=body.map((p,i)=>f3(lerp3(p,lerp3(a.p,b.p,t2(q[i],a.xy,b.xy)),FLASH/(.705-depth(p)))));
   const dx=b.xy[0]-a.xy[0],dy=b.xy[1]-a.xy[1],aim=unit([tx*dy,-dx,tz*dy]);
   for(let i=1;i<q.length;i++){
    emit(body[i-1],body[i],seam[i],aim,VROLE.flashing);
    emit(body[i-1],seam[i],seam[i-1],aim,VROLE.flashing);
    emit(a.p,seam[i-1],seam[i],aim,VROLE.cheek);
    cheeks++;flashTris+=2;
   }
   emit(a.p,seam.at(-1)!,b.p,aim,VROLE.cheek);cheeks++;points+=q.length-1;
  }
  joins.push({id:k.id,archEdges:k.a.length,exactSharedRoofEdges:points,flashingTriangles:flashTris,cheekTriangles:cheeks,
   minimumOldSkinToFrontD:small,maximumOldSkinToFrontD:max,oldCaseSillY:Math.min(...k.q.map(x=>x[1]))});
 }
 const removedBack=d.filter(f=>baseParts.has(f.part)&&f.v[0].role===VROLE.dormerBase+DROLE.cheek);
 need(removedBack.length===rings.reduce((s,k)=>s+k.a.length*3,0),'unexpected old blind cap or overlay cheek roles');
 for(const f of d){
  if(removedBack.includes(f))continue;
  output.push(baseParts.has(f.part)?{...f,part:0}:f);
 }
 const structural=output.filter(f=>f.part===0);
 return {quality,faces:output,structural,oldOverlay:[...r,...d],oldRoof:r,oldDormer:d,
  oldCaseParts:[...baseParts],cutChartAreaM2:clippedArea,
  originalFrontPatchAreaM2:originalArea,retainedFrontPatchAreaM2:retainedArea,removedOldFrontFaces:removedAt,
  retiredOverlayTriangles:removedBack.length,joins,
  measuredHipPrefixRetained:r.slice(0,6).every((f,k)=>output[k]===f),
  scope:DETACHED_SCOPE};
}

export function indexedTopology(faces:readonly Face[]){
 const e=new Map<string,{count:number;winding:number}>(),v=new Set<string>(),graph=new Map<string,Set<string>>();let vol=0;
 const live=(v:string)=>{
  let s=graph.get(v);if(!s){s=new Set();graph.set(v,s);}return s;
 };
 for(const f of faces){
  const pts=f.v.map(x=>x.p);
  const key=pts.map(key3);
  need(new Set(key).size===3,'collapsed Float32 triangle');
  vol+=dot(pts[0],cross(pts[1],pts[2]))/6;
  for(const [a,b]of pairs(key)){
   v.add(a);live(a).add(b);live(b).add(a);
   const k=a<b?a+'|'+b:b+'|'+a,s=e.get(k)??{count:0,winding:0};
   s.count++;s.winding+=a<b?1:-1;e.set(k,s);
  }
 }
 let cnt=0;const visited=new Set<string>();
 for(const a of graph.keys()){
  if(visited.has(a))continue;cnt++;const q=[a];visited.add(a);
  for(let j=0;j<q.length;j++)for(const u of graph.get(q[j])!)if(!visited.has(u)){visited.add(u);q.push(u);}
 }
 return {vertexCount:v.size,edgeCount:e.size,faceCount:faces.length,connectedBodies:cnt,
  openEdges:[...e.entries()].filter(([,s])=>s.count===1).map(([k])=>k),
  nonOpposedOrManifoldEdges:[...e.entries()].filter(([,s])=>s.count!==2||s.winding!==0).map(([k])=>k),
  euler:v.size-e.size+faces.length,signedVolumeM3:vol};
}

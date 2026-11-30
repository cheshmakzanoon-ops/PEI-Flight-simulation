import {BufferGeometry,Float32BufferAttribute,ShapeUtils,Vector2} from 'three';
export type V2=readonly[number,number];
export type V3=readonly[number,number,number];
type Side=Readonly<{sign:number;rail:readonly V3[];guideZ:readonly number[];width:readonly number[];actualRoadEdgeCount:number;directedRoadEdges:readonly (readonly [V3,V3])[]}>;
type Ground=Readonly<{xyz:readonly V3[];uv:readonly V2[];oldIndex:readonly number[]}>;
type Part=Readonly<{facet:number;sign:number;role:'receiver'|'inner'|'outer';rings:readonly (readonly V2[])[]}>;
export type Fit=Readonly<{schema:string;route:string;sides:readonly Side[];ground:Readonly<Record<string,Ground>>;
 pieces:readonly Part[];geometryTransform:Readonly<{basis:readonly (readonly number[])[];historicalOrigin:V3}>;closedPlanAreaM2:number;areas:Readonly<Record<string,{old:number;residual:number;collar:number}>>}>;
type Vertex=Readonly<{p:V3;u:V2;t:V3}>;
type Face=readonly[Vertex,Vertex,Vertex];
const verified='0a538cfaf6e685f8569557e2172ce8a5fae556ea2a140b6162ad6ef654d08e89';
const abs=Math.abs,EPS=2e-8,close=(a:number,b:number)=>abs(a-b)<EPS;
const clamp=(v:number)=>Math.max(0,Math.min(1,v)),blend=(a:number,b:number,t:number)=>a+(b-a)*t;
const f32=Math.fround,fv=(p:V3)=>p.map(f32) as unknown as V3;
const hash=async(t:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))),b=>b.toString(16).padStart(2,'0')).join('');
const plan=(x:V3):V2=>[x[0],x[2]];
const xy=(a:V2)=>[f32(a[0]),f32(a[1])].join(',');
const xyz=(a:V3)=>fv(a).join(',');
const det=(a:V2,b:V2,c:V2)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const edge=(a:string,b:string)=>a<b?[a+'|'+b,1] as const:[b+'|'+a,-1] as const;
function L(t:readonly number[],x:readonly number[],z:number){
 for(let i=1;i<t.length;i++)if(z<=t[i]+EPS||i===t.length-1)return blend(x[i-1],x[i],(z-t[i-1])/(t[i]-t[i-1]));
 throw Error('no signed degree');
}
function station(s:Side,z:number){
 return [L(s.rail.map(p=>p[2]),s.rail.map(p=>p[0]),z),L(s.guideZ,s.width,z)] as const;
}
const inside=(a:V2,b:V2,x:V2)=>{
 const r=[b[0]-a[0],b[1]-a[1]],radius=Math.hypot(...r);
 const q=(r[0]*(x[0]-a[0])+r[1]*(x[1]-a[1]))/(radius*radius);
 return radius>EPS&&q>EPS/radius&&q<1-EPS/radius&&abs(det(a,b,x))/radius<EPS?q:undefined;
};
function bary(d:Ground,p:V2){
 const [a,b,c]=d.xyz.map(plan),f=det(a,b,c),w=[det(p,b,c)/f,det(a,p,c)/f,det(a,b,p)/f];
 if(w.some(v=>v< -4e-8||v>1+4e-8))throw Error('outside signed original receiving face');
 const sum=(A:readonly (readonly number[])[],i:number)=>w[0]*A[0][i]+w[1]*A[1][i]+w[2]*A[2][i];
 return {y:sum(d.xyz,1),uv:[sum(d.uv,0),sum(d.uv,1)] as V2};
}
function qtri(poly:readonly V2[][]){
 const path=poly.map(p=>p.map(a=>new Vector2(...a)));
 const words=path.flat(),a=words.map(q=>[q.x,q.y] as V2);
 const rough=ShapeUtils.triangulateShape(path[0],path.slice(1));
 const closed:V2[][]=[];
 // Preserve exact collinear matched points compact triangulators may omit.
 // Repeat until no boundary/diagonal has a hidden T-junction.
 const queue=rough.map(q=>q.slice());let checked=0;
 while(queue.length){
  if(++checked>4096)throw Error('unexpected triangulator expansion');
  const tri=queue.shift()!,rawP=tri.map(i=>a[i]) as [V2,V2,V2];
  if(abs(det(...rawP))<1e-12)continue; // zero-measure GEOS/earcut collinear
  let split=false;
  for(let k=0;k<3&&!split;k++){
   const i=tri[k],j=tri[(k+1)%3],c=tri[(k+2)%3];
   const probes=a.flatMap((p,n)=>{if(tri.includes(n))return [];const e=inside(a[i],a[j],p);return e===undefined?[]:[{e,n}];}).sort((i,j)=>i.e-j.e);
   if(!probes.length)continue;
   const u=[i,...probes.map(p=>p.n),j];
   for(let b=1;b<u.length;b++)queue.push([u[b-1],u[b],c]);split=true;
  }
  if(!split)closed.push(rawP);
 }
 return closed;
}
const modeName={receiver:0,inner:1,outer:1} as const;
const terminal=(a:V2,b:V2)=>(close(a[1],-15)&&close(b[1],-15)||close(a[1],15)&&close(b[1],15));
function geom(rows:readonly Face[]){
 const g=new BufferGeometry(),p=rows.flatMap(f=>f.flatMap(v=>v.p)),u=rows.flatMap(f=>f.flatMap(v=>v.u)),t=rows.flatMap(f=>f.flatMap(v=>v.t));
 g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(u,2));
 g.setAttribute('shoulderChart',new Float32BufferAttribute(t,3));
 g.computeBoundingSphere();return g;
}
/** Builds only the old two altered receiver facets and their detached clip
 * candidate. No scene, owner/tile mutation, world pose, or Road V9 activation. */
export async function buildDetachedShoulder(raw:string){
 if(!crypto?.subtle||await hash(raw)!==verified)return;
 const q=JSON.parse(raw) as Fit;
 if(q.schema!=='kensington-core-shoulder-fit-v1'||q.route!=='kensington-broadway-low'||q.sides.length!==2||
    Object.keys(q.ground).join()!=='12196,12197'||q.pieces.length!==10)return;
 const signs=new Map(q.sides.map(s=>[s.sign,s])),nodes=new Map<string,V2>(),rail=new Map<string,V3>();
 for(const s of q.sides)for(const p of s.rail){const a=plan(p);nodes.set(xy(a),a);rail.set(xy(a),p);}
 for(const p of q.pieces)for(const r of p.rings)for(const a of r){if(!nodes.has(xy(a)))nodes.set(xy(a),a);}
 const all=[...nodes.values()],cuts=Object.entries(q.ground),ar:Record<string,number>={},top:Face[]=[],neutral:Face[]=[];
 const upper=new Map<string,Vertex>(),bottom=new Map<string,Vertex>();
 for(const x of q.pieces){
  const old=q.ground[x.facet],s=signs.get(x.sign);
  const pp=x.rings.map(o=>{
   const r:V2[]=[],base=o.map(p=>nodes.get(xy(p))!);
   for(let i=0;i<base.length;i++){
    const a=base[i],b=base[(i+1)%base.length];
    if(xy(a)===xy(b))continue;
    r.push(a);
    const cut=all.flatMap(p=>{const t=inside(a,b,p);return t===undefined?[]:[{p,t}];}).sort((a,b)=>a.t-b.t);
    for(const f of cut)r.push(f.p);
   }
   return r;
  });
  const toPoint=(xz:V2,active:boolean):Vertex=>{
   const B=bary(old,xz),key=xy(xz);
   // Identical arithmetic on a single canonical point when the two old
   // facets share a height/UV source edge.
   const q0:Vertex={p:[xz[0],B.y,xz[1]],u:B.uv,t:[0,0,0]};
   const known=bottom.get(key);
   if(known&&(abs(known.p[1]-B.y)>3e-8||known.u.some((n,i)=>abs(n-B.uv[i])>3e-8)))throw Error('old receiver seam discontinuity');
   const substrate=known??q0;bottom.set(key,substrate);
   if(!s||!active)return substrate;
   const [sx,W]=station(s,xz[1]),t=clamp(s.sign*(xz[0]-sx)/W);
   const exactRail=rail.get(key),f=t>1-2e-7?1:t<2e-7?0:t;
   const y=exactRail?.[1]??substrate.p[1]+.037*(1-f*f*(3-2*f));
   const out={p:[xz[0],y,xz[1]] as V3,u:substrate.u,t:[xz[1],f,modeName[x.role]] as V3};
   const prev=upper.get(key);
   if(prev){if(abs(prev.p[1]-y)>2e-8)throw Error("detached facet seam height differs");return prev;}
   upper.set(key,out);return out;
  };
  for(const tri of qtri(pp)){
   let [a,b,c]=tri,da=det(a,b,c);
   if(da>0)[b,c]=[c,b];
   const ps=[a,b,c] as const;
   const f=ps.map(v=>toPoint(v,true)) as unknown as Face;
   if(f.some(v=>!v))throw Error('detached geometry seam drift');top.push(f);
   neutral.push(ps.map(v=>toPoint(v,false)) as unknown as Face);
   const id=x.facet+':'+x.role;
   ar[id]=(ar[id]??0)+abs(da)*.5;
  }
 }
 const adj=new Map<string,{x:Vertex;y:Vertex;dirs:number;count:number}>();
 const weight=(x:Vertex,y:Vertex)=>{
  const [k,s]=edge(xyz(x.p),xyz(y.p));
  const p=adj.get(k)??{x,y,dirs:0,count:0};p.count++;p.dirs+=s;adj.set(k,p);
 };
 for(const f of top)for(let i=0;i<3;i++)weight(f[i],f[(i+1)%3]);
 // Up-facing shoulder contacts the exact existing elevated pavement.
 // Its inward skin and tiny terminal caps close the original floor cut
 // without covering the source asphalt from above.
 const railKeep=new Map<string,number>();
 const capEnds=new Set<string>();
 const caps:Face[]=[];
 for(const a of [...adj.values()]){
  if(a.count!==1)continue;
  const {x,y}=a,p=plan(x.p),r=plan(y.p),nearP=upper.get(xy(p)),nearR=upper.get(xy(r));
  if(nearP!==x&&nearP?.p!==x.p||nearR!==y&&nearR?.p!==y.p)continue;
  const recess=close(x.t[1],0)&&close(y.t[1],0),end=terminal(p,r);
  if(!recess&&!end)continue; // outside toe shares normal receiver edge
  const X=bottom.get(xy(p))!,Y=bottom.get(xy(r))!;
  // Wound in opposite direction along the selected road/shoulder edge.
  const terminalTri=(f:Face)=>{const v=f.map(a=>xyz(a.p));if(new Set(v).size===3)caps.push(f.map(a=>({...a,t:[a.t[0],a.t[1],0]})) as unknown as Face);};
  terminalTri([y,x,X]);terminalTri([y,X,Y]);
  const [k,dir]=edge(xyz(x.p),xyz(y.p));
  if(recess)railKeep.set(k,dir);
  if(end)capEnds.add(k);
 }
 // Area identities and pairwise typed edge relationships are tested below.
 const nearArea=Object.entries(ar).filter(([k])=>!k.endsWith(':receiver')).reduce((s,[,y])=>s+y,0);
 if(abs(nearArea-q.closedPlanAreaM2)>1e-8)throw Error('shoulder plan area closure');
 for(const [id]of cuts){
  if(abs(ar[id+':receiver']-q.areas[id].residual)>1e-7||
     abs(ar[id+':inner']+ar[id+':outer']-q.areas[id].collar)>1e-7)throw Error('old receiver plane area closure');
 }
 const expectRail=new Map(q.sides.flatMap(s=>s.directedRoadEdges.map(([a,b])=>edge(xyz(a),xyz(b)))));
 if(expectRail.size!==railKeep.size||[...expectRail].some(([k,dir])=>railKeep.get(k)!==-dir))
  throw Error('changed/same-winding Q750 shoulder seam subdivisions');
 if(capEnds.size!==8||caps.length>32||top.length>170)throw Error('unexpected contact/budget '+JSON.stringify([capEnds.size,caps.length,top.length]));
 for(const f of caps)for(let i=0;i<3;i++)weight(f[i],f[(i+1)%3]);
 const geomOuter=new Map<string,number>();
 for(const [,g]of cuts)for(let i=0;i<3;i++){
  const [k]=edge(xyz(g.xyz[i]),xyz(g.xyz[(i+1)%3]));
  geomOuter.set(k,(geomOuter.get(k)??0)+1);
 }
 const expectedOuter=new Set([...geomOuter].filter(([,num])=>num===1).map(([k])=>k)),actualOuter=new Set<string>();
 if(expectedOuter.size!==4)throw Error('not two shared original terrain faces');
 for(const [k,row]of adj){
  if(row.count===2&&row.dirs===0)continue;
  if(row.count!==1||!expectedOuter.has(k))throw Error('unpaired soil/substrate edge '+k);
  actualOuter.add(k);
 }
 if(actualOuter.size!==expectedOuter.size)throw Error('original uncut neighbor rails missing');
 return Object.freeze({oldFaces:Object.freeze([12196,12197]),neutral:geom(neutral),candidate:geom([...top,...caps]),
  proof:Object.freeze({topTriangles:top.length,neutralTriangles:neutral.length,capTriangles:caps.length,unalteredOuterEdges:actualOuter.size,
   railSegments:expectRail.size,terminalCrossSegments:capEnds.size,area:nearArea,surfaceHeightM:.037,
   ...Object.fromEntries(Object.entries(ar).map(([k,v])=>[k,v]))}),
  scope:'detached exact local grade only; do not attach it to the normal game'});
}

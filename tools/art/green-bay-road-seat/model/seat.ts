/** Detached Green Bay ribbon geometry. This module neither fetches nor knows
 * about a live aircraft or scene. It consumes authenticated actual original
 * float bytes; an admitted caller must prove the receiver/draw/pose first. */
import {BufferAttribute,BufferGeometry} from 'three';

export type Pt=readonly [number,number];
export type XYZ=readonly [number,number,number];
export type Triple<T>=readonly [T,T,T];
export type Floor=Readonly<{primitive:number;xyz:Triple<XYZ>}>;
export type Span=Readonly<{start:number;end:number}>;
export type Rail=Readonly<{xyz:XYZ;normal:XYZ;color:XYZ;edge:number;kind:number}>;
export type Piece=Readonly<{old:number;floor:number;vertices:Triple<Rail>;neutral:Triple<XYZ>;weight:Triple<number>}>;
export const rules=Object.freeze({height:.062,tolerance:.0005,minClearance:.04,maxVertical:1.10,xzTolerance:.0005,
 cuts:Object.freeze([.25,.5,.75] as const),firstPrimitive:1528,oldTriangles:14,maxExtraTriangles:250});
const f=Math.fround;
function fail(s:string):never{throw new Error('Green Bay road contact: '+s);}
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const xz=(p:XYZ):Pt=>[p[0],p[2]];
const distinct=(a:Pt,b:Pt)=>a[0]!==b[0]||a[1]!==b[1];
const cross=(a:Pt,b:Pt,c:Pt)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function bary(t:Triple<Pt>,p:Pt):Triple<number>{
 const [a,b,c]=t,m=cross(a,b,c);
 if(Math.abs(m)<1e-10)fail('degenerate parent');
 return[cross(b,c,p)/m,cross(c,a,p)/m,cross(a,b,p)/m];
}
const data=(v:Triple<number>,w:Triple<number>)=>v[0]*w[0]+v[1]*w[1]+v[2]*w[2];
const key=(p:Pt)=>p[0]+','+p[1];
const kEdge=(a:Pt,b:Pt)=>{const x=key(a),y=key(b);return x<y?x+'|'+y:y+'|'+x;};
const planes=(q:readonly Pt[])=>Array.from({length:q.length},(_,i)=>{const a=q[i],b=q[(i+1)%q.length];return (p:Pt)=>cross(a,b,p);});
function cleaned(poly:Pt[],cutToFloat=false){
 const out:Pt[]=[];
 for(const v of poly){
  const q=(cutToFloat?[f(v[0]),f(v[1])]:v) as Pt;
  if(!out.length||distinct(q,out[out.length-1]))out.push(q);
 }
 if(out.length>2&&!distinct(out[0],out[out.length-1]))out.pop();
 return out;
}
function half(poly:readonly Pt[],scalar:(p:Pt)=>number){
 const out:Pt[]=[];
 if(!poly.length)return out;
 let p=poly[poly.length-1],a=scalar(p);
 for(const q of poly){
  const b=scalar(q);
  if((a>=0)!==(b>=0)){
   const h=a/(a-b);
   out.push([p[0]+(q[0]-p[0])*h,p[1]+(q[1]-p[1])*h]);
  }
  if(b>=0)out.push(q);
  p=q;a=b;
 }
 return cleaned(out);
}
function area(q:readonly Pt[]){
 let sum=0;
 for(let i=1;i+1<q.length;i++)sum+=cross(q[0],q[i],q[i+1]);
 return Math.abs(sum)*.5;
}
function inside(t:Triple<Pt>,p:Pt){
 const w=bary(t,p);
 return Math.min(...w.map((v,i)=>{
  const a=t[(i+1)%3],b=t[(i+2)%3];
  return v*Math.abs(cross(...t))/Math.hypot(a[0]-b[0],a[1]-b[1]);
 }))>=-rules.xzTolerance;
}
function floorY(q:Floor,p:Pt){
 const b=bary(q.xyz.map(xz) as unknown as Triple<Pt>,p);
 return data([q.xyz[0][1],q.xyz[1][1],q.xyz[2][1]],b);
}
const triangleOf=(a:Pt,b:Pt,c:Pt):Triple<Pt>=>[a,b,c];
const difference=<K extends string>(a:Record<K,number>,b:Record<K,number>,names:readonly K[],e:number)=>names.some(k=>Math.abs(a[k]-b[k])>e);
const words=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.from(a).every((v,i)=>Object.is(v,b[i]));
const band=(old:number)=>old<2?'start':old>=12?'end':'core';
const param=(old:number,p:Triple<Pt>)=>{const source:Triple<number>=old%2===0?[0,0,1]:[1,0,1];return (v:Pt)=>data(source,bary(p,v));};
const transfer=(old:number,t:number)=>{
 if(band(old)==='core')return 1;
 const x=clamp(band(old)==='start'?t:1-t);
 return x*x*(3-2*x);
};
const shape=(g:BufferGeometry,n:string,ctor:typeof Float32Array|typeof Int8Array,item:number,count:number,normal=false)=>{
 const a=g.getAttribute(n);
 if(!(a instanceof BufferAttribute)||!(a.array instanceof ctor)||a.itemSize!==item||a.count!==count||a.normalized!==normal)
  fail('invalid old '+n);
 return a as BufferAttribute;
};
export function cutGreenBay(old:BufferGeometry,span:Span,sourceFloor:readonly Floor[]){
 if(old.index||old.indirect||old.groups.length||old.drawRange.start!==0||old.drawRange.count!==Infinity||
  Object.keys(old.morphAttributes).length||Object.keys(old.attributes).sort().join(',')!=='color,normal,position,roadSurface')
  fail('unexpected old ABI');
 const count=old.getAttribute('position').count;
 if(span.start!==rules.firstPrimitive*3||span.end-span.start!==rules.oldTriangles*3||span.end>=count||
  !sourceFloor.length||sourceFloor.length>75||new Set(sourceFloor.map(q=>q.primitive)).size!==sourceFloor.length)
  fail('unexpected owner range');
 const p=shape(old,'position',Float32Array,3,count),n=shape(old,'normal',Float32Array,3,count),
   c=shape(old,'color',Float32Array,3,count),t=shape(old,'roadSurface',Int8Array,2,count,true);
 const canonical=(v:number)=>f(Math.max(-1,v/127));
 const read=(i:number):Rail=>({xyz:[p.getX(i),p.getY(i),p.getZ(i)],normal:[n.getX(i),n.getY(i),n.getZ(i)],
  color:[c.getX(i),c.getY(i),c.getZ(i)],edge:canonical((t.array as Int8Array)[i*2]),kind:canonical((t.array as Int8Array)[i*2+1])});
 const parents=Array.from({length:rules.oldTriangles},(_,i):Triple<Rail>=>[read(span.start+i*3),read(span.start+i*3+1),read(span.start+i*3+2)]);
 const datum=parents[0][0],inputStation=[parents[0][0],parents[0][1]],outputStation=[parents.at(-1)![2],parents.at(-1)![0]];
 const oldOuter=[inputStation,outputStation];
 if(!parents.flat().every(v=>(v.edge===-1||v.edge===1)&&v.kind===canonical(64)&&words(v.color,datum.color)
  &&[...v.xyz,...v.normal].every(Number.isFinite)))fail('unexpected old paving role');
 const endpoints=new Map(oldOuter.flat().map(r=>[key(xz(r.xyz)),r]));
 const geometry=new Map<string,{oldY:number;newY:number;edge:number;w:number}>();
 const pieces:Piece[]=[];
 const witnesses=new Map<string,number>();
 const max={edgeRecode:0,xzIntrusion:0,sharedY:0,areaResidual:0,positiveOverlap:0,minYDiff:Infinity,maxYDiff:-Infinity,
  minClearance:Infinity,maxClearance:-Infinity,maxFullDeviation:0,minOldGap:Infinity,maxOldGap:-Infinity,originalProjectedM2:0};
 const hf=sourceFloor.map(q=>({q,p:q.xyz.map(xz) as unknown as Triple<Pt>}));
 if(hf.some(({p,q})=>!q.xyz.flat().every(Number.isFinite)||cross(...p)>=-1.e-10))
  fail('invalid actual terrain orientation or bytes');
 const fromFloor=(v:Pt)=>{
  // The point can be a rounded common edge. The floor is affine on
  // each real facet; all incident old faces are continuous there.
  for(const {p,q} of hf)if(Math.min(...bary(p,v))>=-1e-11)return floorY(q,v);
  fail('no original floor');
 };
 for(const [i,old] of parents.entries()){
  const flat=old.map(v=>xz(v.xyz)) as unknown as Triple<Pt>,signed=cross(...flat),phase=param(i,flat);
  if(signed>=-1.e-5)fail('old winding');
  const originalArea=area(flat);
  max.originalProjectedM2+=originalArea;
  let recovered=0;
  for(const {q,p:terrain} of hf){
   const clipped=planes(terrain).reduce((v,s)=>half(v,p=>-s(p)),[...flat]);
   if(area(clipped)<1.e-9)continue;
   const bands:Pt[][]=[];
   if(band(i)==='core')bands.push(clipped);
   else{
    const marks=[0,...rules.cuts,1];
    for(let r=0;r+1<marks.length;r++){
     const lo=marks[r],hi=marks[r+1];
     // Do not recut the literal outer/inner station via roundoff.
     const a=lo===0?clipped:half(clipped,v=>phase(v)-lo);
     bands.push(hi===1?a:half(a,v=>hi-phase(v)));
    }
   }
   for(const sub of bands){
    if(area(sub)<1.e-9)continue;
    const ring=cleaned(sub,true);
    for(let a=1;a+1<ring.length;a++){
     const w=triangleOf(ring[0],ring[a],ring[a+1]),orientation=cross(...w);
     if(!orientation)continue;
     if(orientation>=-1.e-10)fail('Float32 sliver changed winding');
     if(w.some(v=>!inside(flat,v)||!inside(terrain,v)))fail('roundoff changed physical support');
     const make=(v:Pt)=>{
      const b=bary(flat,v),terminal=endpoints.get(key(v));
      const oldY=terminal?terminal.xyz[1]:f(data([old[0].xyz[1],old[1].xyz[1],old[2].xyz[1]],b));
      const edge=terminal?terminal.edge:f(clamp((data([old[0].edge,old[1].edge,old[2].edge],b)+1)*.5)*2-1);
      const weight=terminal?0:transfer(i,phase(v));
      const height=fromFloor(v);
      if(height===undefined)fail('no authoritative floor under cut');
      const newY=terminal?oldY:f(oldY+(height!+rules.height-oldY)*weight);
      const proposed={oldY,newY,edge,w:weight},id=key(v),a=geometry.get(id);
      // Snap shared physical nodes to the same float words, checking closeness
      // to each old plane instead of silently permitting torn thin triangles.
      if(a&&difference(proposed,a,['oldY','newY','edge','w'],rules.tolerance))fail('inconsistent shared position or station');
      if(!a)geometry.set(id,proposed);
      if(a)max.sharedY=Math.max(max.sharedY,Math.abs(a.newY-proposed.newY));
      const y=a??proposed;
      const normal=old[0].normal; // each original stock primitive is flat-normal; keep the exact original words
      if(!old.every(r=>words(r.normal,normal)))fail('not a source-constant primitive normal');
      const z={xyz:[v[0],y.newY,v[1]] as XYZ,normal,color:old[0].color,edge:y.edge,kind:old[0].kind};
      return {z,w:y.w,p:[v[0],y.oldY,v[1]] as XYZ};
     };
     const v=w.map(make);
     const vertices=[v[0].z,v[1].z,v[2].z] as const;
     pieces.push({old:i,floor:q.primitive,vertices,neutral:[v[0].p,v[1].p,v[2].p],weight:[v[0].w,v[1].w,v[2].w]});
     recovered+=-orientation*.5;
    }
   }
  }
  max.areaResidual=Math.max(max.areaResidual,Math.abs(recovered-originalArea));
 }
 if(!pieces.length||pieces.length-parents.length>rules.maxExtraTriangles||max.areaResidual>.006)
  fail('unclean or unbounded replacement');
 // Positive full analytic floor overlay at every emitted vertex where all
 // overlapping affine triangle planes attain continuous extrema. No assumptions
 // from a handful of centreline or candidate corners.
 const incidence=new Map<string,{a:Rail;b:Rail}[]>();
 const stockEdge=new Map<string,{a:Rail;b:Rail}[]>();
 for(const [a,m] of [[parents,stockEdge],[pieces.map(v=>v.vertices),incidence]] as const)
  for(const group of a)for(let i=0;i<3;i++){
   const p=group[i],q=group[(i+1)%3],k=kEdge(xz(p.xyz),xz(q.xyz));
   const v=m.get(k)??[];v.push({a:p,b:q});m.set(k,v);
  }
 const boundary=[...stockEdge.values()].filter(x=>x.length===1).map(([v])=>v);
 const dist=(v:Pt,a:Pt,b:Pt)=>cross(a,b,v)/Math.hypot(b[0]-a[0],b[1]-a[1]);
 const onSegment=(v:Pt,a:Pt,b:Pt)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
  const arc=((v[0]-a[0])*dx+(v[1]-a[1])*dz)/L;
  return Math.abs(dist(v,a,b))<=rules.xzTolerance&&arc>=-rules.xzTolerance&&arc<=L+rules.xzTolerance;
 };
 const same=(a:Rail,b:Rail)=>words(a.xyz,b.xyz)&&Object.is(a.edge,b.edge)&&Object.is(a.kind,b.kind);
 let joined=0,unpaired=0;
 for(const v of incidence.values()){
  if(v.length===2){
   if(!same(v[0].a,v[1].b)||!same(v[0].b,v[1].a))fail('interior discontinuity');
   joined++;
  }else if(v.length===1){
   const [{a,b}]=v;
   const base=boundary.find(p=>onSegment(xz(a.xyz),xz(p.a.xyz),xz(p.b.xyz))&&onSegment(xz(b.xyz),xz(p.a.xyz),xz(p.b.xyz)));
   if(!base)fail('interior open edge');
   max.xzIntrusion=Math.max(max.xzIntrusion,Math.abs(dist(xz(a.xyz),xz(base.a.xyz),xz(base.b.xyz))),Math.abs(dist(xz(b.xyz),xz(base.a.xyz),xz(base.b.xyz))));
   unpaired++;
  }else fail('nonmanifold ribbon');
 }
 for(const [a,b] of oldOuter){
  const x=incidence.get(kEdge(xz(a.xyz),xz(b.xyz)));
  if(!x||x.length!==1||!(same(a,x[0].a)&&same(b,x[0].b)||same(a,x[0].b)&&same(b,x[0].a)))
   fail('changed or split whole terminal');
 }
 for(const [i,r] of parents.entries()){
  const pose=r.map(v=>xz(v.xyz)) as unknown as Triple<Pt>,piecesHere=pieces.filter(w=>w.old===i);
  for(const {p:q,q:terrain} of hf){
   const oldPart=planes(q).reduce((v,s)=>half(v,p=>-s(p)),[...pose]);
   if(area(oldPart)<1.e-9)continue;
   for(const v of oldPart){
    const oldY=data([r[0].xyz[1],r[1].xyz[1],r[2].xyz[1]],bary(pose,v)),gap=oldY-floorY(terrain,v);
    max.minOldGap=Math.min(max.minOldGap,gap);max.maxOldGap=Math.max(max.maxOldGap,gap);
   }
  }
  for(const [j,u] of piecesHere.entries()){
   const a=u.vertices.map(v=>xz(v.xyz)) as unknown as Triple<Pt>;
   const y=[u.vertices[0].xyz[1],u.vertices[1].xyz[1],u.vertices[2].xyz[1]] as const;
   for(const b of piecesHere.slice(j+1)){
    const flat=b.vertices.map(v=>xz(v.xyz)) as unknown as Triple<Pt>;
    const overlap=area(planes(flat).reduce((v,s)=>half(v,p=>-s(p)),[...a]));
    if(overlap>1.e-8)fail('overlapping Float32 primitives within old face');
    max.positiveOverlap=Math.max(max.positiveOverlap,overlap);
   }
   for(const v of u.vertices){
    const weights=bary(pose,xz(v.xyz)),oldY=data([r[0].xyz[1],r[1].xyz[1],r[2].xyz[1]],weights),
     oldEdge=data([r[0].edge,r[1].edge,r[2].edge],weights);
    max.edgeRecode=Math.max(max.edgeRecode,Math.abs(v.edge-oldEdge));max.minYDiff=Math.min(max.minYDiff,v.xyz[1]-oldY);
    max.maxYDiff=Math.max(max.maxYDiff,v.xyz[1]-oldY);
   }
   for(const {p:q,q:terrain} of hf){
    const intersection=planes(q).reduce((v,s)=>half(v,p=>-s(p)),[...a]);
    if(area(intersection)<1.e-11)continue;
    for(const v of intersection){
     const gap=data(y,bary(a,v))-floorY(terrain,v);
     max.minClearance=Math.min(max.minClearance,gap);max.maxClearance=Math.max(max.maxClearance,gap);
     if(band(i)==='core')max.maxFullDeviation=Math.max(max.maxFullDeviation,Math.abs(gap-rules.height));
    }
    const k=i+':'+terrain.primitive;
    witnesses.set(k,(witnesses.get(k)??0)+area(intersection));
   }
  }
 }
 if(max.edgeRecode>rules.tolerance||max.minClearance<rules.minClearance||max.maxFullDeviation>rules.tolerance||
  Math.max(Math.abs(max.minYDiff),Math.abs(max.maxYDiff))>rules.maxVertical)fail('original displacement/continuous grade or paint exceeded');
 return {pieces,parents,joined,unpaired,terminals:[[0,0],[13,2]] as const,diagnostic:{...max,areaByOriginalFaceAndReceiver:[...witnesses]}};
}

export type Arm='abi-only'|'recut-neutral'|'seat';
export function stageGreenBay(old:BufferGeometry,span:Span,pieces:readonly Piece[],mode:Arm){
 const p=old.getAttribute('position').array as Float32Array,n=old.getAttribute('normal').array as Float32Array,
  c=old.getAttribute('color').array as Float32Array,a=old.getAttribute('roadSurface').array as Int8Array;
 const add=mode==='abi-only'?0:pieces.length*3-(span.end-span.start);
 const g=new BufferGeometry(),pos=new Float32Array(p.length+add*3),normal=new Float32Array(n.length+add*3),
  col=new Float32Array(c.length+add*3),surface=new Float32Array(a.length+add*2);
 const normalized=(x:number)=>f(Math.max(-1,x/127));
 if(mode==='abi-only'){
  pos.set(p);normal.set(n);col.set(c);surface.set(Float32Array.from(a,normalized));
 }else{
  for(const [out,src,item] of [[pos,p,3],[normal,n,3],[col,c,3],[surface,a,2]] as const){
   const convert=(x:typeof src)=>src===a?Float32Array.from(x,normalized):x;
   out.set(convert(src.subarray(0,span.start*item)));
   out.set(convert(src.subarray(span.end*item)),(span.end+add)*item);
  }
  let k=span.start;
  for(const s of pieces)for(let j=0;j<3;j++,k++){
   const r=s.vertices[j];pos.set(mode==='seat'?r.xyz:s.neutral[j],k*3);
   normal.set(r.normal,k*3);col.set(r.color,k*3);surface.set([r.edge,r.kind],k*2);
  }
 }
 g.setAttribute('position',new BufferAttribute(pos,3)).setAttribute('normal',new BufferAttribute(normal,3))
  .setAttribute('color',new BufferAttribute(col,3)).setAttribute('roadSurface',new BufferAttribute(surface,2));
 g.computeBoundingSphere();
 return g;
}

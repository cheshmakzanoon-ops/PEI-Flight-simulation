/** Authored exterior study for four additional ordinary Charlottetown shells. */
import {Color, ShapeUtils, Vector2, Vector3} from 'three';
type Pt=[number,number,number];
type UV=[number,number];
type Tri={p:[Pt,Pt,Pt];n:Pt;c:Pt;uv:[UV,UV,UV];owner:number;start:number;role:string;wall?:number;rough?:number};
export const ORDINALS=[42,57,86,148] as const;
export type Ord=typeof ORDINALS[number];
export type Shape=Readonly<{ordinal:Ord;tri:Tri[];outline:UV[];grade:(x:number,z:number)=>number;}>;
export const looks={
 42:{label:'Buff masonry and mineral belt',paint:0x9b917d,trim:0xb3a48a,roof:0x62666a,eave:0x837e73,recess:0x685f51,glaze:0x526268,pitch:.182,lip:.136,fascia:.191,study:'warm mineral body, broad lighter sills, cool flat cap'},
 57:{label:'Fired-clay broad wing',paint:0x986f5f,trim:0xbaa08a,roof:0x665e53,eave:0x917a66,recess:0x64574c,glaze:0x4d5e62,pitch:.125,lip:.145,fascia:.202,study:'weathered restrained mineral red, limestone rhythm and cool paired glass'},
 86:{label:'Muted weatherboard return',paint:0x9ba69c,trim:0xb0b0a0,roof:0x525e58,eave:0x758878,recess:0x53655e,glaze:0x4c6066,pitch:.174,lip:.142,fascia:.147,study:'gray sea-green board and dark moss-charcoal flat cap'},
 148:{label:'Small steep gable',paint:0x9d9d96,trim:0xb1a99b,roof:0x444e54,eave:0x727d7f,recess:0x67716f,glaze:0x516469,pitch:.161,lip:.223,fascia:.149,study:'quiet gray shingle and heritage-neutral slate-colored gable'},
};
type Fixture=[at:number,w:number,y0:number,y1:number,kind:'single'|'paired'|'door'|'crown'];
const active:Record<Ord,readonly number[]>={42:[0,1,2,3,7,8,9],57:[0,1,2,3,6,9,10,11],86:[0,3,4,5,6,7],148:[0,1,2,3]};
const floors={
  42:[[1.12,2.54],[4.47,5.99],[7.65,9.16],[10.79,12.15]],
  57:[[1.20,2.87],[4.46,6.14],[7.60,9.22],[10.80,12.23]],
  86:[[1.03,2.61],[4.11,5.72],[7.20,8.65]],
 148:[[.97,2.62],[3.49,4.92]],
} as const;
const profiles=(id:Ord,L:number,side:number):Fixture[]=>{
 if(!active[id].includes(side)||L<3.9)return [];
 if(id===57&&(side===9||side===11)){
  // Wide body bays are intentionally not the same lattice as the old
  // stencil. Two sheltered lower groups, two middle piers, calmer upper.
  const front:Fixture[]=[
   [.14,3.48,1.05,2.91,'paired'],[.43,4.42,.93,2.99,'paired'],[.77,3.69,1.08,2.96,'paired'],
   [.12,2.84,4.42,6.22,'paired'],[.32,1.32,4.51,6.12,'single'],[.48,2.94,4.40,6.19,'paired'],[.73,3.03,4.48,6.19,'paired'],[.89,1.36,4.56,6.14,'single'],
   [.127,2.59,7.55,9.19,'paired'],[.323,1.50,7.61,9.12,'single'],[.489,2.79,7.57,9.22,'paired'],[.758,3.08,7.54,9.16,'paired'],
   [.185,2.26,10.71,12.20,'paired'],[.402,2.28,10.77,12.16,'paired'],[.682,2.79,10.74,12.20,'paired'],[.874,1.44,10.81,12.22,'single']
  ];return side===9?front:front.map(([x,w,a,b,k])=>[1-x,w,a,b,k]);
 }
 const cells=L<6.45?1:L<11.6?2:L<15.0?3:L<20.0?4:5;
 const dst=[];
 for(const [level,[bottom,top]] of floors[id].entries()){
  for(let k=0;k<cells;k++){
   // Leaving some stronger bays blank is deliberate: the wall reads as a
   // hierarchy, not equal repetitive pixels. Datum is not a surveyed storey.
   if(cells>=4&&((id===57&&level===0&&k===2)||(id===42&&level===3&&k===1)||(id===86&&level===1&&k===1)))continue;
   if(cells===2&&id===86&&level===0&&side===7&&k===1)continue;
   const stride=L/cells;
   const slide=(id===57&&level===0&&k===0?-.08:id===86&&side%2?.048:id===42&&k%2?.039:0);
   const wide=id===57?(level===0?k>2?2.74:2.42:k%2===0?2.26:1.42):id===42?(level===0?2.08:k%2===1?1.64:2.03):id===86?(level===0?2.17:1.6):level===0?2.38:1.33;
   const width=Math.min(wide,stride-1.17);
   dst.push([(k+.5+slide)/cells,width,bottom+(id===148&&k%2===1?.09:0),top,width>=2.0?'paired':'single'] as Fixture);
  }
 }
 return dst;
};
const xyz=(a:Vector3):Pt=>a.toArray() as Pt;
const parse=(n:number):Pt=>{const c=new Color(n);return [c.r,c.g,c.b];};
const lerp=(a:number,b:number,f:number)=>a+(b-a)*f;
const rgb=(a:Pt,b:Pt,f:number)=>a.map((n,i)=>lerp(n,b[i],f)) as Pt;
const ct=(x:UV,y:UV,z:UV)=>((y[0]-x[0])*(z[1]-x[1])-(y[1]-x[1])*(z[0]-x[0]));
const key=(p:Pt)=>p.map(v=>Object.is(v,-0)?0:v).join('/');
const same=(a:Pt,b:Pt)=>a.every((x,k)=>x===b[k]);
const norm=(p:Pt[]):Pt=>{
 const [a,b,c]=p.map(p=>new Vector3(...p));
 const x=b.sub(a).cross(c.sub(a));if(x.length()<=1e-9)throw Error('degenerate face');return xyz(x.normalize());
};
const inRing=(p:UV,ring:UV[])=>ring.reduce((n,[x,z],i)=>{
 const [a,b]=ring[(i+1)%ring.length];return n^Number((z>p[1])!==(b>p[1])&&p[0]<(a-x)*(p[1]-z)/(b-z)+x);
},0)!==0;
const brick=(x:number)=>1-.06*(x%3);
type Chart={stock:Tri;a:Pt;b:Pt;u:Pt;n:Pt;L:number;shape:Shape;side:number;points:UV[];vertices:Pt[];original:Tri[];left:number;right:number;}
type Opening={lo:number;hi:number;y0:number;y1:number;depth:number;kind:Fixture[4];grade:number};
const on=(w:Chart,u:number,y:number,deep=0):Pt=>{
 if(!deep){
  const i=w.points.findIndex(p=>p[0]===u&&p[1]===y);
  if(i>=0)return w.vertices[i];
 }
 return [w.a[0]+u*w.u[0]+deep*w.n[0],y,w.a[2]+u*w.u[2]+deep*w.n[2]];
};
const makeChart=(s:Shape, id:number, original:Tri[],vertices:Pt[],a:Pt,b:Pt):Chart=>{
 const d=new Vector3(b[0]-a[0],0,b[2]-a[2]),L=d.length(),u=xyz(d.normalize());
 let n:Pt=[-u[2],0,u[0]];
 if(!inRing([a[0]+u[0]*L*.5+n[0]*.04,a[2]+u[2]*L*.5+n[2]*.04],s.outline))n=n.map(x=>-x) as Pt;
 const points=vertices.map(p=>[same(p,a)||p[0]===a[0]&&p[2]===a[2]?0:p[0]===b[0]&&p[2]===b[2]?L:(p[0]-a[0])*u[0]+(p[2]-a[2])*u[2],p[1]] as UV);
 return {stock:original[0],a,b,u,n,L,shape:s,side:id,points,vertices,original,left:s.grade(a[0],a[2]),right:s.grade(b[0],b[2])};
};
const chartFloor=(w:Chart,s:number)=>lerp(w.left,w.right,s/w.L);
const wallChart=(s:Shape,side:number)=>{
 const a=s.tri[side*2],b=s.tri[side*2+1];
 if(!same(a.p[0],b.p[0])||!same(a.p[2],b.p[1])||a.role!=='stockWall'||b.role!=='stockWall')throw Error('source wall not a precise quad');
 return makeChart(s,side,[a,b],[a.p[0],a.p[1],a.p[2],b.p[2]],a.p[0],b.p[2]);
};
const signedArea=(p:UV[])=>p.reduce((n,q,i)=>{const r=p[(i+1)%p.length];return n+q[0]*r[1]-q[1]*r[0];},0)*.5;
function cuts(w:Chart,marks:Opening[],wall:Pt,name:string){
 const tri:Tri[]=[],reverseCut=signedArea(w.points)>0;
 const vert=(p:UV)=>[p[0],p[1]-chartFloor(w,p[0])] as UV;
 const add=(q:[UV,UV,UV],d:[number,number,number],role:string,c:Pt,desired?:Pt)=>{
  let p=q.map((a,i)=>on(w,a[0],a[1],d[i])) as Tri['p'];
  let nu=norm(p),uv=q.map(vert) as Tri['uv'];
  if(desired?new Vector3(...nu).dot(new Vector3(...desired))<0:reverseCut){p=[p[0],p[2],p[1]];uv=[uv[0],uv[2],uv[1]];nu=nu.map(k=>-k) as Pt;}
  tri.push({...w.stock,p,n:nu,uv,c,wall:w.side,role});
 };
 const quad=(a:UV,b:UV,c:UV,d:UV,depth:[number,number,number,number],role:string,col:Pt)=>{
  add([a,b,c],[depth[0],depth[1],depth[2]],role,col);add([a,c,d],[depth[0],depth[2],depth[3]],role,col);
 };
 const rect=(a:number,b:number,c:number,d:number)=>[[a,c],[a,d],[b,d],[b,c]] as UV[];
 if(!marks.length){
  for(const q of w.original)tri.push({...q,role:name,wall:w.side,c:wall,uv:q.p.map(p=>{
   const u=(p[0]-w.a[0])*w.u[0]+(p[2]-w.a[2])*w.u[2]; return [u,p[1]-chartFloor(w,u)];
  }) as Tri['uv']});
  return tri;
 }
 const rule=looks[w.shape.ordinal],trim=parse(rule.trim),join=parse(rule.recess),glaze=parse(rule.glaze);
 const holes=marks.map(t=>rect(t.lo,t.hi,t.y0,t.y1));
 const rings=[w.points,...holes];
 const nodes=rings.flat(),fs=ShapeUtils.triangulateShape(w.points.map(p=>new Vector2(...p)),
  holes.map(q=>q.map(p=>new Vector2(...p))));
 let a=0;
 // Earcut returns CCW irrespective of sign. Match the exact existing plane orientation.
 const sign=Math.sign(signedArea(w.points));
 for(const [i,j,k] of fs){
  const c=ct(nodes[i],nodes[j],nodes[k]);if(Math.abs(c)<1e-8)throw Error(`zero cut ${w.shape.ordinal}/${w.side}: ${JSON.stringify([nodes[i],nodes[j],nodes[k]])}`);
  a+=Math.abs(c)*.5;
  add((Math.sign(c)===sign?[nodes[i],nodes[j],nodes[k]]:[nodes[i],nodes[k],nodes[j]]) as [UV,UV,UV],[0,0,0],name,wall,w.stock.n);
 }
 if(Math.abs(a+holes.reduce((p,q)=>p+Math.abs(signedArea(q)),0)-Math.abs(signedArea(w.points)))>1e-6)
  throw Error('cut is not an exact subtraction');
 for(let i=0;i<marks.length;i++){
  const m=marks[i],Q=holes[i];
  if(m.kind==='crown'){
   const in1=rect(m.lo+.037,m.hi-.037,m.y0+.038,m.y1-.028);
   for(let k=0;k<4;k++){
    const j=(k+1)%4;
    quad(Q[k],Q[j],in1[j],in1[k],[0,0,m.depth,m.depth],k===3?'reveal':'cornice',rgb(wall,join,k===3?.42:.32));
   }
   quad(in1[0],in1[1],in1[2],in1[3],[m.depth,m.depth,m.depth,m.depth],'cornice',rgb(wall,join,.57));
   continue;
  }
  const in1=rect(m.lo+.071,m.hi-.071,m.y0+.051,m.y1-.058);
  const in2=rect(m.lo+.132,m.hi-.132,m.y0+.101,m.y1-.109);
  if(w.shape.ordinal===57){
   // Mid-distance geometry: the same aperture and recessed plane, with
   // one continuously joined frame rim and no subpixel glazing bars.
   for(let k=0;k<4;k++){
    const j=(k+1)%4;
    quad(Q[k],Q[j],in2[j],in2[k],[0,0,m.depth,m.depth],'trim',trim.map(x=>x*brick(k)) as Pt);
   }
   const back=m.kind==='door'?rgb(wall,join,.64):rgb(glaze,[.15,.179,.19],.14);
   quad(in2[0],in2[1],in2[2],in2[3],[m.depth,m.depth,m.depth,m.depth],m.kind==='door'?'door':'pane',back);
   continue;
  }
  const low=in2[0][1],high=in2[1][1],x0=in2[0][0],x1=in2[2][0],mid=(x0+x1)*.5;
  const midy=low+(high-low)*(m.kind==='door'?.71:.516);
  const X=m.kind==='paired'?[x0,mid-.046,mid+.046,x1]:[x0,x1];
  const Y=[low,midy-.023,midy+.035,high];
  const cuts=[
   Y.slice(1,-1).map(y=>[x0,y] as UV),X.slice(1,-1).map(x=>[x,high] as UV),
   Y.slice(1,-1).reverse().map(y=>[x1,y] as UV),X.slice(1,-1).reverse().map(x=>[x,low] as UV)
  ];
  // Remain topologically joined around every sill at all back partitions.
  for(let k=0;k<4;k++){
   const j=(k+1)%4;
   quad(Q[k],Q[j],in1[j],in1[k],[0,0,.067,.067],'reveal',rgb(wall,join,k===1?.64:.45));
   const v=[in1[k],in1[j],in2[j],...cuts[k].slice().reverse(),in2[k]];
   for(let f=1;f<v.length-1;f++)add([v[0],v[f],v[f+1]],[.067,f===1?.067:m.depth,m.depth],'trim',trim.map(x=>x*brick(k)) as Pt);
  }
  for(let j=0;j<X.length-1;j++)for(let k=0;k<Y.length-1;k++){
   const role=k===1||X.length===4&&j===1?'trim':m.kind==='door'&&k===0?'door':'pane';
   const c=role==='pane'?rgb(glaze,[.15,.179,.19],k===2?.23:.105):role==='trim'?trim:rgb(wall,join,.64);
   const P=rect(X[j],X[j+1],Y[k],Y[k+1]);
   quad(P[0],P[1],P[2],P[3],[m.depth,m.depth,m.depth,m.depth],role,c);
  }
 }
 return tri;
}
function findOpen(w:Chart):Opening[]{
 const out:Opening[]=[];
 const top=Math.min(w.points[1][1],w.points[2][1]);
 for(const [f,width,y0,y1,kind] of profiles(w.shape.ordinal,w.L,w.side)){
  const lo=w.L*f-width/2,hi=lo+width,d=w.shape.ordinal===57?.308:w.shape.ordinal===42?.272:w.shape.ordinal===86?.225:.235;
  if(lo<.45||w.L-hi<.39)throw Error(`fit sides ${w.shape.ordinal}/${w.side}`);
  let grade=-Infinity;
  for(let i=0;i<=14;i++){
   const q=on(w,lerp(lo,hi,i/14),0,d);
   if(!inRing([q[0],q[2]],w.shape.outline))throw Error('inset outside perimeter');
   grade=Math.max(grade,w.shape.grade(q[0],q[2]));
  }
  const fine=.033+.028*Math.sin((out.length+1)*1.839);
  const y=grade+y0+fine,t=Math.min(grade+y1+fine*.73,top-.54-fine*.04);
  if(t-y<1.02)continue;
  if(out.some(a=>a.lo-.16<hi&&a.hi+.16>lo&&a.y0-.14<t&&a.y1+.14>y))
   throw Error(`opening collision ${w.shape.ordinal}/${w.side}-${[lo,hi,y,t]}`);
  out.push({lo,hi,y0:y,y1:t,kind,depth:d,grade});
 }
 if(w.L>=5.65&&active[w.shape.ordinal].includes(w.side)){
  const lo=.48,hi=w.L-.48,depth=w.shape.ordinal===148?.135:.147,base=top-.403,peak=top-.107;
  if([.001,.25,.50,.75,.999].every(f=>{
   const b=on(w,lerp(lo,hi,f),base,depth);
   return inRing([b[0],b[2]],w.shape.outline);
  }))out.push({lo,hi,y0:base,y1:peak,kind:'crown',depth,grade:top});
 }
 return out;
}
export function assemble(shape:Shape){
 const N=shape.outline.length, b=N*2;
 if(N<4||shape.tri.length<=b||shape.tri.slice(0,b).some(t=>t.role!=='stockWall')||
   !shape.tri.slice(b).some(t=>t.role==='stockRoof'))throw Error('not the known rendered source shell topology');
 const L=looks[shape.ordinal],body=parse(L.paint),cap=parse(L.roof);
 const w=Array.from({length:N},(_,i)=>wallChart(shape,i));
 const wall=w.map(q=>{const openings=findOpen(q);return {chart:q,opening:openings,tri:cuts(q,openings,body,'body')};});
 const attic=shape.tri.slice(b).filter(q=>q.role==='stockWall').map((t,j)=>{
  const [p,q,r]=t.p,tmp=makeChart(shape,N+j,[t],t.p,p,q);
  const peak=tmp.points[2][1],eave=p[1],mid=tmp.points[2][0],m:Opening[]=[];
  if(shape.ordinal===148){
   const lo=mid-.77,hi=mid+.77,h=eave+.44,top=eave+1.78;
   for(const x of [lo,hi]){
    if(peak-Math.abs(x-mid)*(peak-eave)/Math.min(mid,tmp.L-mid)<top+.24)throw Error('attic opening lacks head clearance');
    if(!inRing(on(tmp,x,top,.218).filter((x,i)=>i!==1) as UV,shape.outline))throw Error('attic backing outside');
   }
   m.push({lo,hi,y0:h,y1:top,depth:.218,kind:'single',grade:eave});
  }
  return {chart:tmp,opening:m,tri:cuts(tmp,m,rgb(body,parse(L.recess),.18),'gable')};
 });
 const bank=shape.tri.slice(b).filter(t=>t.role==='stockRoof').map(t=>({...t,role:'roof',c:cap}));
 return {ordinal:shape.ordinal,wall:[...wall,...attic],bank,casing:{maximum:0},tri:[...wall.flatMap(q=>q.tri),...attic.flatMap(q=>q.tri),...bank]};
}

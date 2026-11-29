/** Original detached interpretive artwork. No current-scene types or assets. */
import * as T from 'three';
import {eave, inner, roofGroup, roofAt, stations, canopyY, measured, normals, origin, scale, sum, sub, horiz, dot, det, point, type Inset, type XY, type V, type Tri} from './envelope.ts';
import {Batch,materials,partNames,color,seed,type Part} from './batch.ts';
export {point};
export const STUDIO_FLOOR_LOCAL_Y=-3.75;
const B=STUDIO_FLOOR_LOCAL_Y, plinth=.93;
const roofInsetSurface=.044;
type Hole={x0:number;x1:number;y0:number;y1:number;kind:'window'|'door'};
type Wall={p:XY;q:XY;dir:XY;n:XY;len:number;side:number;open:Hole[]};
type Pane={side:number;center:V;outward:V};
export type StudioReport={
 inset:number; foot:number; roofOrigin:readonly number[]; measuredRoofFaces:36; closureFaces:6;
 wallPlaneInwardDistanceM:number[]; bodyRing:XY[]; apertureCounts:number[]; paneCentres:Pane[];
 trimmedSoffitPlan:MReport; bodyTriangles:Record<Part,number>; braceGates:BraceGate[];
};
type MReport={panels:number;fasciaRuns:number;minimumDesignSeparationM:number};
type BraceGate={face:number;station:number;outerReach:number;upperPadMinClearance:number;socketPenetration:number;diagonalPointCount:number;trimMarginFromOpeningM:number};
const xz=(w:Wall,u:number,d=0)=>sum(w.p,sum(scale(w.dir,u),scale(w.n,d)));
const at=(w:Wall,u:number,y:number,d=0):V=>{const [x,z]=xz(w,u,d);return [x,y,z]};
const n3=(m:XY):V=>[m[0],0,m[1]];
const inout=(w:Wall)=>n3(w.n);
const opposite=(w:Wall)=>n3(scale(w.n,-1));
const H=(m:Wall,x:number,d=0)=>roofAt(xz(m,x,d));
const width=(r:Hole)=>r.x1-r.x0;
const area=(ps:V[])=>Math.abs(ps.reduce((acc,a,i)=>{const b=ps[(i+1)%ps.length];return acc+a[0]*b[2]-b[0]*a[2]},0))*.5;
function trim(ps:V[],k:(v:V)=>number){
 const out:V[]=[];
 for(let j=0;j<ps.length;j++){
  const a=ps[j],b=ps[(j+1)%ps.length],s=k(a),t=k(b);
  if(s>=0)out.push(a);
  if((s>=0)!==(t>=0)){const u=s/(s-t);out.push(a.map((x,i)=>x+(b[i]-x)*u)as V);}
 }
 return out;
}
function aperture(w:Wall,centre:number,span:number,low:number,high:number,kind:Hole['kind']):Hole{
 const x=w.len*centre,y0=B+low,y1=B+high;
 if(x-span*.5<.42||x+span*.5>w.len-.42||y1+.26>H(w,x))throw Error('Opening exceeds hypothetical wall panelling');
 return {x0:x-span*.5,x1:x+span*.5,y0,y1,kind};
}
function stockWalls(inset:Inset){
 const p=inner(inset);
 const walls=p.map((a,k)=>{
  const b=p[(k+1)%4],v=sub(b,a),d=Math.hypot(...v);
  return {p:a,q:b,dir:scale(v,1/d),n:normals[k],len:d,side:k,open:[]}as Wall;
 });
 for(const w of walls){
  const rows=w.side===0?[.16,.345,.655,.855]:w.side===2?[.30,.697]:[.32,.71];
  for(const x of rows)w.open.push(aperture(w,x,w.side===0?1.14:w.side===2?1.04:.94,1.085,3.26,'window'));
  if(w.side===0)w.open.push(aperture(w,.508,1.47,.001,3.343,'door'));
  w.open.sort((a,b)=>a.x0-b.x0);
  if(w.open.some((a,i)=>i>0&&a.x0-w.open[i-1].x1<.39))throw Error('Hypothetical recess alignment overlaps');
 }
 return walls;
}
function pickFace(p:XY):Tri{
 const x=measured.map(t=>({t,y:canopyY(t,p,3e-8)})).filter(x=>x.y!==undefined).sort((a,b)=>b.y!-a.y!)[0];
 if(!x)throw Error('Wall section lacks confirmed actual roof plane');return x.t;
}
function finishLayer(t:Batch,w:Wall,a:number,b:number,y0:number,y1:number,d:number,c:number){
 if(b-a<.00008||y1-y0<.00008)return;
 t.quad(at(w,a,y0,d),at(w,b,y0,d),at(w,b,y1,d),at(w,a,y1,d),inout(w),color(c),[[a*.81,y0*.75],[b*.81,y0*.75],[b*.81,y1*.75],[a*.81,y1*.75]]);
}
function box(t:Batch,w:Wall,a:number,b:number,y0:number,y1:number,d0:number,d1:number,c:number,variation=1){
 if(b-a<1e-5||y1-y0<1e-5||d1-d0<1e-5)return;
 const A=at(w,a,y0,d0),C=at(w,b,y0,d0),D=at(w,b,y1,d0),E=at(w,a,y1,d0),P=at(w,a,y0,d1),Q=at(w,b,y0,d1),R=at(w,b,y1,d1),S=at(w,a,y1,d1);
 const q=(p0:V,p1:V,p2:V,p3:V,n:V,mult=1,p0uv:XY=[a*.96,y0*.82],p1uv:XY=[b*.96,y0*.82],p2uv:XY=[b*.96,y1*.82],p3uv:XY=[a*.96,y1*.82])=>
  t.quad(p0,p1,p2,p3,n,color(c,variation*mult),[p0uv,p1uv,p2uv,p3uv]);
 const uu:V=[w.dir[0],0,w.dir[1]],un=uu.map(i=>-i)as V;
 q(P,Q,R,S,inout(w));q(A,C,D,E,opposite(w),.90);
 q(A,P,S,E,un,.94,[d0,y0],[d1,y0],[d1,y1],[d0,y1]);q(C,Q,R,D,uu,1.02,[d0,y0],[d1,y0],[d1,y1],[d0,y1]);
 q(E,D,R,S,[0,1,0],1.045,[a,d0],[b,d0],[b,d1],[a,d1]);q(A,C,Q,P,[0,-1,0],.88,[a,d0],[b,d0],[b,d1],[a,d1]);
}
function wallFill(g:Record<Part,Batch>,w:Wall){
 const D=-.010;
 const cut=[...stations(xz(w,0,D),xz(w,w.len,D)).map(t=>t*w.len),...w.open.flatMap(r=>[r.x0,r.x1]),.003,w.len-.003].sort((i,j)=>i-j)
   .filter((x,i,a)=>i===0||x-a[i-1]>2e-6);
 let cap=Infinity;
 for(let i=0;i+1<cut.length;i++){
  const x0=cut[i],x1=cut[i+1],m=(x0+x1)*.5;
  const set=pickFace(xz(w,m,D));
  const hi0=canopyY(set,xz(w,x0,D),-1)!-.041,hi1=canopyY(set,xz(w,x1,D),-1)!-.041;
  cap=Math.min(cap,hi0,hi1);
  const r=w.open.find(b=>b.x0<m&&m<b.x1);
  if(r){
   finishLayer(g.substrate,w,x0,x1,B,r.y0,-.010,0x8b8878);
  }
  const base=r?.y1??B;
  const a=at(w,x0,base,-.010),b=at(w,x1,base,-.010),c=at(w,x1,hi1,-.010),d=at(w,x0,hi0,-.010);
  g.substrate.quad(a,b,c,d,inout(w),color(0x9b9582),[[x0,base],[x1,base],[x1,hi1],[x0,hi0]]);
 }
 return cap;
}
function spans(h:Hole[],lo:number,hi:number,js:number,je:number):[number,number][]{
 let a:[[number,number]]|[number,number][]=[[lo,hi]];
 for(const z of h)if(je>z.y0&&js<z.y1){
  const q:[number,number][]=[];
  for(const [l,r]of a){
   if(z.x0>=r||z.x1<=l)q.push([l,r]);else{if(l<z.x0)q.push([l,z.x0]);if(z.x1<r)q.push([z.x1,r]);}
  }a=q;
 }
 return a;
}
function woodShell(g:Record<Part,Batch>,w:Wall,cap:number){
 const edge=.026,bot=B+plinth+.066,top=cap-.088,ex=.137;
 if(top-bot<2.5)throw Error('Invalid station wall proportions');
 for(let i=0,x=edge;x<w.len-edge;i++){
  const wide=.125+.022*seed(1909+i*53+w.side*9),b=Math.min(w.len-edge,x+wide-.0018),step=[B+.033,B+plinth+.044],lev=[...step,...w.open.flatMap(r=>[r.y0,r.y1]).filter(v=>v>step[0]&&v<step[1])].sort((x,y)=>x-y);
  for(let k=0;k<lev.length-1;k++)for(const [l,r]of spans(w.open,x,b,lev[k],lev[k+1])){
   const c=0x839092,off=.011+.008*seed(i*29+w.side*677);
   box(g.slate,w,l,r,lev[k],lev[k+1],-.006,off,c,.88+.20*seed(i*37+w.side*446));
  }x+=wide;
 }
 for(let row=0;bot+row*ex<top;row++){
  const lo=bot+row*ex+0.001,hi=Math.min(top,lo+.139),k0=104729+(w.side+1)*8099+row*68707;
  for(let i=0,x=edge-.18*seed(k0);x<w.len-edge;i++){
   const k=k0+i*97,wide=.153+.169*seed(k),x0=Math.max(edge,x+.001),x1=Math.min(w.len-edge,x+wide-.0018);
   if(x0<x1){
    const stops=[lo,hi,...w.open.flatMap(r=>[r.y0,r.y1]).filter(v=>v>lo&&v<hi)].sort((x,y)=>x-y);
    for(let j=0;j<stops.length-1;j++)for(const [a,b]of spans(w.open,x0,x1,stops[j],stops[j+1])){
     if(b-a<.002)continue;
     const c=0xe0dcc8,lum=.884+.21*seed(k+12),dy=hi-lo;
     const y0=stops[j],y1=stops[j+1],D=.020+.007*seed(k+44),d0=.006+D*(1-(y0-lo)/dy),d1=.006+D*(1-(y1-lo)/dy);
     const A=at(w,a,y0,d0),P=at(w,b,y0,d0),J=at(w,b,y1,d1),M=at(w,a,y1,d1);
     const S=seed(k+80),K=seed(k+964);
     const u0=S,u1=S+(b-a)*2.25,v0=K,v1=K+(y1-y0)*2.19;
     g.shingles.quad(A,P,J,M,inout(w),color(c,lum),[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
     if(j===0&&y0===lo){
      g.shingles.quad(at(w,a,y0,.005),at(w,b,y0,.005),P,A,[0,-1,0],color(c,lum*.78),[[u0,0],[u1,0],[u1,.05],[u0,.05]]);
     }
    }
   }
   x+=wide;
  }
 }
 for(const [a,b]of spans(w.open,edge,w.len-edge,B+plinth-.055,B+plinth+.085)){
  box(g.frame,w,a,b,B+plinth-.055,B+plinth+.04,-.038,.052,0x3d5149,.95);
  box(g.frame,w,a,b,B+plinth+.038,B+plinth+.077,-.011,.076,0x536356,1.04);
 }
 for(const [a,b]of spans(w.open,edge,w.len-edge,B+.02,B+.113))box(g.frame,w,a,b,B+.024,B+.095,-.03,.039,0x495b54,.86);
 // Narrow upper muted frieze terminates the boards cleanly below the source roof's measured underside.
 for(const [a,b]of spans(w.open,edge,w.len-edge,top-.02,top+.072))box(g.frame,w,a,b,top-.02,top+.071,-.026,.039,0x767d6d);
 // A small grounded corner-stile on each wall only. No change to approved flight owners.
 for(const [a,b]of [[.022,.146],[w.len-.146,w.len-.022]]){
  const y1=Math.min(cap-.132,H(w,(a+b)*.5,.065)-.09);
  box(g.frame,w,a,b,B+.016,y1,-.043,.051,0x52635a,1.01);
 }
}
function carveLiner(g:Record<Part,Batch>,w:Wall,r:Hole){
 const D=-.19,A=at(w,r.x0,r.y0,0),C=at(w,r.x1,r.y0,0),F=at(w,r.x1,r.y1,0),Q=at(w,r.x0,r.y1,0),
  B=at(w,r.x0,r.y0,D),E=at(w,r.x1,r.y0,D),G=at(w,r.x1,r.y1,D),K=at(w,r.x0,r.y1,D);
 const c=color(0x45534c);
 g.frame.quad(A,Q,K,B,n3(w.dir),c);g.frame.quad(C,E,G,F,n3(scale(w.dir,-1)),c);
 g.frame.quad(Q,F,G,K,[0,-1,0],c);g.frame.quad(A,B,E,C,[0,1,0],color(0x566459));
 finishLayer(g.substrate,w,r.x0,r.x1,r.y0,r.y1,D-.011,0x333f38);
}
function sash(g:Record<Part,Batch>,w:Wall,r:Hole,panes:Pane[]){
 carveLiner(g,w,r);
 const aw=r.x0+.100,bw=r.x1-.100,y0=r.y0+.101,y1=r.y1-.095,ym=(y0+y1)*.5;
 for(const a of [r.x0-.055,r.x1-.035])box(g.frame,w,a,a+.096,r.y0-.066,r.y1+.101,-.086,.053,0x485e51,.94);
 box(g.frame,w,r.x0-.074,r.x1+.080,r.y1-.008,r.y1+.093,-.090,.079,0x42584c);
 box(g.frame,w,r.x0-.123,r.x1+.127,r.y0-.071,r.y0+.015,-.073,.109,0x4a5d51);
 box(g.frame,w,r.x0-.130,r.x1+.133,r.y0-.057,r.y0-.025,-.017,.130,0x667368);
 for(let f=0;f<2;f++){
  const h0=f?ym:y0,h1=f?y1:ym,s=f?-.112:-.089,d=(bw-aw)/3,h=(h1-h0)/3;
  for(let y=0;y<3;y++)for(let x=0;x<3;x++){
   const l=aw+x*d,p=h0+y*h;box(g.pane,w,l+.011,l+d-.011,p+.011,p+h-.011,s-.006,s,0x3e4948, .97+.05*seed(717+x*97+y*827));
   panes.push({side:w.side,center:at(w,l+d/2,p+h/2,s),outward:inout(w)});
  }
  for(let i=0;i<=3;i++){
   const x=aw+i*d,th=i===0||i===3?.041:.024;
   box(g.frame,w,x-th*.5,x+th*.5,h0-.024,h1+.024,s-.026,s+.025,0x5d6b5d);
   if(i===1||i===2)box(g.frame,w,x-.006,x+.006,h0-.002,h1+.003,s+.020,s+.033,0x728073);
  }
  for(let i=0;i<=3;i++){
   const y=h0+i*h,th=i===0||i===3?.045:.026;
   box(g.frame,w,aw-.018,bw+.018,y-th*.5,y+th*.5,s-.026,s+.025,0x5b685d);
  }
 }
 box(g.frame,w,aw-.026,bw+.028,ym-.026,ym+.028,-.11,-.028,0x526257,1.02);
}
function doorway(g:Record<Part,Batch>,w:Wall,r:Hole){
 carveLiner(g,w,r);
 const x=r.x0+.093,y=r.x1-.093,L=B+.04,H=r.y1-.09,head=H-.51;
 box(g.frame,w,x,y,L,H,-.152,-.115,0x344b43);
 for(const s of [r.x0-.057,r.x1-.034])box(g.frame,w,s,s+.102,L,r.y1+.10,-.103,.064,0x465d53,.89);
 box(g.frame,w,r.x0-.070,r.x1+.071,r.y1-.017,r.y1+.082,-.09,.077,0x4e6559);
 box(g.frame,w,x-.011,y+.011,head-.067,head+.037,-.125,-.057,0x56685a);
 for(const [a,b]of [[x+.049,x+.161],[y-.161,y-.049]])box(g.frame,w,a,b,L,head-.029,-.123,-.060,0x556b5b);
 const c=(x+y)*.5;
 box(g.frame,w,c-.039,c+.039,L,head-.035,-.122,-.059,0x5b6b5d);
 for(const h of [L+.03,L+.65,L+1.45,head-.11])box(g.frame,w,x+.09,y-.09,h,h+.085,-.12,-.071,0x526758);
 for(let i=0;i<3;i++){
  const a=x+.055+(y-x-.11)*i/3,b=x+.055+(y-x-.11)*(i+1)/3;
  box(g.pane,w,a+.005,b-.008,head+.049,H-.026,-.096,-.085,0x38464a);
  if(i>0)box(g.frame,w,a-.014,a+.015,head+.017,H-.010,-.104,-.045,0x56695a);
 }
 box(g.frame,w,r.x0-.062,r.x1+.064,B+.016,B+.059,-.146,.09,0x6c685a,.95);
 box(g.iron,w,c+.38,c+.416,B+1.22,B+1.29,-.085,-.028,0x9b7f4e,.90);
}
const profile:[[number,number],...[number,number][]]=[
 [2.28,.105],[2.28,.158],[2.34,.176],[2.41,.196],[2.47,.229],
 [2.59,.352],[2.76,.568],[2.86,.702],[2.892,.770],[2.907,.853],
 [2.918,.918],[2.971,.918],[2.972,.692],[2.945,.621],[2.915,.576],
 [2.87,.542],[2.70,.403],[2.57,.279],[2.49,.188],[2.46,.105]
];
function foldBracket(g:Record<Part,Batch>,w:Wall,x:number,i:number,inset:Inset,guards:BraceGate[]){
 const margin=Math.min(...w.open.map(h=>Math.max(h.x0-x,x-h.x1)));
 if(margin<.255)throw Error('Bar or bracing obscures a deliberately unaltered studio sash aperture');
 const reach=inset*.872, outer=roofAt(xz(w,x,reach)), amount=1.23+((i%2)*.025);
 const translated=profile.map(([h,d]):XY=>[-.034+(d-.105)/(.918-.105)*(reach+.034),
  outer-.057+(h-2.972)/(.692)*amount]);
 const contour=translated.map(([d,y])=>new T.Vector2(d,y));
 const cuts=T.ShapeUtils.triangulateShape(contour,[]);
 if(cuts.length!==profile.length-2)throw Error('A filled or self-intersecting timber brace');
 const color0=color(0x47594f,.925+.108*seed(i*153+w.side*233));
 const span=.123,uu:V=[w.dir[0],0,w.dir[1]],neg=uu.map(n=>-n)as V;
 const V=(j:number,s:number)=>at(w,s,translated[j][1],translated[j][0]);
 const size=contour.length;
 for(const [a,b,c]of cuts){
  const uv=[a,b,c].map(i=>[(translated[i][0]+.04)*1.91,(translated[i][1]+2)*.75]as XY);
  g.brace.tri(V(a,x-span*.5),V(b,x-span*.5),V(c,x-span*.5),neg,color0,uv);
  g.brace.tri(V(a,x+span*.5),V(b,x+span*.5),V(c,x+span*.5),uu,color0,uv);
 }
 const sign=T.ShapeUtils.area(contour)<0?-1:1;
 for(let j=0;j<size;j++){
  const k=(j+1)%size,n=sub(translated[k],translated[j]);
  const nx=n[1]*sign,ny=-n[0]*sign;
  const nn:V=[w.n[0]*nx,ny,w.n[1]*nx];
  g.brace.quad(V(j,x-span*.5),V(k,x-span*.5),V(k,x+span*.5),V(j,x+span*.5),nn,color0.clone().multiplyScalar(.90));
 }
 const base=Math.min(...translated.map(t=>t[1])),top=roofAt(xz(w,x,.049))-.067;
 box(g.frame,w,x-.080,x+.080,base-.267,top,-.050,.077,0x495c50, .88+.09*seed(i+529));
 box(g.frame,w,x-.075,x+.075,base-.194,base+.039,.040,.097,0x586a5b);
 const padXY=[[x-.084,reach-.085],[x+.084,reach-.085],[x+.084,reach+.044],[x-.084,reach+.044]];
 const roofValues=padXY.map(([x,d])=>roofAt(xz(w,x,d)));
 const min=Math.min(...roofValues),maximum=Math.max(...roofValues);
 if(maximum-min>.14)throw Error('Bearing is ambiguous on a roof step');
 // The shaped pad follows one supporting old plane, not its highest edge.
 const seat=pickFace(xz(w,x,reach));
 const flatBottom=outer-.162,padTops=padXY.map(([x,d])=>canopyY(seat,xz(w,x,d),-1)!-.026);
 for(const i of [0,1,2,3]){
  if(!Number.isFinite(padTops[i])||Math.abs(padTops[i]+.026-roofValues[i])>.0000005)throw Error('Lapped bearing pad straddles two roof faces');
 }
 const topC=padXY.map(([x,d],i)=>at(w,x,padTops[i],d)),botC=padXY.map(([x,d])=>at(w,x,flatBottom,d));
 let exactSeatArea=0;
 for(const tr of measured){
  let poly=[...tr];const sd=(p:V)=>dot(sub(horiz(p),w.p),w.dir),dp=(p:V)=>dot(sub(horiz(p),w.p),w.n);
  for(const clipper of [(p:V)=>sd(p)-(x-.084),(p:V)=>x+.084-sd(p),(p:V)=>dp(p)-(reach-.085),(p:V)=>reach+.044-dp(p)])poly=trim(poly,clipper);
  const coverage=area(poly);
  if(coverage>2e-11){
   if(poly.some(p=>Math.abs(canopyY(seat,horiz(p),-1)!-p[1])>.0000006))throw Error('Unsupported pad-height extremum');
   exactSeatArea+=coverage;
  }
 }
 if(Math.abs(exactSeatArea-.168*.129)>2e-8)throw Error('Partial pad footprint unsupported');
 g.brace.quad(topC[0],topC[1],topC[2],topC[3],[0,1,0],color(0x59675a));
 g.brace.quad(botC[0],botC[1],botC[2],botC[3],[0,-1,0],color(0x35443a));
 for(let i=0;i<4;i++){
  const j=(i+1)%4,m=[opposite(w),n3(w.dir),inout(w),n3(scale(w.dir,-1))][i];
  g.brace.quad(botC[i],botC[j],topC[j],topC[i],m,color(0x45584a));
 }
 const padBottom=flatBottom;
 const clear=Math.min(...roofValues.map((v,i)=>v-padTops[i]));
 let diagonalMinY=Infinity;
 for(const [d,y]of translated)for(const xx of [x-span/2,x+span/2])diagonalMinY=Math.min(diagonalMinY,H(w,xx,d)-y);
 if(diagonalMinY<.025||clear<.024||Math.max(...translated.map(q=>q[1]))<padBottom||reach+.044>inset-.017)throw Error('Unseated studio brace');
 // Blackened pin at the bearing plate, geometric and deliberately subtle.
 for(const y of [base-.015,base+.17]){
  const C=at(w,x,y,.100),r=.013;
  for(let q=0;q<6;q++){
   const a=q*Math.PI/3,b=(q+1)*Math.PI/3;
   g.iron.tri(C,at(w,x+r*Math.cos(a),y+r*Math.sin(a),.096),at(w,x+r*Math.cos(b),y+r*Math.sin(b),.096),inout(w),color(0x706b53));
  }
 }
 guards.push({face:w.side,station:x,outerReach:reach,upperPadMinClearance:clear,socketPenetration:.034,diagonalPointCount:profile.length,trimMarginFromOpeningM:margin-.11});
}
function roofJoinery(g:Record<Part,Batch>,walls:Wall[],inset:Inset):MReport{
 let panels=0,fasciaRuns=0;const closed=new Set<string>();
 for(const t of measured){
  let ps=[...t];
  for(const w of walls){
   if(ps.length<3)break;
   const fn=(v:V)=>dot(sub(horiz(v),w.p),w.n)+.021; // hidden overlap into the one-sided wall backing
   const exposed=trim(ps,fn);ps=trim(ps,v=>-fn(v));
   if(exposed.length<3||area(exposed)<1e-8)continue;
   const made=exposed.map(v=>[v[0],v[1]-roofInsetSurface,v[2]]as V);
   for(let k=1;k<made.length-1;k++){
    const face=[made[0],made[k],made[k+1]];
    g.soffit.tri(face[0],face[1],face[2],[0,-1,0],
          color(0xaaa18b,.94+.10*seed(panels*811+w.side*101)),
          face.map(v=>[dot(horiz(v),w.dir)*.87,dot(horiz(v),w.n)*.86]));
   }panels++;
  }
  for(const [j,p]of eave.entries()){
   const q=eave[(j+1)%4],side=normals[j],span=Math.hypot(...sub(q,p));
   const v0=scale(sub(q,p),1/span),fp=(k:V)=>dot(sub(horiz(k),p),side);
   for(let j=0;j<3;j++){
    const a=t[j],b=t[(j+1)%3];
    if(Math.max(Math.abs(fp(a)),Math.abs(fp(b)))>3e-6||Math.hypot(...sub(horiz(a),horiz(b)))<.001)continue;
    const key=[a,b].map(v=>v.map(x=>Math.round(x*1e6)).join('/')).sort().join(':');if(closed.has(key))continue;closed.add(key);
    const a0:V=[...a],b0:V=[...b]; // shared exact original roof-rim position, vertical authored return
    const a1:V=[a[0],a[1]-.180,a[2]],b1:V=[b[0],b[1]-.180,b[2]];
    const x0=dot(horiz(a),v0),x1=dot(horiz(b),v0);
    g.frame.quad(a1,b1,b0,a0,n3(side),color(0x56645b,.96+.07*seed(j*213+wk(a))),[[x0,0],[x1,0],[x1,.14],[x0,.14]]);
    const back=(a:V,rad:number):V=>[a[0]-side[0]*rad,a[1],a[2]-side[1]*rad];
    g.soffit.quad(a1,b1,back(b1,.071),back(a1,.071),[0,-1,0],color(0x5b6354),[[x0,0],[x1,0],[x1,.1],[x0,.1]]);
    const az:V=[a0[0],a0[1]-.023,a0[2]],bz:V=[b0[0],b0[1]-.023,b0[2]];
    g.frame.quad(back(az,.002),back(bz,.002),back(b0,.002),back(a0,.002),n3(side),color(0x6a7466),[[x0,.71],[x1,.71],[x1,.74],[x0,.74]]);
    fasciaRuns++;
   }
  }
 }
 if(fasciaRuns<10||fasciaRuns>17||panels<20)throw Error('Changed inherited soffit footprint/casing');
 return {panels,fasciaRuns,minimumDesignSeparationM:roofInsetSurface};
}
const wk=(v:V)=>Math.floor(Math.hypot(v[0],v[2])*763);
export function createElmiraStudio(inset:Inset):{root:T.Group;roof:T.Group;body:T.Group;report:StudioReport}{
 const roof=roofGroup(),root=new T.Group(),body=new T.Group();
 root.name='Elmira: separated shape assumption, not a reconstruction';
 body.name='Authored '+inset.toFixed(2)+' m wall-depth studio hypothesis';
 body.position.fromArray(origin);root.add(roof,body);
 const bs=Object.fromEntries(partNames.map(n=>[n,new Batch()]))as Record<Part,Batch>,solids=stockWalls(inset),panes:Pane[]=[],braces:BraceGate[]=[];
 const M=roofJoinery(bs,solids,inset);
 for(const w of solids){
  // Detached studio base reaches the common presentation floor; not an Elmira platform model.
  box(bs.substrate,w,0,w.len,B-.075,B+.007,-.076,.009,0x7c7d70);
  const cap=wallFill(bs,w);woodShell(bs,w,cap);
  for(const r of w.open)r.kind==='window'?sash(bs,w,r,panes):doorway(bs,w,r);
  const along=w.side===0?[.056,.246,.423,.582,.749,.935]:w.side===2?[.146,.50,.861]:[.102,.51,.896];
  for(let k=0;k<along.length;k++)foldBracket(bs,w,w.len*along[k],k,inset,braces);
 }
 const pivots=solids.map(a=>a.p);for(let j=1;j<pivots.length-1;j++)bs.substrate.tri(...[pivots[0],pivots[j],pivots[j+1]].map(q=>[q[0],B,q[1]]as V)as [V,V,V],[0,-1,0],color(0x747568));
 const ms=materials(),counts={}as Record<Part,number>;
 for(const k of partNames){
  const v=bs[k];const mesh=new T.Mesh(v.geometry(),ms[k]);mesh.name='studio '+k;mesh.castShadow=k!=='pane';mesh.receiveShadow=true;body.add(mesh);
  counts[k]=v.p.length/9;if(counts[k]<=0)throw Error('Missing opaque detail family');
 }
 root.updateMatrixWorld(true);
 if(panes.length!==180||braces.length!==15||Object.values(counts).reduce((a,b)=>a+b,0)>70000)throw Error('Scoped archive body topology or size changed');
 const wallPlaneInwardDistanceM=solids.map((w,i)=>dot(sub(eave[i],w.p),w.n));
 if(wallPlaneInwardDistanceM.some(d=>Math.abs(d-inset)>6e-9))throw Error('Posed inner wall not exact');
 const report:StudioReport={inset,foot:B,roofOrigin:origin,measuredRoofFaces:36,closureFaces:6,wallPlaneInwardDistanceM,bodyRing:solids.map(s=>s.p),apertureCounts:solids.map(s=>s.open.length),paneCentres:panes,trimmedSoffitPlan:M,bodyTriangles:counts,braceGates:braces};
 return {root,roof,body,report};
}

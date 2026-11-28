import {
  BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute, Mesh,
  Vector3, type ShaderMaterial
} from 'three';
import { createFerrySurface } from './ferry-surface.ts';

/** Registered breadth is a source bound. All other model stationing is original workbench art. */
export const ferryScale = Object.freeze({
  registeredLengthM: 96.012, registeredBreadthM: 18.7147, registeredDepthM: 12.0396,
  illustratedLengthM: 114.2, studioWaterY: 0, hullDeckY: 6.62
});

type V = readonly [number,number,number];
type Pigment = readonly [number,number,number];
type Ring = readonly V[];
const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a:V,t:number):V=>[a[0]*t,a[1]*t,a[2]*t];
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:V):V=>{
  const d=Math.hypot(...a);
  if(!(d>1e-12))throw Error('zero original geometric direction');
  return mul(a,1/d);
};
const mix=(a:V,b:V,t:number):V=>add(a,mul(sub(b,a),t));
const UP:V=[0,1,0];
const DOWN:V=[0,-1,0];

export const ferryPart = {
 hullNavy:0,shell:1,deck:2,rail:3,glass:4,soffit:5,mechanical:6,tender:7,keel:8,water:9,visorShell:10,visorInside:11
} as const;
type Paint=(typeof ferryPart)[keyof typeof ferryPart];
const P=ferryPart;
const tint:Record<Paint,Pigment>={
  0:[.049,.080,.136], 1:[.735,.714,.651], 2:[.174,.191,.188], 3:[.51,.522,.482],
  4:[.055,.101,.131], 5:[.235,.247,.228], 6:[.073,.089,.082], 7:[.615,.199,.077],
  8:[.054,.084,.096], 9:[.029,.083,.119], 10:[.698,.675,.615], 11:[.136,.169,.149]
};
interface Span{roleName:string;start:number;end:number}
class Writer {
  readonly xyz:number[]=[];private readonly nrm:number[]=[];private readonly paint:number[]=[];
  private readonly color:number[]=[];readonly spans:Span[]=[];
  tri(a:V,b:V,c:V,r:Paint,out:V,n?:readonly [V,V,V],pn?:Pigment){
    let nv=cross(sub(b,a),sub(c,a));
    if(Math.hypot(...nv)<1e-9)throw Error('degenerate original exterior face');
    if(dot(nv,out)<0){[b,c]=[c,b];nv=mul(nv,-1);if(n)n=[n[0],n[2],n[1]];}
    const f=unit(nv),attrs=n??[f,f,f],col=pn??tint[r];
    for(const [i,q]of [a,b,c].entries()){
      this.xyz.push(...q);this.nrm.push(...attrs[i]);this.color.push(...col);this.paint.push(r);
    }
  }
  quad(a:V,b:V,c:V,d:V,r:Paint,out:V,n?:readonly[V,V,V,V],col?:Pigment){
    this.tri(a,b,c,r,out,n&&[n[0],n[1],n[2]],col);
    this.tri(a,c,d,r,out,n&&[n[0],n[2],n[3]],col);
  }
  span(name:string,make:()=>void){
    const a=this.xyz.length/3;make();const b=this.xyz.length/3;
    if(b<=a)throw Error('empty authored span '+name);
    this.spans.push({roleName:name,start:a,end:b});
  }
  geometry(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.xyz,3));
    g.setAttribute('normal',new Float32BufferAttribute(this.nrm,3));
    g.setAttribute('paintRole',new Uint8BufferAttribute(this.paint,1,false));
    g.setAttribute('pigment',new Float32BufferAttribute(this.color,3));
    g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
}
const edgeNormal=(a:V,b:V):V=>unit([b[2]-a[2],0,a[0]-b[0]]);
const lift=(p:V,y:number):V=>[p[0],y,p[2]];
/** Ring is convex or star-shaped around its arithmetic centre. Exact perimeter words are retained. */
function cap(w:Writer,r:Ring,normal:V,paint:Paint,col?:Pigment){
  const c=mul(r.reduce(add,[0,0,0] as V),1/r.length);
  for(let k=0;k<r.length;k++)w.tri(c,r[k],r[(k+1)%r.length],paint,normal,undefined,col);
}
function chamfer(x:number,z:number,c:number,y:number,ox=0,oz=0):V[]{
  return [
    [x,-z+c],[x,z-c],[x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c],[-x+c,-z],[x-c,-z]
  ].map(([p,q])=>[p+ox,y,q+oz] as V);
}
function loft(w:Writer,rings:readonly Ring[],wall:Paint,roof:Paint=wall,col?:Pigment){
  const n=rings[0].length;
  cap(w,rings[0],DOWN,wall,col);
  for(let k=1;k<rings.length;k++){
    const a=rings[k-1],b=rings[k];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      w.quad(a[i],b[i],b[j],a[j],wall,edgeNormal(a[i],a[j]),undefined,col);
    }
  }
  cap(w,rings[rings.length-1],UP,roof,roof===wall?col:undefined);
}
function box(w:Writer,a:V,b:V,r:Paint,col?:Pigment){
  if(a.some((q,i)=>!(b[i]>q)))throw Error('inverted box');
  const [x,y,z]=a,[X,Y,Z]=b;
  const rings=[y,Y].map(h=>[[X,h,z],[X,h,Z],[x,h,Z],[x,h,z]] as V[]);
  loft(w,rings,r,r,col);
}
function bar(w:Writer,a:V,b:V,r0:number,r1:number,role:Paint,segments=6){
  const axis=unit(sub(b,a));
  const u=unit(cross(Math.abs(axis[1])>.80?[1,0,0]:UP,axis)),v=unit(cross(axis,u));
  const pt=(t:number)=>add(mul(u,Math.cos(t)),mul(v,Math.sin(t)));
  const lower=Array.from({length:segments},(_,i)=>add(a,mul(pt(i*2*Math.PI/segments),r0)));
  const upper=Array.from({length:segments},(_,i)=>add(b,mul(pt(i*2*Math.PI/segments),r1)));
  for(let i=0;i<segments;i++){
    const j=(i+1)%segments,na=pt(i*2*Math.PI/segments),nb=pt(j*2*Math.PI/segments);
    w.quad(lower[i],upper[i],upper[j],lower[j],role,add(na,nb),[na,na,nb,nb]);
    w.tri(a,lower[i],lower[j],role,mul(axis,-1));
    w.tri(b,upper[i],upper[j],role,axis);
  }
}
// A hand-authored flared sectional shell, not any vessel lines plan. x is beam, z is along ship.
const station=Object.freeze([[0,1],[.22,1],[.40,.9998],[.55,.998],[.68,.989],[.76,.963],
 [.82,.917],[.875,.847],[.921,.745],[.953,.627],[.975,.512],[.990,.416],[.998,.340]] as const);
const body=Object.freeze([
 [-4.08,46.94,.666],[-3.77,48.41,.744],[-3.31,49.75,.822],[-2.55,51.18,.894],
 [-1.42,52.48,.955],[-.37,53.71,.984],[.24,54.09,.989],
 [1.58,54.88,.994],[2.93,55.58,.9991],[4.39,56.28,.9997],[6.62,57.1,1]
] as const);
function hullRing(y:number,halfL:number,wb:number):V[]{
  const b=ferryScale.registeredBreadthM*.5*wb;
  const s=[...station.slice(1).map(([l,x])=>[-l,x] as const).reverse(),...station];
  const right=s.map(([f,x])=>[b*x,y,f*halfL] as V);
  // Six softly rounded cap nodes hold the ends without a knife-edge seam.
  return [
    ...right,[ b*.213,y,halfL*.9995],[0,y,halfL],[-b*.213,y,halfL*.9995],
    ...right.slice().reverse().map(v=>[-v[0],v[1],v[2]] as V),
    [-b*.213,y,-halfL*.9995],[0,y,-halfL],[ b*.213,y,-halfL*.9995]
  ];
}
function crownAllowance(z:number){
  const v=Math.abs(z);
  if(v<=35)return 0;
  if(v<40.9)return 1.975*(v-35)/5.9;
  return 1.975-.30*Math.min(1,(v-40.9)/16.2);
}
/** Select the same continuous literal curved end sectors in all authored section rings. */
function selectedNose(r:Ring):number[]{
  const m=Math.min(...r.map(v=>v[2]));
  const eligible=r.map(v=>v[2]<=m*.8199);
  const begin=eligible.findIndex((b,i)=>b&&!eligible[(i+r.length-1)%r.length]);
  const list:number[]=[];
  for(let i=begin;eligible[i];i=(i+1)%r.length){
    list.push(i);if(list.length===r.length)throw Error('bad end study sector');
  }
  if(list.length!==17)throw Error('original curved nose sequence changed '+list.length);
  return list;
}
function platedHull(w:Writer,raised:boolean):{top:Ring;mid:Ring;lower:Ring;cut:number[]} {
  const rr=body.map(a=>hullRing(a[0],a[1],a[2]));const last=rr.length-1,n=rr[0].length;
  const normals=rr.map((r,k)=>r.map((_,i)=>{
    const tangent=sub(r[(i+1)%n],r[(i+n-1)%n]);
    const change=sub(rr[Math.min(last,k+1)][i],rr[Math.max(0,k-1)][i]);
    return unit(cross(change,tangent));
  }));
  const cut=raised?selectedNose(rr[last]):[];
  const moved=new Set(cut.slice(0,-1));
  cap(w,rr[0],DOWN,P.keel);
  for(let k=1;k<=last;k++){
    const a=rr[k-1],b=rr[k];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if(k>=last-1&&moved.has(i))continue;
      w.quad(a[i],b[i],b[j],a[j],k<=6?P.keel:k<=8?P.hullNavy:P.shell,edgeNormal(a[i],a[j]),
        [normals[k-1][i],normals[k][i],normals[k][j],normals[k-1][j]]);
    }
  }
  const cutInside=new Set(cut.slice(1,-1));
  cap(w,rr[last].filter((_,i)=>!cutInside.has(i)),UP,P.deck);
  return {top:rr[last],mid:rr[last-1],lower:rr[last-2],cut};
}
function raisedShellEnds(w:Writer,r:Ring,cut:readonly number[]){
  const n=r.length,moved=new Set(cut.slice(0,-1));
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=r[i],b=r[j],H=crownAllowance(a[2]),J=crownAllowance(b[2]);
    if(moved.has(i)||(H===0&&J===0))continue;
    const ext=edgeNormal(a,b);
    const topA=lift(a,a[1]+Math.max(.12,H));
    const topB=lift(b,b[1]+Math.max(.12,J));
    const inner=(p:V):V=>{
      // Shared point-to-centre inset: literal inner/outer station points reproduce at neighbours.
      const k=unit([p[0],0,p[2]*.12]);
      return sub(p,mul(k,.285));
    };
    const aa=inner(a),bb=inner(b),A=inner(topA),B=inner(topB);
    w.quad(a,topA,topB,b,P.shell,ext);
    w.quad(aa,bb,B,A,P.soffit,mul(ext,-1));
    w.quad(topA,A,B,topB,P.shell,UP);
    if(H===0)w.quad(a,aa,A,topA,P.shell,unit(sub(a,b)));
    if(J===0)w.quad(b,topB,B,bb,P.shell,unit(sub(b,a)));
  }
}
function staticRaisedEnd(w:Writer,top:Ring,mid:Ring,lower:Ring,cut:readonly number[]){
  const A=cut.map(i=>lower[i]), M=cut.map(i=>mid[i]), B=cut.map(i=>top[i]);
  const C=B.map(r=>lift(r,r[1]+crownAllowance(r[2])));
  const a=A[0], b=A.at(-1)!, p=B[0], q=B.at(-1)!;
  // True open throat: rim first, sloped backstop and attached original floor, not a dark quad painted onto the old shell.
  cap(w,A,UP,P.visorInside,[.185,.18,.155]);
  w.quad(a,b,q,p,P.visorInside,[0,0,-1],undefined,[.072,.079,.07]);
  box(w,[-7.76,6.54,p[2]+.015],[7.76,6.84,p[2]+.44],P.visorInside);
  for(const k of [0,B.length-1]){
    const l=A[k], d=M[k], m=B[k], h=C[k];
    const inward=mul(unit([m[0],0,m[2]*.12]),-.285);
    const ret=[l,d,m,h].map(x=>add(x,inward));
    const inside:V=[-Math.sign(m[0]),0,0];
    w.quad(l,d,ret[1],ret[0],P.visorInside,inside);
    w.quad(d,m,ret[2],ret[1],P.visorInside,inside);
    w.quad(m,h,ret[3],ret[2],P.visorInside,inside);
    box(w,[m[0]-.15,6.56,m[2]-.13],[m[0]+.15,h[1]+.025,m[2]+.25],P.visorInside);
  }
  // The two curved shell heels literally remain on the original inboard lip after the static rotation.
  // No physical actuator, opening-operation curve or survey angle is inferred.
  const yPivot=C[0][1], zPivot=-C[0][2],angle=59*Math.PI/180;
  const c=Math.cos(angle), d=Math.sin(angle);
  const rotate=(x:V):V=>{
    const y=x[1]-yPivot,z=-x[2]-zPivot;
    return [x[0],yPivot+c*y+d*z,-zPivot+d*y-c*z];
  };
  const outer=[A,M,B,C].map(r=>r.map(rotate));
  const inner=[A,M,B,C].map(r=>r.map(x=>rotate(add(x,[0,0,.30]))));
  const out:V=[0,d,-c];
  for(let k=1;k<outer.length;k++){
    const a=outer[k-1], b=outer[k], l=inner[k-1], h=inner[k];
    for(let i=1;i<a.length;i++){
      w.quad(a[i-1],a[i],b[i],b[i-1],P.visorShell,out);
      w.quad(l[i-1],l[i],h[i],h[i-1],P.visorInside,mul(out,-1));
    }
    for(const j of [0,a.length-1])w.quad(a[j],b[j],h[j],l[j],P.visorInside,[Math.sign(a[j][0]),0,0]);
  }
  for(const k of [0,outer.length-1])for(let i=1;i<outer[k].length;i++){
    const a=outer[k][i-1], b=outer[k][i], l=inner[k][i-1], h=inner[k][i];
    w.quad(a,b,h,l,P.visorInside,k===0?[0,-1,0]:UP);
  }
  for(const i of [0,A.length-1]){
    const x=C[i][0],z=C[i][2],y=C[i][1];
    // A compact rigid cheek around the actual shared anchor; no tall guessed posts.
    box(w,[x-.19,y-.27,z-.17],[x+.19,y+.03,z+.37],P.visorInside);
  }
}

type Window=readonly[u0:number,v0:number,u1:number,v1:number];
function dividedWindowRow(u0:number,u1:number,v0:number,v1:number,n:number,pier=.12):Window[]{
  return Array.from({length:n},(_,i)=>{
    const w=(u1-u0)/n;
    return [u0+w*i+w*pier/2,v0,u0+w*(i+1)-w*pier/2,v1];
  });
}
/** Planar frames with holes, not painted coplanar black quads. */
function face(w:Writer,lowerA:V,lowerB:V,upperA:V,upperB:V,holes:readonly Window[],
 role:Paint=P.shell,depth=.16){
  const out=edgeNormal(lowerA,lowerB);
  const map=(u:number,v:number,d=0):V=>add(mix(mix(lowerA,lowerB,u),mix(upperA,upperB,u),v),mul(out,d));
  const q=(a:number,b:number,c:number,d:number,p:Paint,k=0)=>w.quad(map(a,b,k),map(a,d,k),map(c,d,k),map(c,b,k),p,out);
  const U=[...new Set([0,1,...holes.flatMap(h=>[h[0],h[2]])])].sort((a,b)=>a-b);
  const V=[...new Set([0,1,...holes.flatMap(h=>[h[1],h[3]])])].sort((a,b)=>a-b);
  for(let i=1;i<U.length;i++)for(let j=1;j<V.length;j++){
    const [a,c,b,d]=[U[i-1],U[i],V[j-1],V[j]];
    if(!holes.some(h=>a>=h[0]&&c<=h[2]&&b>=h[1]&&d<=h[3]))q(a,b,c,d,role);
  }
  for(const [a,b,c,d]of holes){
    const outer=[map(a,b),map(a,d),map(c,d),map(c,b)];
    const inner=[map(a,b,-depth),map(a,d,-depth),map(c,d,-depth),map(c,b,-depth)];
    const middle=map((a+c)*.5,(b+d)*.5);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      w.quad(outer[i],outer[j],inner[j],inner[i],P.soffit,sub(middle,mix(outer[i],outer[j],.5)));
    }
    q(a,b,c,d,P.glass,-depth);
  }
}
function deckHouse(w:Writer,a:Ring,b:Ring,side:readonly Window[],end:readonly Window[]=[]){
  cap(w,a,DOWN,P.soffit);
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    face(w,a[i],a[j],b[i],b[j],i===0||i===4?side:i===2||i===6?end:[]);
  }
  cap(w,b,UP,P.deck);
}
function tubeRail(w:Writer,coords:Ring,closed=false,spacing=2.3,dual=true){
  const m=closed?coords.length:coords.length-1;
  for(let i=0;i<m;i++){
    const a=coords[i],b=coords[(i+1)%coords.length];
    const n=Math.max(1,Math.ceil(Math.hypot(...sub(b,a))/spacing));
    for(let k=0;k<n;k++){
      const q=mix(a,b,k/n);
      bar(w,q,add(q,[0,1.035,0]),.048,.046,P.rail,5);
    }
    for(const h of dual?[.54,1.035]:[1.035])bar(w,add(a,[0,h,0]),add(b,[0,h,0]),.045,.045,P.rail,5);
  }
  if(!closed){
    const cut=coords.at(-1)!;
    bar(w,cut,add(cut,[0,1.035,0]),.048,.046,P.rail,5);
  }
}
function deckStairs(w:Writer,x:number,z:number,y:number,s:number){
  const n=13,dh=.214,du=.27;
  for(let k=0;k<n;k++){
    const u=z+s*(k+.5)*du,Y=y+(k+1)*dh;
    box(w,[x-.61,Y-.36,u-du*.5001],[x+.61,Y,u+du*.5001],P.deck);
  }
  for(const x1 of [x-.60,x+.60]){
    bar(w,[x1,y-.045,z],[x1,y+n*dh-.20,z+s*n*du],.091,.091,P.soffit,4);
    for(const p of [0,4,8,12]){
      const u=z+s*(p+.5)*du,Q:V=[x1,y+(p+1)*dh,u];
      bar(w,Q,add(Q,[0,.88,0]),.034,.034,P.rail,5);
    }
    bar(w,[x1,y+dh+.88,z+s*.5*du],[x1,y+n*dh+.88,z+s*(n-.5)*du],.038,.038,P.rail,5);
  }
}
function decks(w:Writer){
  const lowY=10.16,topY=12.94;
  const cabin=Object.freeze([...dividedWindowRow(.055,.332,.53,.855,8),...dividedWindowRow(.668,.945,.53,.855,8)]);
  deckHouse(w,chamfer(8.83,27.21,1.08,6.62),chamfer(8.68,26.95,1.08,lowY),cabin,dividedWindowRow(.22,.78,.53,.855,8));
  loft(w,[chamfer(8.73,27.07,1.16,lowY),chamfer(8.73,27.07,1.16,10.29)],P.shell,P.deck);
  const supper=Object.freeze([...dividedWindowRow(.078,.259,.38,.80,6),...dividedWindowRow(.741,.922,.38,.80,6)]);
  deckHouse(w,chamfer(6.87,24.28,.73,10.29),chamfer(6.65,23.98,.73,topY),supper,dividedWindowRow(.20,.80,.38,.80,6));
  loft(w,[chamfer(6.73,24.06,.80,topY),chamfer(6.73,24.06,.80,13.12)],P.shell,P.deck);
  // The core tower is central, with ship-end/raked transitions rather than a cruise-ship slab.
  deckHouse(w,chamfer(6.66,12.68,.52,13.12),chamfer(6.02,9.91,.54,16.87),[ [.17,.26,.242,.54],[.756,.26,.827,.54] ],
    dividedWindowRow(.19,.81,.28,.54,7));
  loft(w,[chamfer(6.23,10.56,.67,16.87),chamfer(7.6,9.45,.96,17.47)],P.shell,P.deck);
  for(const x of [-8.30,8.30]){
    for(const s of [-1,1])tubeRail(w,[[x,10.29,s*8.5],[x,10.29,s*25.2],[x*.83,10.29,s*26.69]],false,2.38);
    for(const s of [-1,1]){
      tubeRail(w,[[Math.sign(x)*6.5,13.12,s*10],[Math.sign(x)*6.5,13.12,s*22.92],
        [Math.sign(x)*5.5,13.12,s*23.83],[Math.sign(x)*3.05,13.12,s*23.83]],false,2.34);
      const stairX=Math.sign(x)*7.55;
      deckStairs(w,stairX,s*18.9,10.29,-s);
      const seat=s*(18.9-13*.27),landingTop=13.12;
      box(w,[x<0?-8.21:6.73,landingTop-.26,Math.min(seat,seat-s*.97)],
            [x<0?-6.73:8.21,landingTop,Math.max(seat,seat-s*.97)],P.deck);
      // Concealed support belongs to this exact platform; the top riding contour cannot float off the deck.
      box(w,[x<0?-7.30:6.63,landingTop-.65,Math.min(seat,seat-s*.97)+.13],
            [x<0?-6.63:7.30,landingTop-.10,Math.max(seat,seat-s*.97)-.13],P.soffit);
    }
  }
}
function bridge(w:Writer){
  const lo=chamfer(8.06,5.20,1.55,17.47),hi=chamfer(8.67,5.96,1.65,20.09);
  cap(w,lo,DOWN,P.soffit);
  for(let k=0;k<lo.length;k++){
    const j=(k+1)%lo.length,n=k===2||k===6?11:k===0||k===4?5:1;
    face(w,lo[k],lo[j],hi[k],hi[j],dividedWindowRow(.036,.964,.171,.862,n,.106),P.shell,.153);
  }
  cap(w,hi,UP,P.deck);
  loft(w,[chamfer(8.78,6.08,1.68,20.09),chamfer(8.89,6.16,1.58,20.35),
          chamfer(8.66,5.94,1.53,20.54)],P.hullNavy,P.deck);
  tubeRail(w,chamfer(7.69,5.15,1.32,20.54),true,2.44,false);
  for(const x of [-5.52,5.52]){
    loft(w,[chamfer(1.015,2.20,.32,20.54,x,1.39),chamfer(.93,1.99,.26,21.65,x,1.44)],P.shell,P.mechanical);
    loft(w,[chamfer(.85,1.51,.24,21.65,x,1.35),chamfer(.76,1.26,.24,22.32,x,1.63)],P.hullNavy,P.mechanical);
  }
  box(w,[-1.12,20.54,-.79],[1.12,21.26,.82],P.soffit);
  bar(w,[0,21.24,-.04],[0,24.68,-.04],.21,.11,P.mechanical,8);
  bar(w,[-1.21,24.68,-.04],[1.21,24.68,-.04],.083,.083,P.mechanical,6);
  bar(w,[-.58,23.52,-.12],[.61,23.52,-.12],.065,.065,P.mechanical);
  box(w,[-1.49,20.54,1.40],[-1.01,21.29,1.88],P.rail);
  bar(w,[-1.25,21.23,1.64],[-1.25,25.83,1.64],.067,.035,P.rail,6);
  box(w,[.33,21.26,-1.06],[.70,21.67,-.60],P.rail);
  bar(w,[.51,21.64,-.83],[.51,23.16,-.83],.031,.018,P.rail,5);
}
function setDressing(w:Writer){
  for(const s of [-1,1]){
    const z=s*(s===1?42.4:44.3),x=s*.37;
    loft(w,[chamfer(.71,.79,.22,6.62,x,z),chamfer(.46,.58,.15,7.14,x,z)],P.shell,P.deck);
    bar(w,[x,7.10,z],[x,24.74+(s===1?0:.43),z],.161,.055,P.rail,8);
    bar(w,[x-.82,23.81,z],[x+.69,23.81,z],.048,.040,P.rail,5);
    bar(w,[x-.44,21.88,z],[x+.48,21.88,z],.037,.034,P.rail,5);
    for(const x1 of [-5.33,5.33]){
      box(w,[x1-.32,6.62,s*34.3-.63],[x1+.33,7.17,s*34.3+.62],P.soffit);
      box(w,[x1-.40,7.17,s*34.3-.70],[x1+.40,7.30,s*34.3+.70],P.shell);
    }
    tubeRail(w,[[-3.31,6.62,s*31.55],[-3.31,6.62,s*33.69]],false,2.05,false);
    tubeRail(w,[[3.31,6.62,s*31.55],[3.31,6.62,s*33.69]],false,2.05,false);
  }
  // A single dated-view rescue splash. Real support and two ends, but not an equipment inventory.
  const bx=-5.91,bz=32.91;
  for(const s of [-1,1]){
    box(w,[bx-.55,6.62,bz+s*2.36-.30],[bx+.50,7.05,bz+s*2.36+.30],P.soffit);
    loft(w,[chamfer(.53,.31,.17,7.03,bx,bz+s*2.36),chamfer(.74,.29,.13,7.26,bx,bz+s*2.36)],P.shell,P.soffit);
  }
  loft(w,[chamfer(.45,2.88,.25,7.23,bx,bz),chamfer(.94,3.74,.54,8.00,bx,bz),
          chamfer(.89,3.60,.47,8.23,bx,bz)],P.tender,P.mechanical);
  loft(w,[chamfer(.60,.95,.22,8.23,bx,bz+.35),chamfer(.47,.79,.18,8.74,bx,bz+.27)],P.tender,P.shell);
  for(const z of [bz-2.37,bz+2.40])bar(w,[bx-1.24,6.62,z],[bx-1.24,9.02,z],.085,.085,P.rail);
  bar(w,[bx-1.24,9.02,bz-2.37],[bx-.55,9.04,bz-2.56],.075,.071,P.rail);
  bar(w,[bx-1.24,9.02,bz+2.40],[bx-.57,9.04,bz+2.58],.075,.071,P.rail);
}

export function makeConfederationDetached(options:{sun?:Vector3,studyPose?:'closed'|'static-raised-negative-end'}={}):{
  mesh:Mesh<BufferGeometry,ShaderMaterial>;geometry:BufferGeometry;material:ShaderMaterial;
  spans:readonly Span[];dispose:()=>void
}{
  const w=new Writer();
  let h:{top:Ring;mid:Ring;lower:Ring;cut:number[]}={top:[],mid:[],lower:[],cut:[]};
  const raised=options.studyPose==='static-raised-negative-end';
  w.span(raised?'common flared hull with physical nose aperture':'closed flared hull and deck',()=>{ h=platedHull(w,raised); });
  w.span('paired open end bulwarks',()=>raisedShellEnds(w,h.top,h.cut));
  if(raised)w.span('single original aperture and seated lifted visor',()=>staticRaisedEnd(w,h.top,h.mid,h.lower,h.cut));
  w.span('layered passenger decks and actual recesses',()=>decks(w));
  w.span('central dual-facing bridge with exterior recesses',()=>bridge(w));
  w.span('two masts and one illustrative seated workboat',()=>setDressing(w));
  const geometry=w.geometry(),material=createFerrySurface(options.sun);
  const mesh=new Mesh(geometry,material);mesh.name='MV Confederation • detached original exterior';
  let disposed=false;
  return {mesh,geometry,material,spans:Object.freeze(w.spans.map(s=>Object.freeze(s))),dispose(){
    if(disposed)return;disposed=true;geometry.dispose();material.dispose();
  }};
}
/** Separate display-only water plane, never added to a world. */
export function ferryStudioSea(){
  const w=new Writer();
  w.quad([-2300,0,-2300],[-2300,0,2300],[2300,0,2300],[2300,0,-2300],P.water,UP);
  return w.geometry();
}

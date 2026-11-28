import {
 BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute, Mesh, Vector3, type ShaderMaterial
} from 'three';
import {makeRangeSurface} from './range-surface.ts';

export type RangeLightKind='front'|'rear';
type V = readonly [number, number, number];
type Ring = readonly V[];
const U:V=[0,1,0],D:V=[0,-1,0];
const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const neg=(a:V):V=>[-a[0],-a[1],-a[2]];
const mult=(a:V,x:number):V=>[a[0]*x,a[1]*x,a[2]*x];
const mix=(a:V,b:V,t:number):V=>add(a,mult(sub(b,a),t));
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=(v:V):V=>{const h=Math.hypot(...v);if(h<1e-12)throw Error('zero art normal');return mult(v,1/h);};
export const rangePaint=Object.freeze({wood:0,red:1,roof:2,reveal:3,glass:4,whiteFrame:5,hood:6,
 base:7,steel:8,deck:9,studioFloor:10});
type Paint=(typeof rangePaint)[keyof typeof rangePaint];
const P=rangePaint;
const pigment:Record<Paint,V>={
 0:[.712,.702,.653],1:[.333,.044,.028],2:[.155,.036,.023],3:[.226,.185,.145],
 4:[.082,.128,.150],5:[.738,.729,.670],6:[.294,.325,.335],7:[.312,.285,.239],
 8:[.315,.342,.365],9:[.232,.226,.195],10:[.112,.150,.079]
};

class Build {
 readonly pos:number[]=[];readonly n:number[]=[];private readonly color:number[]=[];readonly local:number[]=[];
 private readonly role:number[]=[];private readonly owner:number[]=[];
 constructor(public place:V=[0,0,0],public id:0|1|2=0){}
 tri(a:V,b:V,c:V,g:Paint,out:V,variation?:V,normal?:readonly[V,V,V]){
  let n=cross(sub(b,a),sub(c,a));
  if(Math.hypot(...n)<9e-10)throw Error('degenerate original component');
  if(dot(n,out)<0){[b,c]=[c,b];n=neg(n);if(normal)normal=[normal[0],normal[2],normal[1]];}
  const f=unit(n);
  const col=variation??pigment[g];
  for(const [i,p]of [a,b,c].entries()){
   this.pos.push(...add(p,this.place));this.local.push(...p);this.n.push(...(normal?.[i]??f));
   this.color.push(...col);this.role.push(g);this.owner.push(this.id);
  }
 }
 quad(a:V,b:V,c:V,d:V,g:Paint,out:V,col?:V){
  this.tri(a,b,c,g,out,col);this.tri(a,c,d,g,out,col);
 }
 geometry(){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(this.pos,3));g.setAttribute('normal',new Float32BufferAttribute(this.n,3));
  g.setAttribute('pigment',new Float32BufferAttribute(this.color,3));g.setAttribute('grainPoint',new Float32BufferAttribute(this.local,3));
  g.setAttribute('paintRole',new Uint8BufferAttribute(this.role,1,false));g.setAttribute('rangeOwner',new Uint8BufferAttribute(this.owner,1,false));
  g.computeBoundingBox();g.computeBoundingSphere();return g;
 }
}
const EXPECTED:readonly V[]=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]];
function rect(y:number,a:number,b=a,x0=0,z0=0):Ring{
 return [[x0-a,y,z0+b],[x0+a,y,z0+b],[x0+a,y,z0-b],[x0-a,y,z0-b]];
}
function cap(w:Build,r:Ring,n:V,g:Paint,col?:V){
 w.quad(r[0],r[1],r[2],r[3],g,n,col);
}
function solid(w:Build,lo:Ring,hi:Ring,g:Paint,top=g,col?:V){
 cap(w,lo,D,g,col);cap(w,hi,U,top,top===g?col:undefined);
 for(let i=0;i<4;i++){const j=(i+1)%4;w.quad(lo[i],lo[j],hi[j],hi[i],g,EXPECTED[i],col);}
}
function stackWalls(w:Build,rings:readonly Ring[],g:Paint,top=g){
 cap(w,rings[0],D,g);
 for(let k=1;k<rings.length;k++){
  const a=rings[k-1],b=rings[k];
  for(let i=0;i<4;i++){const j=(i+1)%4;w.quad(a[i],a[j],b[j],b[i],g,EXPECTED[i]);}
 }
 cap(w,rings.at(-1)!,U,top);
}
function bar(w:Build,start:V,end:V,width:number,depth:number,g:Paint,face:V=U,col?:V){
 const axis=unit(sub(end,start));
 const orient=Math.abs(dot(axis,face))>.96?[1,0,0] as V:face;
 const z=unit(cross(axis,orient)),y=unit(cross(z,axis));
 const h=mult(y,width*.5),v=mult(z,depth*.5);
 const ring=(p:V):Ring=>[add(add(p,h),v),add(sub(p,h),v),sub(sub(p,h),v),add(sub(p,v),h)];
 const A=ring(start),B=ring(end);
 cap(w,A,neg(axis),g,col);cap(w,B,axis,g,col);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  w.quad(A[i],A[j],B[j],B[i],g,sub(mix(A[i],A[j],.5),start),col);
 }
}

interface Aperture {
 readonly name:string;readonly side:number;readonly u0:number;readonly u1:number;readonly y0:number;readonly y1:number;
 readonly shadeDepth:number;readonly kind:'glass'|'door';
 readonly columns:number;readonly rows:number;readonly trim:Paint
}
const A=(name:string,side:number,u0:number,u1:number,y0:number,y1:number,
 shadeDepth:number,cols:number,rows:number,trim:Paint=P.red,kind:Aperture['kind']='glass'):Aperture=>
 ({name,side,u0,u1,y0,y1,shadeDepth,kind,columns:cols,rows,trim});
const frontSash=A('single sash below the cross gable',1,.464,.704,1.05,2.39,.097,2,3);
const frontLantern=[A('large unlit square-cap pane',0,.095,.905,4.02,4.84,.084,1,1),
 A('reciprocal observed large pane',1,.095,.905,4.02,4.84,.084,1,1),
 A('shared oblique pane, opposite long start',3,.095,.905,4.02,4.84,.084,1,1)];
const rearEntry=A('backed observed doorway',0,.382,.618,.34,2.31,.118,2,3,P.red,'door');
const rearSash=A('observed upper two-by-two sash',0,.365,.635,3.96,5.22,.112,2,2);
const rearLantern=[A('broad upper glazed light opening',0,.151,.849,7.13,8.43,.102,1,1),
 A('smaller adjacent upper light opening',1,.284,.716,7.21,8.36,.102,1,1)];
export const rangeAuthority=Object.freeze({
 front:Object.freeze({scaleM:5.8,apertures:Object.freeze([frontSash,...frontLantern].map(x=>Object.freeze(x))),
   note:'Approximate modelling scale from individual title; no reconciled surveyed metric.'}),
 rear:Object.freeze({scaleM:9.7,apertures:Object.freeze([rearEntry,rearSash,...rearLantern].map(x=>Object.freeze(x))),
   note:'Approximate Society base-to-vane scale; no present relative bearing.'})
});
function face(w:Build,lo:Ring,hi:Ring,side:number,holes:readonly Aperture[],g:Paint=P.wood){
 const j=(side+1)%4,out=EXPECTED[side],normal=unit(cross(sub(hi[side],lo[side]),sub(lo[j],lo[side])));
 const faceOut=dot(normal,out)>0?normal:neg(normal);
 const lower=lo[side][1],upper=hi[side][1];
 const yT=(y:number)=>(y-lower)/(upper-lower);
 const point=(u:number,y:number,depth=0):V=>
   add(mix(mix(lo[side],lo[j],u),mix(hi[side],hi[j],u),yT(y)),mult(faceOut,depth));
 const quad=(u:number,y:number,U:number,Y:number,r:Paint,k=0,col?:V)=>
    w.quad(point(u,y,k),point(U,y,k),point(U,Y,k),point(u,Y,k),r,faceOut,col);
 const xx=[...new Set([0,1,...holes.flatMap(h=>[h.u0,h.u1])])].sort((a,b)=>a-b);
 const yy=[...new Set([lower,upper,...holes.flatMap(h=>[h.y0,h.y1])])].sort((a,b)=>a-b);
 for(let i=1;i<xx.length;i++)for(let k=1;k<yy.length;k++){
  const [a,b,y,Y]=[xx[i-1],xx[i],yy[k-1],yy[k]];
  if(!holes.some(q=>a>=q.u0&&b<=q.u1&&y>=q.y0&&Y<=q.y1))quad(a,y,b,Y,g);
 }
 for(const h of holes){
  const {u0:a,u1:b,y0:l,y1:t,shadeDepth:deep}=h;
  const inset=[point(a,l,-deep),point(b,l,-deep),point(b,t,-deep),point(a,t,-deep)];
  const rim=[point(a,l),point(b,l),point(b,t),point(a,t)];
  const middle=point((a+b)*.5,(l+t)*.5);
  for(let k=0;k<4;k++){
   const j=(k+1)%4;
   w.quad(rim[k],rim[j],inset[j],inset[k],P.reveal,sub(middle,mix(rim[k],rim[j],.5)));
  }
  const zj=h.kind==='door'?l+(t-l)*.489:l;
  if(h.kind==='door'){
   quad(a,l,b,zj,P.whiteFrame,-deep);
   const inA=a+(b-a)*.108,inB=b-(b-a)*.108,g0=l+.105,g1=zj-.14;
   if(g1>g0)quad(inA,g0,inB,g1,P.whiteFrame,-deep+.004,[.586,.577,.524]);
  }
  quad(a,zj,b,t,P.glass,-deep);
  const rimU=(b-a)*.077,rimY=Math.min(.079,(t-l)*.12);
  const T=.024;
  // Actual capped strips on the original border, no fake black window over the siding.
  for(const z of [a,b]){
   bar(w,point(z,l-rimY*.34,T),point(z,t+rimY*.34,T),.072,.055,h.trim,faceOut);
  }
  for(const y of [l,t]){
   bar(w,point(a-rimU,y,T),point(b+rimU,y,T),.075,.061,h.trim,faceOut);
  }
  const pu=Math.min(.021,(b-a)*.094);
  for(const z of [a+pu,b-pu]){
   bar(w,point(z,l+.044,-.049),point(z,t-.044,-.049),.036,.039,P.whiteFrame,faceOut);
  }
  if(zj>l)bar(w,point(a,zj,-.047),point(b,zj,-.047),.046,.040,P.whiteFrame,faceOut);
  for(let k=1;k<h.columns;k++){
   const x=a+(b-a)*k/h.columns;
   bar(w,point(x,zj+.033,-.065),point(x,t-.033,-.065),.040,.038,P.whiteFrame,faceOut);
  }
  for(let k=1;k<h.rows;k++){
   const y=zj+(t-zj)*k/h.rows;
   bar(w,point(a+.012,y,-.065),point(b-.012,y,-.065),.037,.042,P.whiteFrame,faceOut);
  }
 }
}
function walls(w:Build,lo:Ring,hi:Ring,input:readonly Aperture[],g:Paint=P.wood){
 cap(w,lo,D,g);
 for(let i=0;i<4;i++)face(w,lo,hi,i,input.filter(p=>p.side===i),g);
 cap(w,hi,U,g);
}
function pipe(w:Build,path:readonly {at:V;r:number}[],g:Paint){
 const n=10;
 const rings=path.map((s,i)=>{
  const a=unit(sub(path[Math.min(i+1,path.length-1)].at,path[Math.max(0,i-1)].at));
  const z=unit(cross(a,[0,0,1])),q=unit(cross(a,z));
  return Array.from({length:n},(_,i)=>{
   const t=i*2*Math.PI/n;
   const out=add(mult(z,Math.cos(t)),mult(q,Math.sin(t)));
   return {out,x:add(s.at,mult(out,s.r))};
  });
 });
 for(let k=1;k<rings.length;k++){
  const a=rings[k-1],b=rings[k];
  for(let i=0;i<n;i++){
   const j=(i+1)%n,out=add(a[i].out,a[j].out);
   w.tri(a[i].x,b[i].x,b[j].x,g,out,undefined,[a[i].out,b[i].out,b[j].out]);
   w.tri(a[i].x,b[j].x,a[j].x,g,out,undefined,[a[i].out,b[j].out,a[j].out]);
  }
 }
 const f=path[0].at,t=path.at(-1)!.at,a=rings[0],b=rings.at(-1)!;
 for(let j=0;j<n;j++){
  const k=(j+1)%n;
  w.tri(f,a[j].x,a[k].x,g,unit(sub(f,path[1].at)));
  w.tri(t,b[j].x,b[k].x,P.reveal,unit(sub(t,path[path.length-2].at)),[.078,.078,.066]);
 }
}
function squareCap(w:Build,y:number,h:number,z:number,rise:number){
 const R=[rect(y,h,h,0,z),rect(y+.102,h,h,0,z),rect(y+.17,h*.90,h*.90,0,z),
  rect(y+rise*.73,h*.33,h*.33,0,z),rect(y+rise,.114,.114,0,z)];
 solid(w,R[0],R[1],P.red,P.red);
 stackWalls(w,R.slice(1),P.roof,P.steel);
}
function frontRoof(w:Build){
 const X=2.085,Z=1.955,E=2.523,M=3.824,zo=.89,A=.623,centre=-.72,lim=.697,pitch=.67;
 const grade=(M-E)/X,peak=E+pitch*lim;
 const by=(x:number)=>M-grade*Math.abs(x);
 const dy=(z:number)=>peak-pitch*Math.abs(z-centre);
 const row=Array.from(new Set([-Z,Z,zo-A,zo+A,centre-lim,centre,centre+lim])).sort((a,b)=>a-b);
 const f=(x:number,z:number,k=0):V=>[x,by(x)+k,z];
 for(const s of [-1,1])for(let k=1;k<row.length;k++){
  const [l,r]=[row[k-1],row[k]], inCut=l>=zo-A&&r<=zo+A;
  if(s===1&&l>=centre-lim&&r<=centre+lim){
   const a=(M-dy(l))/grade,b=(M-dy(r))/grade;
   w.quad(f(0,l),f(s*a,l),f(s*b,r),f(0,r),P.roof,U);
   const p=[s*a,dy(l),l] as V,q=[s*b,dy(r),r] as V,pp=[X,dy(l),l] as V,qq=[X,dy(r),r] as V;
   if(Math.abs(X-a)<1e-8)w.tri(p,qq,q,P.roof,U);
   else if(Math.abs(X-b)<1e-8)w.tri(p,pp,q,P.roof,U);
   else w.quad(p,pp,qq,q,P.roof,U);
   continue;
  }
  for(const [a,b] of inCut?[[A,X]]:[[0,A],[A,X]]){
   w.quad(f(s*a,l),f(s*b,l),f(s*b,r),f(s*a,r),P.roof,U);
  }
 }
 const plank=.105;
 for(const z of [-Z,Z]){
  const p:V=[0,M,z],out:V=[0,0,Math.sign(z)];
  for(const s of [-1,1]){
   const q=f(s*X,z);
   w.quad(p,q,add(q,[0,-plank,0]),add(p,[0,-plank,0]),P.red,out);
   w.quad(add(p,[0,-plank,0]),add(q,[0,-plank,0]),add(q,[0,-plank,.095*-Math.sign(z)]),
    add(p,[0,-plank,.095*-Math.sign(z)]),P.reveal,D);
  }
  w.tri([-1.941,2.54,z-.06*Math.sign(z)],[1.941,2.54,z-.06*Math.sign(z)],
        [0,M-.076,z-.06*Math.sign(z)],P.wood,out);
 }
 for(const s of [-1,1]){
  const out:V=[s,0,0];
  for(let k=1;k<row.length;k++){
   const l=row[k-1],r=row[k],Y=s===1&&l>=centre-lim&&r<=centre+lim?dy:()=>E;
   const a:V=[s*X,Y(l),l],b:V=[s*X,Y(r),r];
   w.quad(a,b,add(b,[0,-plank,0]),add(a,[0,-plank,0]),P.red,out);
   w.quad(add(a,[0,-plank,0]),add(b,[0,-plank,0]),add(b,[s*-.128,-plank,0]),add(a,[s*-.128,-plank,0]),P.reveal,D);
  }
 }
 const x=1.947;
 w.tri([x,E-.013,centre-lim+.029],[x,E-.013,centre+lim-.029],[x,peak-.09,centre],P.wood,[1,0,0]);
 // Integrated skirt at the exact opening. The two gable-plane returns explicitly split at the ridge.
 const yUp=3.97;
 for(const z of [zo-A,zo+A]){
  for(const s of [-1,1]){
   const p=f(0,z),q=f(s*A,z);
   w.quad(p,q,[s*A,yUp,z],[0,yUp,z],P.wood,[0,0,Math.sign(z-zo)]);
  }
 }
 for(const x of [-A,A]){
  const p=f(x,zo-A),q=f(x,zo+A);
  w.quad(p,q,[x,yUp,zo+A],[x,yUp,zo-A],P.wood,[Math.sign(x),0,0]);
 }
 return {seat:yUp,h:A,z:zo};
}
function front(w:Build){
 solid(w,rect(0,2.314,2.087),rect(.25,2.303,2.075),P.base);
 walls(w,rect(.25,2.303,2.075),rect(2.540,1.946,1.901),[frontSash]);
 const q=frontRoof(w);
 const h=q.h;
 solid(w,rect(q.seat,h+.019,h+.019,0,q.z),rect(4.011,h+.019,h+.019,0,q.z),P.red);
 walls(w,rect(4.011,h,h,0,q.z),rect(4.92,h,h,0,q.z),frontLantern,P.whiteFrame);
 squareCap(w,4.91,.781,q.z,.465);
 pipe(w,[
  {at:[0,5.342,q.z],r:.085},{at:[0,5.48,q.z],r:.076},
  {at:[.026,5.619,q.z],r:.061},{at:[.084,5.704,q.z],r:.063},
  {at:[.144,5.744,q.z],r:.074},{at:[.192,5.768,q.z],r:.069}
 ],P.steel);
}
function awning(w:Build,y:number,a:number,xCtr:number,before:number,after:number,d:number){
 const A:V=[xCtr-a,y+.205,before],B:V=[xCtr+a,y+.205,before],
 C:V=[xCtr+a,y,after],Q:V=[xCtr-a,y,after];
 const k:V=[0,-d,0];
 w.quad(A,B,C,Q,P.hood,U);
 w.quad(add(A,k),add(B,k),add(C,k),add(Q,k),P.reveal,D);
 w.quad(A,add(A,k),add(Q,k),Q,P.hood,[-1,0,0]);
 w.quad(B,add(B,k),add(C,k),C,P.hood,[1,0,0]);
 w.quad(Q,C,add(C,k),add(Q,k),P.red,[0,0,1]);
 w.quad(A,B,add(B,k),add(A,k),P.hood,[0,0,-1]);
}
function gallery(w:Build,y:number,h:number,shaft:number){
 const inner=rect(y,shaft),outer=rect(y,h),outerLow=rect(y-.128,h),innerLow=rect(y-.128,shaft);
 for(let s=0;s<4;s++){
  const j=(s+1)%4,normal=EXPECTED[s];
  w.quad(inner[s],inner[j],outer[j],outer[s],P.deck,U);
  w.quad(innerLow[s],innerLow[j],outerLow[j],outerLow[s],P.reveal,D);
  w.quad(outerLow[s],outerLow[j],outer[j],outer[s],P.red,normal);
  w.quad(innerLow[s],innerLow[j],inner[j],inner[s],P.reveal,neg(normal));
 }
 const hR=h-.058,points=rect(y,hR);
 for(let i=0;i<4;i++){
  const j=(i+1)%4,start=points[i],end=points[j];
  const a=add(start,[0,.04,0]),b=add(end,[0,.04,0]);
  const capY=.99;
  bar(w,add(a,[0,-.053,0]),add(a,[0,capY+.008,0]),.095,.10,P.red);
  const c=mix(a,b,.5);
  bar(w,add(c,[0,-.051,0]),add(c,[0,capY+.008,0]),.090,.095,P.red);
  for(const h of [.044,.532,capY]){
   bar(w,add(a,[0,h,0]),add(b,[0,h,0]),h===capY?.090:.065,.084,P.red,U);
  }
  const OUT=EXPECTED[i];
  for(const [l,r]of [[.019,.486],[.514,.981]]){
   const p=mix(a,b,l),q=mix(a,b,r);
   bar(w,add(p,mult(OUT,-.019)),add(add(q,[0,capY-.049,0]),mult(OUT,-.019)),.056,.058,P.red,OUT);
   bar(w,add(q,mult(OUT,.020)),add(add(p,[0,capY-.049,0]),mult(OUT,.020)),.056,.058,P.red,OUT);
  }
  for(const t of [.225,.775]){
   const b=mix(outerLow[i],outerLow[j],t),base=mix(rect(y-.835,1.257)[i],rect(y-.835,1.257)[j],t);
   bar(w,base,add(b,mult(OUT,-.085)),.131,.112,P.red,OUT);
  }
 }
}
function rear(w:Build){
 const deck=5.846,hS=1.070;
 solid(w,rect(0,2.646),rect(.139,2.575),P.base);
 walls(w,rect(.139,2.575),rect(deck,hS),[rearEntry,rearSash]);
 gallery(w,deck,1.722,hS);
 solid(w,rect(deck,hS),rect(7.078,1.011),P.wood);
 solid(w,rect(7.025,1.039),rect(7.101,1.039),P.red);
 walls(w,rect(7.101,1.008),rect(8.52,1.008),rearLantern,P.whiteFrame);
 squareCap(w,8.504,1.112,0,.603);
 pipe(w,[
  {at:[0,9.077,0],r:.09},{at:[0,9.26,0],r:.072},{at:[.016,9.438,0],r:.066},
  {at:[.052,9.563,0],r:.061},{at:[.109,9.655,0],r:.064}
 ],P.steel);
 const a=2.575+(hS-2.575)*(2.39-.139)/(deck-.139);
 const b=2.575+(hS-2.575)*(5.29-.139)/(deck-.139);
 awning(w,2.43,.793,0,a-.087,a+.382,.058);
 awning(w,5.276,.693,0,b-.078,b+.303,.038);
}
function subject(w:Build,kind:RangeLightKind){
 if(kind==='front'){w.id=1;front(w);}
 else if(kind==='rear'){w.id=2;rear(w);}
 else throw new TypeError('expected front or rear range light');
}
function result(w:Build,name:string,sun?:Vector3){
 const geometry=w.geometry(),material=makeRangeSurface(sun);
 const mesh=new Mesh(geometry,material);mesh.name=name;
 let released=false;
 return {mesh,geometry,material,dispose(){
  if(!released){released=true;geometry.dispose();material.dispose();}
 }};
}
/** One original local model. Position and registration are left to future verified work. */
export function makeWoodIslandsRangeLight(kind:RangeLightKind,options:{sun?:Vector3}={}){
 const w=new Build();subject(w,kind);return result(w,'Wood Islands range • '+kind,options.sun);
}
export const composition=Object.freeze({
 front:Object.freeze([-4.27,0,.41] as V),rear:Object.freeze([4.10,0,-.32] as V),placement:'studio only'
});
/** One-draw detached comparison only. Offsets are intentionally not geographic. */
export function makeWoodIslandsRangePair(options:{sun?:Vector3}={}){
 const w=new Build(composition.front);subject(w,'front');w.place=composition.rear;subject(w,'rear');
 return result(w,'Wood Islands retired range pair • studio arrangement',options.sun);
}
export function makeRangeStudioFloor(){
 const w=new Build();
 w.quad([-715,-.006,-715],[715,-.006,-715],[715,-.006,715],[-715,-.006,715],P.studioFloor,U);
 return w.geometry();
}
export type RangeLightSurface=ShaderMaterial;

/** Physical opaque depth, in exact original local wall charts; no browser or scene binding. */
import {BufferGeometry, BufferAttribute, Color, ShapeUtils, Vector2, Vector3} from 'three';
export type V2=readonly [number,number];
export type V3=readonly [number,number,number];
export type V4=readonly [number,number,number,number];
export type Wall=Readonly<{owner:number;span:readonly[number,number];width:number;a:V3;A:V3;B:V3;b:V3;normal:V3;tint:V3}>;
type Skin=Readonly<{depth:number;data:readonly V2[]}>;
type Aperture=Readonly<{rect:V4;units:1|2|3;style:'insulated'|'paired'|'picture'}>;
export const PARTS=['body','plinth','fascia','casing','reveal','sash','glass'] as const;
export type Part=typeof PARTS[number];
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export function need(v:unknown,m:string):asserts v{if(!v)throw Error(m);}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const node=(x:number,y:number,z:number):V3=>[x,y,z];
const colour=(hex:number):V3=>{const c=new Color(hex);return [c.r,c.g,c.b];};
const f32=(p:V3):V3=>node(...p.map(Math.fround)as [number,number,number]);
const almost=(a:number,b:number,d:number)=>Math.abs(a-b)<d;
const same=(a:V3,b:V3)=>a.every((x,i)=>Object.is(x,b[i]));
const v3=(a:V3)=>new Vector3(...a);
const ruler=(l:number,b:number,r:number,t:number):readonly V2[]=>[[l,b],[l,t],[r,t],[r,b]];
const corners=(r:V4)=>ruler(...r);
const area=(r:V4)=>(r[2]-r[0])*(r[3]-r[1]);
const inset=(r:V4,lr:number,b:number,t=b):V4=>[r[0]+lr,r[1]+b,r[2]-lr,r[3]-t];
const deepestInset=0.242;

export function designFor(width:number,lower:number,top:number){
 const H=top-lower;
 need(width>=5.5&&width<=26&&H>=3.60&&H<=11,'unsupported ordinary residential-scale wall');
 const broad=width>=10.5&&H>=5.5,compactTall=!broad&&H>=5.45;
 const style=broad?'wide stacked offsets':compactTall?'vertical double bank':'low uneven cottage';
 const band=lower+clamp(H*.115,.46,.77),fascia=top-clamp(H*.055,.21,.33);
 const ap=(u:number,y:number,w:number,h:number,units:1|2|3,style:Aperture['style']):Aperture=>{
  const x=width*u,cy=lower+y*H;return {rect:[x-w/2,cy-h/2,x+w/2,cy+h/2],units,style};
 };
 const openings:readonly Aperture[]=broad?[
  ap(.26,.56,Math.min(3.65,width*.304),Math.min(2.06,H*.29),3,'picture'),
  ap(.73,.505,Math.min(2.48,width*.214),Math.min(1.81,H*.26),2,'paired'),
  ap(.67,.806,Math.min(1.31,width*.12),Math.min(1.17,H*.16),1,'insulated'),
 ]:compactTall?[
  ap(.46,.648,Math.min(3.25,width*.46),Math.min(1.97,H*.33),3,'picture'),
  ap(.69,.285,Math.min(1.52,width*.25),Math.min(1.30,H*.24),1,'insulated'),
 ]:[
  ap(.34,.605,Math.min(3.05,width*.40),Math.min(1.69,H*.42),3,'picture'),
  ap(.775,.56,Math.min(1.63,width*.218),Math.min(1.45,H*.39),1,'insulated'),
 ];
 const reserves={corner:.43,plinth:.22,fascia:.22,pair:.28,maximumInset:deepestInset};
 for(const [i,o]of openings.entries()){
  const r=o.rect;
  need(r[0]>=reserves.corner&&r[2]<=width-reserves.corner&&r[1]>=band+reserves.plinth&&r[3]<=fascia-reserves.fascia&&area(r)>1.05,
   'authored opening leaves supporting wall reserves');
  for(const p of openings.slice(0,i)){
   const a=p.rect;
   need(r[2]+reserves.pair<=a[0]||a[2]+reserves.pair<=r[0]||r[3]+reserves.pair<=a[1]||a[3]+reserves.pair<=r[1],
    'openings or physical reveals compete');
  }
 }
 // Distinct, illustrative paint/trim families; no measured source palette.
 const colours=broad?{body:0x829090,plinth:0x626e68,fascia:0xa5aa98,casing:0xb8b7a3,reveal:0x677b79,sash:0xa4ac9b,glass:0x4f6268}:
   compactTall?{body:0xa2967d,plinth:0x706f66,fascia:0xb9ad93,casing:0xc3b59a,reveal:0x797a70,sash:0xb2aa90,glass:0x4c626b}:
    {body:0xa49b88,plinth:0x777971,fascia:0xb8aa90,casing:0xc3baa2,reveal:0x838982,sash:0xaeb49f,glass:0x526770};
 return {style,band,fascia,openings,reserves,colours};
}

type ChartPoint=readonly [number,number,number]; // local horizontal metre, absolute Y, inward depth
type Tri=readonly [ChartPoint,ChartPoint,ChartPoint];
type Face=Readonly<{pts:Tri;part:Part}>;
const pt=(p:V2,d:number):ChartPoint=>[p[0],p[1],d];
function quad(out:Face[],p:readonly [ChartPoint,ChartPoint,ChartPoint,ChartPoint],part:Part) {
 out.push({pts:[p[0],p[1],p[2]],part},{pts:[p[0],p[2],p[3]],part});
}
function ring(out:Face[],a:Skin,b:Skin,part:Part) {
 for(let i=0;i<4;i++){
  const j=(i+1)%4;quad(out,[pt(a.data[i],a.depth),pt(a.data[j],a.depth),pt(b.data[j],b.depth),pt(b.data[i],b.depth)],part);
 }
}
function rect(out:Face[],area0:V4,depth:number,part:Part){
 const a=corners(area0).map(p=>pt(p,depth));
 quad(out,[a[0],a[1],a[2],a[3]],part);
}
function skin(out:Face[],lo:V4,hi:V4,depth0:number,depth1:number,part:Part){
 ring(out,{data:corners(lo),depth:depth0},{data:corners(hi),depth:depth1},part);
}
export function glazingRect(a:Aperture):V4{return inset(a.rect,.237,.268,.219);}
function opening(out:Face[],a:Aperture){
 const A=a.rect, B=inset(A,.087,.10,.089), C=inset(A,.196,.225,.175),D=glazingRect(a);
 // Continuous open well and two separate physical wall recesses. The lower
 // lip is wider, so it reads as a sill, not a stripe across the whole house.
 skin(out,A,B,0,.028,'casing');
 skin(out,B,C,.028,.088,'casing');
 skin(out,C,D,.088,.242,'reveal');
 const [l,b,r,t]=D;
 need(r>l&&t>b,'no actual pane remaining');
 const cuts=a.units===3?[l+(r-l)*.228,l+(r-l)*.771]:a.units===2?[(l+r)*.5]:[];
 const rail=a.units===3?.094:.121;
 const join=(.164-.088)/(.242-.088),frontB=mix(C[1],b,join),frontT=mix(C[3],t,join);
 let at=l;
 for(const x of [...cuts,r]){
  const left=x===r?r:x-rail/2;
  rect(out,[at,b,left,t],.242,'glass');
  if(x!==r){
   const right=x+rail/2;
   // Distributed opaque sash and sides; the glazing is cut around the
   // mullion, not rendered twice in the same plane.
   rect(out,[left,frontB,right,frontT],.164,'sash');
   quad(out,[[left,b,.242],[left,t,.242],[left,frontT,.164],[left,frontB,.164]],'reveal');
   quad(out,[[right,frontB,.164],[right,frontT,.164],[right,t,.242],[right,b,.242]],'reveal');
   // Sash ends meet the sloped reveal exactly; no overlapping end caps.
   at=right;
  }
 }
}

export function construct(w:Wall){
 const slot=(p:V3)=>p.every(Number.isFinite);
 need([w.a,w.A,w.B,w.b,w.normal,w.tint].every(slot)&&w.A[1]===w.B[1]&&w.a[0]===w.A[0]&&w.b[0]===w.B[0]&&w.a[2]===w.A[2]&&w.b[2]===w.B[2],'not an authentic vertical old wall quad');
 const dx=w.b[0]-w.a[0],dz=w.b[2]-w.a[2],width=Math.hypot(dx,dz);
 need(almost(width,w.width,.0003),'wrong signed width');
 const height=w.A[1]-Math.max(w.a[1],w.b[1]);
 const axis=node(dx/width,0,dz/width),normal=node(axis[2],0,-axis[0]);
 need(v3(normal).dot(v3(w.normal))>.999999,'signed front winding disagrees');
 const toe=(u:number)=>mix(w.a[1],w.b[1],u/width);
 const map=(p:ChartPoint):V3=>{
  const [x,y,inset]=p;
  if(x===0&&inset===0){if(y===w.a[1])return w.a;if(y===w.A[1])return w.A;}
  if(x===width&&inset===0){if(y===w.b[1])return w.b;if(y===w.B[1])return w.B;}
  return [mix(w.a[0],w.b[0],x/width)-inset*normal[0],y,mix(w.a[2],w.b[2],x/width)-inset*normal[2]];
 };
 const d=designFor(width,Math.max(w.a[1],w.b[1]),w.A[1]), faces:Face[]=[];
 quad(faces,[[0,w.a[1],0],[0,d.band,0],[width,d.band,0],[width,w.b[1],0]],'plinth');
 quad(faces,[[0,d.fascia,0],[0,w.A[1],0],[width,w.B[1],0],[width,d.fascia,0]],'fascia');
 const body=ruler(0,d.band,width,d.fascia),holes=d.openings.map(p=>corners(p.rect));
 const points=[...body,...holes.flat()];
 const indices=ShapeUtils.triangulateShape(body.map(p=>new Vector2(...p)),holes.map(h=>h.map(p=>new Vector2(...p))));
 let wallArea=0;
 for(const tr of indices){
  const [a,b,c]=tr.map(i=>points[i]);
  const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  need(Math.abs(cross)>1e-10,'degenerate body tessellation');
  wallArea+=Math.abs(cross)*.5;
  faces.push({pts:cross>0?[pt(a,0),pt(c,0),pt(b,0)]:[pt(a,0),pt(b,0),pt(c,0)],part:'body'});
 }
 const holeArea=d.openings.reduce((n,g)=>n+area(g.rect),0);
 need(almost(wallArea+holeArea,width*(d.fascia-d.band),1e-8),'front mask does not exactly partition into wall and openings');
 for(const o of d.openings)opening(faces,o);
 const P:number[]=[],N:number[]=[],C:number[]=[],U:number[]=[],K:number[]=[];
 const palette=Object.fromEntries(PARTS.map(k=>[k,colour(d.colours[k])]))as Record<Part,V3>;
 for(const t of faces){
  const p=t.pts.map(a=>f32(map(a)));
  const a=v3(p[0]),b=v3(p[1]),c=v3(p[2]),n=b.sub(a).cross(c.sub(a));
  need(n.lengthSq()>1e-10&&Number.isFinite(n.lengthSq()),'degenerate typed face');
  n.normalize();
  if(['body','plinth','fascia','glass','sash'].includes(t.part))need(n.dot(v3(normal))>.99999,'flipped planar wall/chart');
  for(const [j,[u,y,inside]]of t.pts.entries()){
   need(u>=0&&u<=width&&y>=toe(u)-1e-12&&y<=w.A[1]&&inside>=0&&inside<=deepestInset,'new art leaves frozen wall extent');
   const x=p[j];
   const fade=t.part==='body'?.95+.06*clamp((y-d.band)/(d.fascia-d.band),0,1):1;
   const col=palette[t.part];
   P.push(...x);N.push(...n.toArray());C.push(...col.map((c,k)=>(t.part==='body'?c*.84+clamp(w.tint[k],.06,.60)*.16:c)*fade));
   U.push(u,y-toe(u));K.push(PARTS.indexOf(t.part));
  }
 }
 const triplets=Array.from({length:P.length/3},(_,i)=>node(P[i*3],P[i*3+1],P[i*3+2]));
 need([w.a,w.A,w.B,w.b].every(q=>triplets.some(x=>same(x,q))),'a physical old corner was lost');
 const wallColours=colour(d.colours.body);
 return {wall:w,axes:{axis,normal},baseline:{width,height,lowerToes:[w.a[1],w.b[1]],toe,Eave:w.A[1]},design:d,map,faces,chartCoverage:{wallArea,holeArea},
  P:new Float32Array(P),N:new Float32Array(N),C:new Float32Array(C),UV:new Float32Array(U),role:new Uint8Array(K),
  triangles:faces.length,bodyReference:wallColours};
}

export type Join=ReturnType<typeof construct>;
export function geometryOf(parts:readonly Join[]){
 need(parts.length>0&&parts.length<=8,'unsupported detached cohort count');
 function lane<T extends Float32Array|Uint8Array>(pick:(s:Join)=>T,n:number){
  const slices=parts.map(pick),A=slices[0].constructor as {new(n:number):T};
  const dst=new A(slices.reduce((a,b)=>a+b.length,0));let i=0;
  for(const a of slices){dst.set(a,i);i+=a.length;}
  return new BufferAttribute(dst,n,false);
 }
 const g=new BufferGeometry();
 g.setAttribute('position',lane(x=>x.P,3));g.setAttribute('normal',lane(x=>x.N,3));g.setAttribute('color',lane(x=>x.C,3));
 g.setAttribute('uv',lane(x=>x.UV,2));g.setAttribute('joineryRole',lane(x=>x.role,1));
 g.computeBoundingBox();g.computeBoundingSphere();return g;
}

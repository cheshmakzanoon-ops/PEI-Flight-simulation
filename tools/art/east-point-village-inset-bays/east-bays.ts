/**
 * Original inset courtyard wall illustration for one signed virtual East Point shell.
 * Offline/studio only; no geographic transform is used by the mesh helpers.
 * Keeps old gable, roof and toes. Not the real current structure or a street entrance.
 */
import * as T from 'three';

export const THREE_REVISION='187';
export const OWNER='q1333/193';
export const ENVELOPE_SHA='69d7849cf60313ed3166d717d770512d599f4904aa9945b2a483234452a008dc';
type XYZ=[number,number,number];
type V2=[number,number];
type Rect=[number,number,number,number];
export type Lane='position'|'normal'|'color'|'uv'|'topFlag'|'facadeStyle';
export type Original={owner:string;row:number;wire:string;span:number[];local:XYZ;payload:Record<Lane,number[]>;negativeZeros:Record<Lane,number[]>};
export type Role='wall'|'rim'|'head'|'end'|'ledge'|'back'|'panel'|'glass'|'original';
const code:Record<Role,number>={original:0,wall:1,rim:2,head:3,end:4,ledge:5,back:6,panel:7,glass:8};
const shades:Record<Role,string>={original:'#adb7b7',wall:'#a5aaa0',rim:'#bfc3b4',head:'#797f77',end:'#9ca491',ledge:'#abb5a7',back:'#8a9588',panel:'#7d8b7f',glass:'#465c63'};
const palette=Object.fromEntries(Object.entries(shades).map(([k,v])=>[k,new T.Color(v)])) as Record<Role,T.Color>;
export const SIZE={position:3,normal:3,color:3,uv:2,topFlag:1,facadeStyle:1} as const;
const xyz=(v:T.Vector3):XYZ=>[v.x,v.y,v.z];
const v3=(x:XYZ)=>new T.Vector3(...x);
const length=(a:V2,b:V2)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const positive=(x:unknown,s:string):void=>{if(!x)throw new Error(s);};
const relative=(p:XYZ,anchor:XYZ):XYZ=>[p[0]-anchor[0],p[1]-anchor[1],p[2]-anchor[2]];
function same(a:number[],b:number[]){return a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));}
const xyOf=(r:Rect):V2[]=>[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]];
const inset=(r:Rect,x:number,y:number):Rect=>[r[0]+x,r[1]-x,r[2]+y,r[3]-y];
const use=(p:number[],i:number):XYZ=>[p[3*i],p[3*i+1],p[3*i+2]];
const triple=(a:XYZ,b:XYZ,c:XYZ)=>v3(b).sub(v3(a)).cross(v3(c).sub(v3(a)));
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
interface Opening { role:string; outer:Rect; depth:number; bevel:[number,number,number]; floors:number; splits:number[] }
interface Face { id:number; a:XYZ;b:XYZ; top:number; w:number; u:XYZ; n:XYZ; yOffset:number; openings:Opening[] }
type Part={face:number;role:Role;start:number;end:number; opening:string};
type Shape={position:Float32Array;normal:Float32Array;color:Float32Array;uv:Float32Array;role:Uint8Array;geometry:T.BufferGeometry;parts:Part[]};
type Seats={geometry:T.BufferGeometry;face:Face[];authored:Shape;unchanged:T.BufferGeometry};
const fixedDesign = [
 [
  {role:'shelter',outer:[1.35,5.95,12.63,15.04],depth:.76,bevel:[.21,.11,.09],floors:.59,splits:[.58]},
  {role:'long-pair',outer:[8.50,11.45,13.03,14.94],depth:.34,bevel:[.15,.09,.085],floors:.22,splits:[.43]},
 ],
 [
  {role:'return-pair',outer:[3.15,6.98,12.71,14.76],depth:.56,bevel:[.19,.11,.09],floors:.40,splits:[.66]},
 ],
] as const;

const verified=new WeakSet<object>();
export async function sealedOriginal(raw:Uint8Array):Promise<Original>{
 const snapshot=Uint8Array.from(raw);
 positive(snapshot.byteLength<25000&&!!globalThis.crypto?.subtle,'no exact source verifier');
 const d=await globalThis.crypto.subtle.digest('SHA-256',snapshot);
 const hash=Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('');
 positive(hash===ENVELOPE_SHA,'old source digest mismatch');
 const input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(snapshot)) as Original;
 for(const k of Object.keys(SIZE) as Lane[]){
  const words=input.payload[k], zeros=input.negativeZeros[k];
  for(const i of zeros){positive(words[i]===0,'signed zero fit');words[i]=-0;}
  Object.freeze(words);Object.freeze(zeros);
 }
 Object.freeze(input.negativeZeros);
 Object.freeze(input.payload); Object.freeze(input.local); Object.freeze(input.span); Object.freeze(input);
 verified.add(input); return input;
}
function owned(input:Original) {
 positive(verified.has(input),'expected exact sealed old source object');
 positive(T.REVISION===THREE_REVISION&&input.owner==='q1333'&&input.row===193&&same(input.span,[10770,10812])&&
  input.wire==='bcc9434d46fb77c23f15b94c02f0a7758f3dcfcf61cfa96f6336055347f83279'&&same(input.local,[4431.0439453125,11.54275131225586,842.0452270507812]),'wrong enrolled virtual shell');
 for(const k of Object.keys(SIZE) as Lane[]) {
  const v=input.payload[k];positive(Array.isArray(v)&&v.length===42*SIZE[k]&&v.every(x=>Number.isFinite(x)&&Math.fround(x)===x),`wrong old lane ${k}`);
 }
 positive(input.payload.topFlag.every((x,i)=>x===+(i>=24&&i<36))&&input.payload.facadeStyle.every(x=>x===0),'protected roof or style layout');
}
export function charts(input:Original):Face[] {
 owned(input);
 const old=input.payload.position, O=input.local;
 const result:Face[]=[];
 for(let id=0;id<2;id++) {
 const [a,h,j,a2,j2,b]=Array.from({length:6},(_,k)=>relative(use(old,6*id+k),O));
 positive(same(a,a2)&&same(j,j2)&&a[0]===h[0]&&a[2]===h[2]&&b[0]===j[0]&&b[2]===j[2]&&h[1]===j[1]&&h[1]>Math.max(a[1],b[1])+3.90,'unexpected wall');
 const w=length([a[0],a[2]],[b[0],b[2]]), t:XYZ=[(b[0]-a[0])/w,0,(b[2]-a[2])/w], n:XYZ=[t[2],0,-t[0]];
 positive(w>8&&w<14&&v3(n).dot(v3(use(input.payload.normal,6*id)))>.999,'no signed outward role');
 const openings:Opening[]=fixedDesign[id].map(q=>({role:q.role,outer:[q.outer[0],q.outer[1],q.outer[2]-O[1],q.outer[3]-O[1]],depth:q.depth,bevel:[...q.bevel],floors:q.floors,splits:[...q.splits]}));
 for(const x of openings)positive(x.outer[0]>=1&&x.outer[1]<=w-1&&x.outer[2]>=Math.max(a[1],b[1])+.8&&x.outer[3]<=h[1]-.70&&x.depth>0&&x.depth<1,'uncontracted old corners');
 result.push({id,a,b,top:h[1],w,u:t,n,yOffset:O[1],openings});
 }
 positive(same(result[0].b,result[1].a),'shared corner drift');
 return result;
}
export function chartPoint(f:Face, u:number,v:number, depth:number):XYZ {
 if(depth===0&&u===0)return [f.a[0],v,f.a[2]];
 if(depth===0&&u===f.w)return [f.b[0],v,f.b[2]];
 return [f.a[0]+u*f.u[0]-depth*f.n[0],v,f.a[2]+u*f.u[2]-depth*f.n[2]];
}
export function clearOutline(f:Face):V2[]{return [[0,f.a[1]],[f.w,f.b[1]],[f.w,f.top],[0,f.top]];}
function fromOld(input:Original,begin=0,end=42){
 const g=new T.BufferGeometry();
 for(const k of Object.keys(SIZE) as Lane[]){
  const value=input.payload[k].slice(begin*SIZE[k],end*SIZE[k]);
  if(k==='position')for(let j=0;j<value.length;j++)value[j]-=input.local[j%3];
  g.setAttribute(k,new T.BufferAttribute(k==='facadeStyle'?Uint8Array.from(value):Float32Array.from(value),SIZE[k]));
 }
 g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}

export function makeStudy(input:Original):Seats {
 const f=charts(input), parts:Part[]=[], P:number[]=[], N:number[]=[], C:number[]=[], UV:number[]=[], R:number[]=[];
 const pv=(face:Face,x:V2,d:number):XYZ=>chartPoint(face,x[0],x[1],d);
 const color=(r:Role, y:number, u:number)=>{
  const q=palette[r].clone();
  if(r==='wall') {
   const bottom=T.MathUtils.smoothstep(y,.32,1.03), copper=(.997+.025*Math.sin(u*.41+y*.49));
   return q.multiplyScalar((.839+.161*bottom)*copper);
  }
  if(r==='glass')return q.multiplyScalar(.94+.09*T.MathUtils.smoothstep(y,1.5,2.95));
  return q;
 };
 function vertex(role:Role,p:XYZ,n:XYZ,uv:V2){P.push(...p);N.push(...n);C.push(...color(role,uv[1],uv[0]).toArray());UV.push(...uv);R.push(code[role]);}
 function faceTri(f:Face,role:Role,point:V2[],z:number[],wanted:XYZ) {
  let rays=point.map((x,i)=>pv(f,x,z[i]));
  let n=triple(rays[0],rays[1],rays[2]);positive(n.lengthSq()>1e-16,'degenerate authored face');
  if(n.dot(v3(wanted))<0){rays=[rays[0],rays[2],rays[1]];point=[point[0],point[2],point[1]];n.negate();}
  positive(n.dot(v3(wanted))>1e-10,'bad surface winding');n.normalize();
  rays.forEach((p,i)=>vertex(role,p,xyz(n),point[i]));
 }
 function log(f:Face,role:Role,op:string,fn:()=>void){const start=P.length/3;fn();const end=P.length/3;positive(end>start&&(end-start)%3===0,'empty role');parts.push({face:f.id,role,start,end,opening:op});}
 function plane(f:Face,outer:V2[],holes:V2[][],d:number,r:Role,op:string){
  log(f,r,op,()=>{
  const tVec=(v:V2)=>new T.Vector2(...v);
  const xy=outer.concat(...holes);
  const indices=T.ShapeUtils.triangulateShape(outer.map(tVec),holes.map(h=>h.map(tVec)));
  for(const i of indices)faceTri(f,r,i.map(j=>xy[j]),[d,d,d],f.n);
  });
 }
 function ring(f:Face,outer:Rect,inner:Rect,d:number,end:number,roles:Role[],op:string){
  const a=xyOf(outer),b=xyOf(inner), U=f.u, targets:[XYZ,XYZ,XYZ,XYZ]=[[0,1,0],[-U[0],0,-U[2]],[0,-1,0],U];
  for(let i=0;i<4;i++){
   const j=(i+1)%4,r=roles[i];
   log(f,r,op,()=>{
    faceTri(f,r,[a[i],a[j],b[j]],[d,d,end],targets[i]);faceTri(f,r,[a[i],b[j],b[i]],[d,end,end],targets[i]);
   });
  }
 }
 for(const q of f){
  plane(q,clearOutline(q),q.openings.map(x=>xyOf(x.outer)),0,'wall','perimeter');
  for(const x of q.openings){
   const bevel=inset(x.outer,x.bevel[0],x.bevel[1]);
   const inner=inset(bevel,.045,.035);
   ring(q,x.outer,bevel,0,x.bevel[2],['ledge','rim','rim','rim'],x.role);
   ring(q,bevel,inner,x.bevel[2],x.depth-.053,['ledge','end','head','end'],x.role);
   const inside=inset(inner,.10,.095), bottom=inside[2]+x.floors;
   const panel:Rect=[inside[0],inside[1],inside[2],bottom-.095];
   const marks=[inside[0],...x.splits.map(s=>mix(inside[0],inside[1],s)),inside[1]];
   const glass:Rect[]=marks.slice(0,-1).map((t,i)=>[t+(i===0?0:.081),marks[i+1]-(i===marks.length-2?0:.081),bottom+.055*i,inside[3]-.037*i]);
   const apertures=[panel,...glass];
   plane(q,xyOf(inner),apertures.map(xyOf),x.depth-.053,'back',x.role);
   for(let i=0;i<apertures.length;i++){
    const x0=apertures[i], inner=inset(x0,i===0?.014:.042,i===0?.009:.034);
    ring(q,x0,inner,x.depth-.053,x.depth,['rim','rim','rim','rim'],x.role);
    plane(q,xyOf(inner),[],x.depth,i===0?'panel':'glass',x.role);
   }
  }
 }
 const buffer={position:Float32Array.from(P),normal:Float32Array.from(N),color:Float32Array.from(C),uv:Float32Array.from(UV),role:Uint8Array.from(R)};
 const g=new T.BufferGeometry();
 for(const [name,a] of Object.entries(buffer))g.setAttribute(name,new T.BufferAttribute(a,name==='uv'?2:name==='role'?1:3));
 g.computeBoundingBox();g.computeBoundingSphere();
 return {geometry:fromOld(input),face:f,authored:{...buffer,parts,geometry:g},unchanged:fromOld(input,12,42)};
}

/** Both are explicitly studio materials; not the game's linked light/sky or texture program. */
export function createStudio(input:Original,active:boolean){
 const s=makeStudy(input), root=new T.Group();
 const b=new T.MeshStandardMaterial({color:'#aab2ac',roughness:.88,metalness:0,opacity:1,transparent:false,side:T.FrontSide});
 const a=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.88,metalness:0,opacity:1,transparent:false,side:T.FrontSide});
 root.add(new T.Mesh(active?s.unchanged:s.geometry,b));
 if(active)root.add(new T.Mesh(s.authored.geometry,a));
 return {root,authored:s.authored,dispose(){for(const g of [s.geometry,s.unchanged,s.authored.geometry])g.dispose();a.dispose();b.dispose();}};
}

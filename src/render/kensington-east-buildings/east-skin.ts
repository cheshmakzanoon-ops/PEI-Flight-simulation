/* Private geometry/workbench only. No app, route, render or scene import. */
import {BufferAttribute, BufferGeometry} from 'three';
import {makeDetachedFacade, type Loom,type Finish,type WallEnvelope} from './facade-kit.ts';
import {SOURCE} from './source-pins.ts';
type P=readonly [number,number,number];
type ID=426|493|312;
type Lane='position'|'normal'|'uv'|'color'|'topFlag'|'facadeStyle';
const IDs=[426,493,312]as const;
const N0=SOURCE.qCount;
const laneKeys=['position','normal','uv','color','topFlag','facadeStyle']as const;
const width={position:3,normal:3,uv:2,color:3,topFlag:1,facadeStyle:1}as const;
const options:Readonly<Record<ID,[Loom,Finish]>>={
 426:['broad-pair','greyed-sage'],493:['uneven-bay','soft-ochre'],312:['near-pair','oyster-ash'],
};
const eMembers=['position','normal','uv','color','topFlag','facadeStyle','eastLook']as const;
const yEqual=(a:number,b:number)=>Math.abs(a-b)<=.000001;
const dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a:P,b:P):P=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const plus=(a:P,b:P):P=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mult=(a:P,w:number):P=>[a[0]*w,a[1]*w,a[2]*w];
const cross=(a:P,b:P):P=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=(a:P):P=>{const l=Math.hypot(...a);if(l<=0)throw new Error('wall basis');return mult(a,1/l)};
const at=(b:ArrayLike<number>,n:number):P=>[b[n*3],b[n*3+1],b[n*3+2]];
const assert=(b:unknown,m:string)=>{if(!b)throw new Error(m)};
const rgb=(x:number)=>{const v=x/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
interface FrameDiag {
 readonly id:ID;
 readonly sourceFront:readonly [number,number];
 readonly protectedCap:readonly [number,number];
 readonly sourcePlanNormal:P;
 readonly fromToe:P;
 readonly faceAlong:P;
 readonly widthM:number;
 readonly baseY:number;
 readonly oldSideToeY:readonly [number,number];
 readonly oldSideEaveY:readonly [number,number];
 readonly tailRows:readonly [number,number];
 readonly exteriorPlanSnapMaxM:number;
 readonly inwardM:number;
 readonly candidateSkinTriangles:number;
 readonly inboardTriangles:number;
 readonly pattern:Loom;
 readonly profile:Finish;
 readonly hasNativeInboardProof:false;
 readonly claritySillLiftM:number;
}
interface Authenticated {
 readonly stock:BufferGeometry;
 readonly refs:readonly BufferAttribute[];
 readonly versions:readonly number[];
 readonly arrays:readonly unknown[];
}
function structurallyCurrent(s:BufferGeometry){
 return s.index===null&&s.groups.length===0&&s.drawRange.start===0&&s.drawRange.count===Infinity&&
  s.indirect===null&&!s.morphTargetsRelative&&Object.keys(s.attributes).length===6&&Object.keys(s.morphAttributes).length===0&&
  laneKeys.every(k=>{
   const p=s.getAttribute(k);
   return p instanceof BufferAttribute&&p.itemSize===width[k]&&p.count===N0&&!p.normalized&&
    (k==='facadeStyle'?p.array instanceof Uint8Array:p.array instanceof Float32Array)&&p.array.byteLength===SOURCE.expectedOriginal[k].bytes;
  });
}
function authenticatedStill(a:Authenticated){
 const s=a.stock;
 return structurallyCurrent(s)&&laneKeys.every((k,i)=>s.getAttribute(k)===a.refs[i]&&a.refs[i].version===a.versions[i]&&a.refs[i].array===a.arrays[i]);
}
export interface EastDetachedGeometry{
 readonly source:BufferGeometry;
 readonly geometry:BufferGeometry;
 readonly wholeLedger:readonly FrameDiag[];
 readonly sourceOnlyLiveCheck:()=>boolean;
 readonly candidateOnlyLiveCheck:()=>boolean;
 readonly sourceIndexCount:number;
 readonly candidateIndexCount:number;
 readonly roleArity:4;
 readonly noRuntimeAuthority:true;
}
function chart(original:Float32Array,id:ID){
 const [a,b]=SOURCE.rows[id].front;
 assert(b-a===6&&a%3===0,'unexpected range');
 const p0=at(original,a),p1=at(original,a+1),p2=at(original,a+2);
 const np=norm(cross(sub(p1,p0),sub(p2,p0)));
 const rows=Array.from({length:6},(_,i)=>at(original,a+i));
 const offs=new Map<string,P[]>();
 for(const p of rows){
  const k=p[0]+','+p[2],a=offs.get(k)??[];a.push(p);offs.set(k,a);
 }
 assert(offs.size===2&&Math.abs(np[1])<1e-7,'not two vertical old plan columns');
 const column=[...offs.values()].map(r=>r.sort((a,b)=>a[1]-b[1]));
 assert(column.every(r=>r.length>=2&&r[0][1]<r.at(-1)![1]),'incomplete old columns');
 let [x,y]=column;
 const along=()=>norm([y[0][0]-x[0][0],0,y[0][2]-x[0][2]]);
 const up:P=[0,1,0];
 if(dot(cross(along(),up),np)<0)[x,y]=[y,x];
 const l=along(),normal=norm(cross(l,up));
 assert(dot(normal,np)>.9999999,'plane winding drift');
 const base=Math.min(x[0][1],y[0][1]);
 const toe=[x[0][1],y[0][1]]as const,head=[x.at(-1)![1],y.at(-1)![1]]as const;
 const d=Math.hypot(y[0][0]-x[0][0],0,y[0][2]-x[0][2]);
 const claritySillLiftM:Readonly<Record<ID,number>>={426:0,493:.08,312:.32};
 const panel:WallEnvelope={width:d,toe:[toe[0]-base,toe[1]-base],eave:[head[0]-base,head[1]-base],availableInboardM:.34,claritySillLiftM:claritySillLiftM[id]};
 return {a,b,d,l,normal,base,x,y,toe,head,panel,x0:x[0]};
}
/** Full original six typed banks become a bit-identical prefix.
 * The detached U16 draw selection is identical row order except for the exact
 * three original front spans (18 vertices), then adds only the modeled skins.
 * No old app draw or object is touched. Proof material must be bound elsewhere.
 */
export async function prepareEastDetached(stock:BufferGeometry):Promise<EastDetachedGeometry>{
 assert(structurallyCurrent(stock),'original Q is not exact unindexed six-bank DrawArrays');
 const refs=laneKeys.map(k=>stock.getAttribute(k)as BufferAttribute);
 const a:Authenticated={stock,refs,versions:refs.map(a=>a.version),arrays:refs.map(a=>a.array)};
 // Snapshot exact bytes BEFORE awaiting hashes; avoid typed offset/padding aliases.
 const raw=Object.fromEntries(laneKeys.map((k,i)=>[k,refs[i].array.slice()]))as Record<Lane,Float32Array|Uint8Array>;
 for(const k of laneKeys){
  const r=raw[k],buf=new Uint8Array(r.buffer,r.byteOffset,r.byteLength).slice();
  const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('');
  assert(h===SOURCE.expectedOriginal[k].sha256,'original Q signed bank mismatch: '+k);
 }
 assert(authenticatedStill(a),'original Q lease changed while proving bytes');
 // Also reject raw writes that violate the explicit THREE version contract
 // during this async prepare. No per-frame hashing is proposed.
 for(let q=0;q<laneKeys.length;q++){
  const v=refs[q].array,old=raw[laneKeys[q]];
  const actual=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);
  const signed=new Uint8Array(old.buffer,old.byteOffset,old.byteLength);
  assert(actual.every((n,i)=>n===signed[i]),'original Q bytes changed while verifying');
 }
 const originals=raw.position as Float32Array;
 const tail=Object.fromEntries(eMembers.map(k=>[k,[]as number[]]))as Record<(typeof eMembers)[number],number[]>;
 const ledger:FrameDiag[]=[];let theirCount=0;
 const exclude=new Set<number>();
 for(const id of IDs){
  const model=chart(originals,id);
  for(let j=model.a;j<model.b;j++){
   assert(!exclude.has(j)&&raw.topFlag[j]===0&&raw.facadeStyle[j]===0,'wrong old wall row scope');
   exclude.add(j);
  }
  const [loom,finish]=options[id];
  const q=makeDetachedFacade(model.panel,loom,finish);
  const gt=q.geometry.attributes;
  assert(gt.position.count%3===0&&q.counts.inboard>=60,'missing modelled backing');
  const start=N0+theirCount;
  const {x0,l,normal,base,d}=model,o:P=[x0[0],base,x0[2]];
  const use:readonly P[]=Array.from({length:6},(_,i)=>at(originals,model.a+i));
  const rgbOld=at(raw.color as Float32Array,model.a);
  let snap=0,meshMin=0;
  for(let i=0;i<gt.position.count;i++){
   const w=at(gt.position.array as Float32Array,i),n=at(gt.normal.array as Float32Array,i),
    co=gt.templateCourse,role=gt.templateRole.array[i],rgbNew=at(gt.templateColor.array,i);
   let absolute=plus(o,plus(mult(l,w[0]),plus([0,w[1],0],mult(normal,w[2])))).map(Math.fround)as unknown as P;
   if(w[2]===0){
    // Literal shared corner reuse. Strip boundary extrapolations are
    // measured below, never claimed pixel-exact in a new native frame.
    const corner=use.find(p=>Math.hypot(...sub(p,absolute))<.00015);
    if(corner)absolute=corner;
   }
   const sep=dot(sub(absolute,o),normal);
   if(w[2]===0)snap=Math.max(snap,Math.abs(sep));else meshMin=Math.min(meshMin,sep);
   const n1=norm(plus(mult(l,n[0]),plus([0,n[1],0],mult(normal,n[2]))));
   tail.position.push(...absolute);tail.normal.push(...n1);
   tail.uv.push(w[0],co.getZ(i));
   // Sober original body's existing pigment is the majority donor. Joinery
   // is generic, muted and not treated as observed source materials.
   tail.color.push(...rgbNew.map((t,c)=>role===0?.72*rgbOld[c]+.28*rgb(t):rgb(t)));
   tail.topFlag.push(0);tail.facadeStyle.push(0);
   tail.eastLook.push(co.getY(i),co.getZ(i),co.getW(i),role+1);
  }
  theirCount+=gt.position.count;
  q.geometry.dispose();
  assert(snap<.00010&&meshMin<-.2839&&meshMin>-.2841,'new lip outside measured plane budget');
  // Both exact corners at both ends appear in skin. No orientation-dependent
  // typo can accidentally move a source floor/upper attachment point.
  for(const p of [model.x[0],model.x.at(-1)!,model.y[0],model.y.at(-1)!]){
   let seen=false;
   for(let i=(start-N0)*3;i<tail.position.length;i+=3){
    if(p.every((v,j)=>Object.is(v,tail.position[i+j]))){seen=true;break;}
   }
   assert(seen,'literal old toe or eave corner omitted');
  }
  ledger.push({id,sourceFront:SOURCE.rows[id].front,protectedCap:SOURCE.rows[id].cap,sourcePlanNormal:normal,
   fromToe:x0,faceAlong:l,widthM:d,baseY:base,oldSideToeY:model.toe,oldSideEaveY:model.head,tailRows:[start,N0+theirCount],
   exteriorPlanSnapMaxM:snap,inwardM:-meshMin,candidateSkinTriangles:q.counts.skin,inboardTriangles:q.counts.inboard,pattern:loom,profile:finish,
   hasNativeInboardProof:false,claritySillLiftM:model.panel.claritySillLiftM??0});
 }
 assert(exclude.size===18&&theirCount===750&&N0+theirCount<65536,'incorrect detached one-owner draw budget');
 const out=new BufferGeometry();
 for(const k of laneKeys){
  const r=raw[k],len=width[k]*(N0+theirCount),v=k==='facadeStyle'?new Uint8Array(len):new Float32Array(len);
  v.set(r);v.set(tail[k],r.length);
  out.setAttribute(k,new BufferAttribute(v,width[k],false));
 }
 const looks=new Float32Array((N0+theirCount)*4);looks.set(tail.eastLook,N0*4);
 out.setAttribute('eastLook',new BufferAttribute(looks,4,false));
 const e=new Uint16Array(N0-exclude.size+theirCount);
 for(let i=0,j=0;i<N0+theirCount;i++)if(!exclude.has(i))e[j++]=i;
 out.setIndex(new BufferAttribute(e,1,false));out.computeBoundingBox();out.computeBoundingSphere();
 const seal=eMembers.map(k=>out.getAttribute(k)as BufferAttribute),ix=out.index!,versions=seal.map(a=>a.version),arrays=seal.map(a=>a.array),iv=ix.version,indexArray=ix.array;
 let disposed=false;
 out.addEventListener('dispose',()=>{disposed=true});
 return {source:stock,geometry:out,wholeLedger:Object.freeze(ledger),sourceOnlyLiveCheck:()=>authenticatedStill(a),
  sourceIndexCount:N0,candidateIndexCount:e.length,roleArity:4,noRuntimeAuthority:true,
  candidateOnlyLiveCheck:()=>!disposed&&out.index===ix&&ix.version===iv&&ix.array===indexArray&&out.groups.length===0&&
    out.drawRange.start===0&&out.drawRange.count===Infinity&&out.indirect===null&&!out.morphTargetsRelative&&
    Object.keys(out.morphAttributes).length===0&&Object.keys(out.attributes).length===7&&
    eMembers.every((k,i)=>out.getAttribute(k)===seal[i]&&seal[i].version===versions[i]&&seal[i].array===arrays[i])};
}
export interface SortedQ<M>{
 readonly handle:object;
 readonly geometry:BufferGeometry;
 readonly material:M;
 readonly sequence:number;
}
/** Pure disposable sorted-row arguments only, not a renderer hook. No public
 * authority can be delegated by this module. A foreign callback exception is
 * never swallowed, retried or converted into fallback. */
export function onceDetachedSorted<M,T>(original:SortedQ<M>,pack:EastDetachedGeometry,stockMaterial:M,artMaterial:M,
 actor:object,authorized:boolean,draw:(args:SortedQ<M>)=>T):T{
 if(!authorized||stockMaterial===artMaterial||original.handle!==actor||original.geometry!==pack.source||
    original.material!==stockMaterial||!pack.sourceOnlyLiveCheck()||!pack.candidateOnlyLiveCheck())return draw(original);
 const args={...original,geometry:pack.geometry,material:artMaterial};
 return draw(args);
}

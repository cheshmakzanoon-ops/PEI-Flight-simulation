import * as T from 'three';
import type {CrownLayer,Span,Pt,Root} from './crowns.ts';

export const EFI_CATALOGUE='54e8689b87a9dc0009ca79e92635460afb459813100d95f634af4be8cf86655a';
export const EFI_TILE='79efbae308ef7e00a0417ab530b7225942ce229cc563bfd5ec2604858592e126';
const MISSING=Object.freeze(['-4477:-1370','-4476:-1370']);
type Row={key:string;category:string;height:number;ratio:number|null;standBase:number|null};
type Report={sha:string;tile:string;samples:Row[]};
export function checkedRatios(root:readonly Root[],input:unknown){
 const q=input as Report|null,list=root.filter(r=>r.eligible);
 if(!q||q.sha!==EFI_CATALOGUE||q.tile!==EFI_TILE||!Array.isArray(q.samples)||q.samples.length!==191||list.length!==191)
  throw Error('Wrong exact West EFI crown pair');
 const out=new Map<string,number>();
 for(let i=0;i<list.length;i++){
  const r=list[i],t=q.samples[i];if(!t||r.key!==t.key||r.row[3]!==t.height||t.category!==(r.row[5]>=2?'conifer-like':'broadleaf-like'))
   throw Error('Foreign exact West retained root');
  if(MISSING.includes(r.key)){if(t.ratio!==null||t.standBase!==null)throw Error('No valid EFI at this root');continue;}
  if(typeof t.ratio!=='number'||!Number.isFinite(t.ratio)||!(t.ratio>=.124&&t.ratio<=.66)|| t.standBase!==t.height*t.ratio)
   throw Error('Missing or noncanonical observed stand ratio');
  out.set(r.key,t.ratio);
 }
 if(out.size!==189)throw Error('Incomplete exact West 189/191 source');
 return out as ReadonlyMap<string,number>;
}
export function affineLiveCrown(oldLow:number,newLow:number,top:number){
 if(![oldLow,newLow,top].every(Number.isFinite)||oldLow>=top||newLow>=top)throw Error('Invalid live-crown anchors');
 const slope=(top-newLow)/(top-oldLow);
 if(!(slope>0&&Number.isFinite(slope)))throw Error('Degenerate physical crown scaling');
 return {point:(y:number)=>y===top?y:newLow+(y-oldLow)*slope,slope};
}
export type Move={key:string;role:number;ratio:number;grade:number;root:number;oldLowest:number;target:number;realLowest:number;top:number;lowestOrdinal:number};
/** Fixed source order: first physical trunk tube (two on broadleaf-like
 * trees), then original branch/leaf parts. Discover shells by actual ordered E
 * rather than introduce geometry IDs or lay an overlay atop the old limb. */
function shellPartition(ix:ArrayLike<number>,span:Span){
 const par=new Int32Array(span.to-span.from).map((_,i)=>i);
 const find=(j:number):number=>par[j]===j?j:(par[j]=find(par[j]));
 for(let j=span.indexFrom;j<span.indexTo;j+=3){
  const a=ix[j]-span.from;par[find(ix[j+1]-span.from)]=find(a);par[find(ix[j+2]-span.from)]=find(a);
 }
 const groups=new Map<number,number[]>();
 for(let j=span.from;j<span.to;j++){
  const f=find(j-span.from),l=groups.get(f);if(l)l.push(j);else groups.set(f,[j]);
 }
 return Array.from(groups.values());
}
export function sameRootProjection(old:CrownLayer,roots:readonly Root[],origin:Pt,input:unknown){
 const ratios=checkedRatios(roots,input),geometry=old.geometry.clone(),p=geometry.getAttribute('position'),
       n=geometry.getAttribute('normal'),leaf=geometry.getAttribute('foliage');
 const index=geometry.index?.array;if(!index)throw Error('Existing ordered shell index missing');
 const V=(id:number,buf:T.BufferAttribute|T.InterleavedBufferAttribute=p)=>new T.Vector3(buf.getX(id),buf.getY(id),buf.getZ(id));
 const rgb=new T.Vector3();
 const moves:Move[]=[],spans:Span[]=[];
 for(const q of old.spans){
  const proportion=ratios.get(q.key);
  if(proportion===undefined){spans.push(q);continue}
  const floor=q.root.grade-origin[1],B=q.vertical[0],T0=q.vertical[1];
  let raw=Infinity,idx=-1;
  for(let j=q.from;j<q.to;j++)if(leaf.getX(j)>0&&p.getY(j)<raw){raw=p.getY(j);idx=j;}
  if(!(B<floor&&floor<raw&&raw<T0))throw Error('Infeasible first foliage above original facet: '+q.key);
  const first=floor+(T0-floor)*proportion,{point:trans,slope}=affineLiveCrown(raw,first,T0);
  const shell=shellPartition(index,q),nr=q.root.row[5]>=2?1:2;
  const tubes=shell.slice(0,nr).map(a=>{
   if(a.length!==12||a.some(k=>leaf.getX(k)!==0))throw Error('Lost original trunk shell');
   return [V(a.at(-2)!),V(a.at(-1)!)] as const;
  });
  const attach=(y:number)=>{
   let a=tubes[tubes.length-1];
   if(tubes.length===2&&y<a[0].y+.020)a=tubes[0];
   const f=Math.min(a[1].y-.013,Math.max(a[0].y+.013,floor+.035,y));
   if(!(f>a[0].y&&f<a[1].y))throw Error('No true attachment on original immersed stem');
   return a[0].clone().lerp(a[1],(f-a[0].y)/(a[1].y-a[0].y));
  };
  for(const a of shell.slice(nr)){
   if(a.every(i=>leaf.getX(i)>0)){
    for(const j of a){
     p.setY(j,trans(p.getY(j)));
     rgb.set(n.getX(j),n.getY(j)/slope,n.getZ(j)).normalize();n.setXYZ(j,...rgb.toArray());
    }
   }else{
    if(a.length!==10||a.some(i=>leaf.getX(i)!==0))throw Error('Unexpected old woody branch ABI');
    const base=a.at(-2)!,tip=a.at(-1)!,A=V(base),B0=V(tip),
      goal=V(tip).setY(trans(B0.y)),point=attach(trans(A.y)),
      oldAxis=B0.clone().sub(A).normalize(),newAxis=goal.clone().sub(point).normalize();
    if(!oldAxis.lengthSq()||!newAxis.lengthSq())throw Error('Degenerate tied twig');
    const rot=new T.Quaternion().setFromUnitVectors(oldAxis,newAxis);
    for(let i=0;i<a.length-2;i++){
     const j=a[i],from=i%2===0?A:B0,to=i%2===0?point:goal;
     p.setXYZ(j,...V(j).sub(from).applyQuaternion(rot).add(to).toArray());
     n.setXYZ(j,...V(j,n).applyQuaternion(rot).normalize().toArray());
    }
    p.setXYZ(base,...point.toArray());p.setXYZ(tip,...goal.toArray());
    n.setXYZ(base,...newAxis.clone().negate().toArray());n.setXYZ(tip,...newAxis.toArray());
   }
  }
  let lowest=Infinity,realTop=-Infinity,realRoot=Infinity;
  const [X,,,,W]=q.root.row,z=q.root.row[2];
  for(let j=q.from;j<q.to;j++){
   const y=p.getY(j);realTop=Math.max(realTop,y);realRoot=Math.min(realRoot,y);
   if(leaf.getX(j)>0)lowest=Math.min(lowest,y);
   if(y<B||y>T0||Math.hypot(p.getX(j)+origin[0]-X,p.getZ(j)+origin[2]-z)>W*.50001)throw Error('Original exact 6D root envelope lost: '+q.key);
  }
  if(realRoot!==B||realTop!==T0||Math.abs(lowest-first)>.000004)throw Error('Firm original root/apex or stand ratio mismatch');
  spans.push(q);moves.push({key:q.key,role:q.root.row[5],ratio:proportion,grade:floor,root:B,oldLowest:raw,target:first,realLowest:lowest,top:T0,lowestOrdinal:idx});
 }
 if(moves.length!==189)throw Error('Unexpected crown remap extent');
 geometry.computeBoundingSphere();
 return {layer:{geometry,spans} as CrownLayer,moves};
}

export function enableOriginalMissingIrradiance(newer:CrownLayer,old:CrownLayer,moves:readonly Move[]){
 const allowed=new Set(moves.map(v=>v.key)),p=newer.geometry.getAttribute('lightOcclusion'),q=old.geometry.getAttribute('lightOcclusion');
 // Only these exact changed roots may pick up lighting from the studio variant.
 // Even the shadow-related vertex attribute of both missing ratios is V2 exact.
 for(const k of old.spans)if(!allowed.has(k.key))for(let i=k.from;i<k.to;i++)p.setX(i,q.getX(i));
}

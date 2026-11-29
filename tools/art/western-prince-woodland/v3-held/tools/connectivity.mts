import A from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {makeCrowns} from '../src/crowns.ts';
import type {StudySource} from '../src/model.ts';
import {sameRootProjection} from '../src/live-crown.ts';

const s=JSON.parse(fs.readFileSync('source.json','utf8')) as StudySource,c=sameRootProjection(makeCrowns(s.roots,s.origin,true),s.roots,s.origin,JSON.parse(fs.readFileSync('stand-crown.json','utf8'))).layer,P=c.geometry.getAttribute('position'),I=c.geometry.index!.array;
const V=(i:number)=>new T.Vector3(P.getX(i),P.getY(i),P.getZ(i));
const D=new T.Vector3(.7138872958,.3810214743,.5870192073).normalize(),tmp=new T.Vector3(),closest=new T.Vector3();
const H=(a:ArrayBufferView)=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
type Shell={indices:number[];tri:T.Triangle[];box:T.Box3;points:T.Vector3[];center:T.Vector3};
function dist(s:Shell,x:T.Vector3){let a=Infinity;for(const t of s.tri)a=Math.min(a,t.closestPointToPoint(x,closest).distanceToSquared(x));return Math.sqrt(a)}
function inner(s:Shell,q:T.Vector3){
 if(!s.box.containsPoint(q))return false;
 const ray=new T.Ray(q,D),n=[];
 for(const t of s.tri)if(ray.intersectTriangle(t.a,t.b,t.c,false,tmp))n.push(tmp.distanceTo(q));
 n.sort((a,b)=>a-b);let k=0,last=-1;
 for(const x of n)if(x>1e-7&&x-last>1e-7){k++;last=x}
 return k%2===1;
}
function inspect(a:Shell,b:Shell){
 const box=a.box.clone().intersect(b.box);if(box.isEmpty())return 0;
 const q=box.getCenter(new T.Vector3()),dx=box.getSize(new T.Vector3());
 if(Math.min(dx.x,dx.y,dx.z)<2e-6)return 0;
 const candidates=[q,...a.points,...b.points];
 for(const p of [.15,.35,.5,.67,.85]){
  const x=a.center.clone().lerp(b.center,p);candidates.push(x);
 }
 for(const k of [-.31,0,.31])for(const j of [-.31,0,.31])for(const i of [-.31,0,.31])
  candidates.push(q.clone().add(new T.Vector3(i*dx.x,j*dx.y,k*dx.z)));
 let best=0;
 for(const p of candidates){
  if(p===q||box.containsPoint(p)){
   if(inner(a,p)&&inner(b,p))best=Math.max(best,Math.min(dist(a,p),dist(b,p)));
   if(best>.004)return best;
  }
 }
 return best;
}
const rows=[];let global=Infinity,manifold=0,vertices=0,triangles=0;
for(const r of c.spans){
 if(!r.root.eligible)continue;
 const par=new Int32Array(r.to-r.from).map((_,i)=>i),find=(i:number):number=>par[i]===i?i:(par[i]=find(par[i]));
 const join=(a:number,b:number)=>{par[find(a)]=find(b)};
 for(let k=r.indexFrom;k<r.indexTo;k+=3){join(I[k]-r.from,I[k+1]-r.from);join(I[k]-r.from,I[k+2]-r.from)}
 const groups=new Map<number,number[]>();
 for(let k=r.indexFrom;k<r.indexTo;k+=3){const id=find(I[k]-r.from),a=groups.get(id);if(a)a.push(I[k],I[k+1],I[k+2]);else groups.set(id,[I[k],I[k+1],I[k+2]])}
 const shells:Shell[]=[];
 for(const e of groups.values()){
  const tris:T.Triangle[]=[],dir=new Map<string,number>(),ids=Array.from(new Set(e)).sort((a,b)=>a-b);
  const x=new T.Box3().setFromPoints(ids.map(V)),center=x.getCenter(new T.Vector3());
  for(let i=0;i<e.length;i+=3){
   const a=[e[i],e[i+1],e[i+2]],q=new T.Triangle(V(a[0]),V(a[1]),V(a[2]));A.ok(q.getArea()>1e-7);tris.push(q);
   for(let f=0;f<3;f++){const k=a[f]+':'+a[(f+1)%3];dir.set(k,(dir.get(k)??0)+1)}
  }
  for(const [k,n]of dir){const [a,b]=k.split(':');A.equal(n,1);A.equal(dir.get(b+':'+a),1);}
  const points=[center];
  if(ids.length===10||ids.length===12){
   const a=V(ids.at(-2)!),b=V(ids.at(-1)!);
   for(const pct of [.001,.006,.015,.045,.11,.22,.45,.72,.9,.96,.985,.996,.999])points.push(a.clone().lerp(b,pct));
  }
  shells.push({indices:ids,tri:tris,box:x,points,center});
 }
 shells.sort((a,b)=>a.indices[0]-b.indices[0]);
 const pending=new Set(shells.map((_,i)=>i).slice(1)),reached=[0];let min=Infinity;
 for(let n=0;n<reached.length;n++){
  for(const k of pending){const w=inspect(shells[reached[n]],shells[k]);if(w>1e-5){min=Math.min(min,w);reached.push(k);pending.delete(k)}}
 }
 A.equal(pending.size,0,r.key+' disconnected shells '+Array.from(pending));
 global=Math.min(global,min);manifold+=shells.length;vertices+=r.to-r.from;triangles+=r.triangles;rows.push({id:r.key,k:r.root.row[5],parts:shells.length,positivePathRadiusM:min});
}
const out={scope:'CPU exact typed authored V3 art mesh per-lobe/tube shells, paired oriented edges + strict positive ball overlap graph and actual planted root. No renderer or authoring data changes.',
 P:H(P.array),index:H(I),roots:rows.length,closedIndependentShells:manifold,vertices,triangles,minimumProvenContactBallRadiusM:global,details:rows};
fs.writeFileSync('CONTACTS.json',JSON.stringify(out,null,2)+'\n');
console.log({...out,details:undefined});

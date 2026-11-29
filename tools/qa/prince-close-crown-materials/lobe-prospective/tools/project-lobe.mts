import fs from 'node:fs';
import {createHash}from 'node:crypto';
import T0 from 'node:assert/strict';
import * as T from 'three';
import { oldCard, type Row,type V } from '../src/physics.ts';
import {invACES,outACES}from '../src/albedo.ts';
import {medium,recessStrength,originalAmbientAt} from '../src/lobe-medium.ts';
const base=JSON.parse(fs.readFileSync('EXACT-BASELINE.json','utf8'));
function H(b:Buffer){return createHash('sha256').update(b).digest('hex')}
function largest(S:Set<number>){
 const q=new Set(S);let best={count:0,w:0,h:0};
 for(const seed of S){
  if(!q.delete(seed))continue;
  const stack=[seed];let a=1200,b=760,c=0,d=0;
  for(let u=0;u<stack.length;u++){
   const p=stack[u],x=p%1200,y=Math.floor(p/1200);a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const nx=x+i,ny=y+j;if(nx<0||nx>=1200||ny<0||ny>=760)continue;
    const k=nx+1200*ny;if(q.delete(k))stack.push(k);
   }
  }
  if(stack.length>best.count)best={count:stack.length,w:c-a+1,h:d-b+1};
 }
 return best;
}
const modes=[];
for(const [i,f] of base.views.entries()){
 const vp=new T.Matrix4().fromArray(f.P).multiply(new T.Matrix4().fromArray(f.V)).invert(),
  eye=new T.Vector3(...f.eye),sun=new T.Vector3(...f.sun);
 const old=fs.readFileSync('samples-'+i+'.bin');T0.equal(H(old),f.pointsSHA256);T0.equal(old.length,f.rows*8);
 const roles=new Map<number,ReturnType<typeof oldCard>&{M:ReturnType<typeof medium>;rootEye:V;set:Set<number>;support:number;any:number;centerStrong:number;max:number;deltas:number[]}>();
 for(const v of f.admitted){
  T0.notEqual(v.id,11);
  const row=v.tuple as Row,c=oldCard(row,eye,sun);
  roles.set(v.id,{...c,M:medium(row),rootEye:eye.clone().sub(c.stem).toArray(),set:new Set(),support:0,any:0,centerStrong:0,max:0,deltas:[]});
 }
 const offsets=[[.5,.5],[0,0],[1,0],[0,1],[1,1]];
 for(let j=0;j<old.length;j+=8){
  const x=old.readUInt16LE(j),y=old.readUInt16LE(j+2),id=old[j+4],s=roles.get(id)!;
  const color=[old[j+5],old[j+6],old[j+7]],L=invACES(color),plane=s.center.clone().sub(eye).dot(s.depth),weights=[];
  for(const [dx,dy]of offsets){
   const d=new T.Vector3((x+dx)/600-1,1-(y+dy)/380,.6).applyMatrix4(vp).sub(eye).normalize(),t=plane/d.dot(s.depth);
   if(!(t>0&&t<125))break;
   const hit=eye.clone().addScaledVector(d,t).sub(s.center),u=hit.dot(s.right)/s.w+.5,v=hit.dot(s.up)/s.portrait+.5;
   if(u<0||u>1||v<0||v>1)break;
   const w=recessStrength(s.M,s.rootEye,d.toArray(),t);
   if(w<=0)break;
   weights.push(w);
  }
  if(weights.length===0)continue;
  s.any++;
  const rule=(w:number)=>{
   if(!L)return 0;
   const rgb=outACES(L.clone().multiplyScalar(originalAmbientAt(1,w)));
   return Math.max(...color.map((r,i)=>r-rgb[i]));
  };
  if(rule(weights[0])>=3)s.centerStrong++;
  if(weights.length!==5||Math.max(...weights)-Math.min(...weights)>.10)continue;
  s.support++;
  const d=rule(Math.min(...weights)),hi=rule(Math.max(...weights));
  s.max=Math.max(s.max,hi);s.deltas.push(hi);
  if(d>=3)s.set.add(y*1200+x);
 }
 const rolesResult=[...roles.entries()].map(([id,s])=>({id,sourceProceduralLeafAreaM2:s.M.area,any:s.any,coherent:s.support,centerStrong:s.centerStrong,strong:s.set.size,max:s.max,largest:largest(s.set),
  d:s.deltas}));
 const list=rolesResult.flatMap(s=>s.d).sort((a,b)=>a-b);const p99=list[Math.max(0,Math.floor(.99*(list.length-1)))]??0,peak=list.at(-1)??0;
 const q={distance:f.distance,oldSigned:f.rows,centerPositive:rolesResult.reduce((a,b)=>a+b.any,0),centerStrong:rolesResult.reduce((a,b)=>a+b.centerStrong,0),
  robustStrong:rolesResult.reduce((a,b)=>a+b.strong,0),fullQualifiedRoots:rolesResult.filter(s=>s.largest.count>=96&&s.largest.w>=12&&s.largest.h>=10).length,p99,peak,
  roles:rolesResult.map(({d,...s})=>s)};
 console.log(q);modes.push(q);
}
fs.writeFileSync('LOBE-CPU.json',JSON.stringify({scope:'Old ordinary signed foliage-role pixel support and hypothetical coherent whole-crown broad AO. No created images, live material, botany, depth or aircraft change. F64 sampled screen is an optimistic old-tonal shade sensitivity, not new optical result.',
 modes,passesScreen:modes.every(m=>m.robustStrong>=2000&&m.fullQualifiedRoots>=4&&m.p99<=12&&m.peak<=16)},null,2)+'\n');

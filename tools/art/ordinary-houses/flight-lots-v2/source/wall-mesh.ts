import {ShapeUtils,Vector2} from 'three';
import type {Opening} from './facade-plan.ts';
type V3=readonly [number,number,number];
type Role='skin'|'left-reveal'|'right-reveal'|'head-and-sill'|'sash'|'door';
type RealWall=Readonly<{leftXZ:readonly [number,number];rightXZ:readonly [number,number];
 toeL:number;toeR:number;eaveL:number;eaveR:number;outward:1|-1}>;
type Input=Readonly<{wall:RealWall;openings:readonly Opening[]}>;
const xyz=(p:V3)=>p.every(Number.isFinite);
/** Exact existing plane replacement candidate for an ordinary walls-only
 * lane. Assumes a single planar old quadrangle, not an arbitrary real
 * property or an arbitrary atlas roof/corner. Metres, not texture pixels. */
export function ordinaryWallMesh(i:Input){
 const w=i.wall;
 const [l,r]=[w.leftXZ,w.rightXZ],ax=r[0]-l[0],az=r[1]-l[1],dx=Math.hypot(ax,az);
 if(![...l,...r,w.toeL,w.toeR,w.eaveL,w.eaveR].every(Number.isFinite)||dx<2.2||dx>27||
   ![1,-1].includes(w.outward)||w.eaveL-w.toeL<2.6||w.eaveR-w.toeR<2.6)return;
 const nx=w.outward*az/dx,nz=-w.outward*ax/dx;
 const base=Math.max(w.toeL,w.toeR),bottom=(u:number)=>w.toeL+(w.toeR-w.toeL)*(u/dx),
  top=(u:number)=>w.eaveL+(w.eaveR-w.eaveL)*(u/dx);
 const plan=i.openings.map(o=>({o,left:o.left,right:o.right,b:o.bottom+base,t:o.top+base}));
 if(plan.some(({o,left,right,b,t})=>![left,right,b,t,o.recessM].every(Number.isFinite)||left<.46||
   right>dx-.46||right-left<.44||t-b<.42||o.recessM<.06||o.recessM>.14||
   b<Math.max(bottom(left),bottom(right))+.28||t>Math.min(top(left),top(right))-.30))return;
 if(plan.some((p,i)=>plan.slice(i+1).some(q=>p.right+.18>q.left&&q.right+.18>p.left&&p.t+.16>q.b&&q.t+.16>p.b)))return;
 const makeRoles=():Record<Role,number[]>=>({skin:[],'left-reveal':[],'right-reveal':[],'head-and-sill':[],sash:[],door:[]});
 const data=makeRoles(),normals=makeRoles();
 const normal:V3=[nx,0,nz],right:V3=[ax/dx,0,az/dx],left:V3=[-ax/dx,0,-az/dx];
 const P=(u:number,y:number,d=0):V3=>d===0&&u===0?[l[0],y,l[1]]:d===0&&u===dx?[r[0],y,r[1]]:
  [l[0]+ax*u/dx-nx*d,y,l[1]+az*u/dx-nz*d];
 let outer=0,back=0;
 function put(q:Role,a:V3,b:V3,c:V3,d:V3,unit:V3){
  if(![a,b,c,d].every(xyz))throw Error('unexpected nonfinite old receiver');
  // With u to the right and +Y toward the eave, this order makes the
  // old (+dz,-dx) outward face. Every role follows the same handedness.
  if(w.outward===1)data[q].push(...a,...d,...c,...a,...c,...b);
  else data[q].push(...a,...b,...c,...a,...c,...d);
  for(let i=0;i<6;i++)normals[q].push(...unit);
 }
 // The four original outer rails are legal constrained polygon edges.
 // Vertices only on the original rails or on the closed aperture loops.
 // This avoids T-junctions between window strips and the original roof.
 const outline=[new Vector2(0,w.toeL),new Vector2(dx,w.toeR),new Vector2(dx,w.eaveR),new Vector2(0,w.eaveL)];
 const holes=plan.map(q=>[new Vector2(q.left,q.b),new Vector2(q.left,q.t),new Vector2(q.right,q.t),new Vector2(q.right,q.b)]);
 const all=[...outline,...holes.flat()],rough=ShapeUtils.triangulateShape(outline,holes);
 // Earcut can elide the exact collinear vertices of same-datum adjacent
 // aperture rails. Restore those original vertices in its horizontal edge
 // before welding the physical reveals. No vertex positions or holes move.
 const triangles:number[][]=[];
 for(const tri of rough){
  let split=false;
  for(let side=0;side<3;side++){
   const a=tri[side],b=tri[(side+1)%3],tip=tri[(side+2)%3],p=all[a],q=all[b];
   if(p.y!==q.y||p.x===q.x)continue;
   const mids=all.flatMap((t,i)=>t.y===p.y&&t.x>Math.min(p.x,q.x)&&t.x<Math.max(p.x,q.x)?[i]:[])
    .sort((a,b)=>Math.sign(q.x-p.x)*(all[a].x-all[b].x));
   if(!mids.length)continue;
   if(split)return;split=true;
   const line=[a,...mids,b];for(let i=1;i<line.length;i++)triangles.push([line[i-1],line[i],tip]);
  }
  if(!split)triangles.push(tri);
 }
 if(triangles.length!==2+6*plan.length)return;
 for(const tri of triangles){
  const [a,b,c]=tri.map(j=>all[j]),v=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  if(Math.abs(v)<1e-12)return;
  const t0=P(a.x,a.y),t1=P(b.x,b.y),t2=P(c.x,c.y);
  if(v*w.outward<0)data.skin.push(...t0,...t1,...t2);
  else data.skin.push(...t0,...t2,...t1);
  normals.skin.push(...normal,...normal,...normal);
  outer+=Math.abs(v)*.5;
 }
 for(const {o,left:l,right:r,b,t}of plan){
  const a=P(l,b),bb=P(r,b),c=P(r,t),d=P(l,t),rev=o.recessM,
   e=P(l,b,rev),f=P(r,b,rev),g=P(r,t,rev),h=P(l,t,rev);
  put('left-reveal',a,e,h,d,right);
  put('right-reveal',f,bb,c,g,left);
  put('head-and-sill',a,bb,f,e,[0,1,0]);
  put('head-and-sill',h,g,c,d,[0,-1,0]);
  put(o.role==='panel-door'?'door':'sash',e,f,g,h,normal);
  back+=(r-l)*(t-b);
 }
 const original=dx*(w.eaveL+w.eaveR-w.toeL-w.toeR)/2;
 if(Math.abs(outer+back-original)>2e-10)return;
 const roles=Object.entries(data).map(([name,source])=>({role:name as Role,position:Float32Array.from(source),normal:Float32Array.from(normals[name as Role])}));
 const key=(p:readonly number[])=>new Uint32Array(Float32Array.from(p).buffer).join(':');
 const rim=outline.map(q=>key(P(q.x,q.y)));
 const edge=(a:string,b:string)=>a<b?[a+'|'+b,1] as const:[b+'|'+a,-1] as const;
 const expected=new Set(rim.map((v,j)=>edge(v,rim[(j+1)%4])[0]));
 const count=new Map<string,{sum:number,n:number}>();
 for(const {position:s,normal:face}of roles)for(let j=0;j<s.length;j+=9){
  const ax=s[j+3]-s[j],ay=s[j+4]-s[j+1],az=s[j+5]-s[j+2],bx=s[j+6]-s[j],by=s[j+7]-s[j+1],bz=s[j+8]-s[j+2];
  // The emitted F32 triangle cannot face away from its analytic structural
  // normal. Lighting uses that analytic normal, not skinny triangle edges.
  if((ay*bz-az*by)*face[j]+(az*bx-ax*bz)*face[j+1]+(ax*by-ay*bx)*face[j+2]<=0)return;
  const t=[j,j+3,j+6].map(k=>key([...s.subarray(k,k+3)]));
  if(new Set(t).size!==3)return;
  for(let i=0;i<3;i++){
   const [k,dir]=edge(t[i],t[(i+1)%3]),v=count.get(k)??{sum:0,n:0};v.sum+=dir;v.n++;count.set(k,v);
  }
 }
 if([...count].some(([k,v])=>expected.has(k)?v.n!==1:v.n!==2||v.sum!==0)||[...expected].some(k=>!count.has(k)))return;
 return Object.freeze({outerAreaM2:outer,apertureAreaM2:back,originalAreaM2:original,
  triangles:roles.reduce((n,x)=>n+x.position.length/9,0),roles,unitOutward:Object.freeze([nx,0,nz] as const)});
}

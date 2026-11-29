import * as T from 'three';
import {oldCard,type Row,type V} from './prince-lobe-recipe/src/physics.ts';
import {medium,recessStrength,dormantAmbientStatement} from './prince-lobe-recipe/src/lobe-medium.ts';
import {leafVertex,leafFragment} from './stock-crown-program.ts';
const W=1200,H=760,N=W*H,EYES=[[.5,.5],[0,0],[1,0],[0,1],[1,1]];
export const EXACT_ROLES=[[2,3,5,6,8,10],[1,4,7,9,12,13]] as const;
export function insist(x:unknown,m:string):asserts x{if(!x)throw Error(m);}
export function sameRGBA(a:Uint8Array,b:Uint8Array){return a.length===b.length&&a.every((x,i)=>x===b[i]);}
type Shots=Record<string,Uint8Array>;
type Role={id:number;tuple:readonly number[];admitted:boolean;slot:number};
export function biggest(S:Set<number>){
 const rest=new Set(S);let largest=0,w=0,h=0;
 for(const k of S){
  if(!rest.delete(k))continue;
  const visit=[k];let u=W,v=H,p=0,q=0;
  for(let i=0;i<visit.length;i++){
   const t=visit[i],x=t%W,y=Math.floor(t/W);u=Math.min(u,x);v=Math.min(v,y);p=Math.max(p,x);q=Math.max(q,y);
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
    const xx=x+k,yy=y+j;const a=xx+yy*W;if(xx>=0&&xx<W&&yy>=0&&yy<H&&rest.delete(a))visit.push(a);
   }
  }
  if(visit.length>largest){largest=visit.length;w=p-u+1;h=q-v+1;}
 }
 return {largest,w,h};
}
type Plane={p:T.Vector4[];xy:number[][]};
function currentProjection(r:Role,eye:T.Vector3,sun:T.Vector3,M:T.Matrix4):Plane{
 const s=oldCard(r.tuple as Row,eye,sun);
 let p:T.Vector4[]=[];
 for(const [a,b]of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
  const q=s.center.clone().addScaledVector(s.right,a*s.w).addScaledVector(s.up,b*s.portrait);
  p.push(new T.Vector4(...q.toArray(),1).applyMatrix4(M));
 }
 for(const k of ['x','y','z'] as const)for(const sign of [-1,1]){
  const a:T.Vector4[]=[];
  for(let j=0;j<p.length;j++){
   const x=p[j],y=p[(j+1)%p.length],d=x.w+x[k]*sign,e=y.w+y[k]*sign;
   if(d>=0)a.push(x);
   if((d>=0)!==(e>=0))a.push(x.clone().lerp(y,d/(d-e)));
  }
  p=a;
 }
 const xy=p.map(q=>[(q.x/q.w+1)*W/2,(q.y/q.w+1)*H/2]);
 if(xy.reduce((a,b,i)=>a+b[0]*xy[(i+1)%xy.length][1]-b[1]*xy[(i+1)%xy.length][0],0)<0)xy.reverse();
 return {p,xy};
}
function closed(poly:number[][],x:number,y:number){
 if(poly.length<3)return false;
 if(poly.every(p=>p[0]>x+1)||poly.every(p=>p[0]<x)||poly.every(p=>p[1]>y+1)||poly.every(p=>p[1]<y))return false;
 return poly.every((a,i)=>{
  const b=poly[(i+1)%poly.length],u=a[1]-b[1],v=b[0]-a[0];
  return (x-a[0])*u+(y-a[1])*v+Math.max(0,u)+Math.max(0,v)>=-1e-9;
 });
}
const positive=(a:Uint8Array,b:Uint8Array,i:number)=>a[i]-b[i]===255&&a[i+1]-b[i+1]===-255&&a[i+2]-b[i+2]===255;
function bits(a:Uint8Array,b:Uint8Array,i:number,reserved:boolean){
 const x=a[i]-b[i],y=a[i+1]-b[i+1],z=a[i+2]-b[i+2];
 if(Math.abs(x)!==255||Math.abs(y)!==255||Math.abs(z)!==255||reserved&&(y!==-255||z!==-255))return -1;
 return (x>0?1:0)+(y>0?2:0)+(z>0?4:0);
}
export function certifyOld(a:Shots,reg:Role[],frame:number,P:readonly number[],V0:readonly number[],pose:readonly number[],sun0:readonly number[]){
 const names=['old','off','unionA','unionB','id0A','id0B','id1A','id1B','nearA','nearB','farA','farB','aircraftA','aircraftB','restored'];
 insist(names.every(n=>a[n]?.length===N*4),'incomplete current native old controls');
 insist(sameRGBA(a.old,a.off)&&sameRGBA(a.old,a.restored),'native old neutral or restoration differs');
 const wanted=EXACT_ROLES[frame].join(),rows=reg.filter(p=>p.admitted);insist(rows.map(p=>p.id).join()===wanted&&!rows.some(r=>r.id===11),'new rank, root11 or missing literal old roster');
 const eye=new T.Vector3(...pose),sun=new T.Vector3(...sun0),M=new T.Matrix4().fromArray(P).multiply(new T.Matrix4().fromArray(V0));
 const plan=new Map(rows.map(r=>[r.id,currentProjection(r,eye,sun,M).xy]));
 const own=new Uint8Array(N),seen=new Map(rows.map(r=>[r.id,new Set<number>()])),neg=new Uint8Array(N);
 const controls={near:0,far:0,aircraft:0};const any=new Uint8Array(N);let changed=0;
 for(let b=0;b<N;b++){
  const i=b*4,x=b%W,y=Math.floor(b/W);
  insist(names.every(n=>a[n][i+3]===a.old[i+3])&&a.old[i+3]===255,'original alpha not exact opaque across actual old passes');
  const has=(k:string)=>a[k][i]!==a.old[i]||a[k][i+1]!==a.old[i+1]||a[k][i+2]!==a.old[i+2];
  const inUnion=a.unionA[i]!==a.unionB[i]||a.unionA[i+1]!==a.unionB[i+1]||a.unionA[i+2]!==a.unionB[i+2];
  if(inUnion)insist(a.unionA[i]>=a.unionB[i]&&a.unionA[i+1]<=a.unionB[i+1]&&a.unionA[i+2]>=a.unionB[i+2],'invalid old opposed union direction');
  if(inUnion||['unionA','unionB','id0A','id0B','id1A','id1B'].some(has)){
   insist([...plan.values()].some(p=>closed(p,x,y)),'original native marker exterior to exact old cards');changed++;
   any[b]=1;
  }
  for(const k of ['near','far','aircraft'] as const){
   if(!positive(a[k+'A'],a[k+'B'],i))continue;
   insist(!inUnion,'old fully protected peer intersects selected role');neg[b]=1;controls[k]++;
  }
  if(!positive(a.unionA,a.unionB,i))continue;
  const v=bits(a.id0A,a.id0B,i,false),w=bits(a.id1A,a.id1B,i,true);
  if(v<0||w<0)continue;
  const id=v+8*w,q=plan.get(id);insist(q&&closed(q,x,y)&&!neg[b]&&id!==11,'old signed ID has no literal Source card');
  own[b]=id;seen.get(id)!.add(b);
 }
 const facts=Object.fromEntries([...seen].map(([id,a])=>[id,{size:a.size,...biggest(a)}]));
 insist(Object.values(controls).every(n=>n>0)&&Object.values(facts).filter(v=>v.size>=64&&v.largest>=24&&v.w>=9&&v.h>=9).length>=4,'old genuine signed optical source not qualified');
 return {own,neg,controls,facts,changed,M,eye,sun,rows};
}
/** Only the newly accepted graphics device face IDs, never stock RGB content
 * feeds the shade field. All dimensions literal physical screen. */
export function mintLobeChart(b:ReturnType<typeof certifyOld>){
 const image=new Uint8Array(N*2),VP=b.M.clone().invert();
 const bank=new Map(b.rows.map(q=>{
  const r=oldCard(q.tuple as Row,b.eye,b.sun);return [q.id,{r,M:medium(q.tuple as Row),e:b.eye.clone().sub(r.stem).toArray() as V,plane:r.center.clone().sub(b.eye).dot(r.depth)}];
 }));
 let authorized=0;const largest=new Set<number>();
 for(let k=0;k<N;k++){
  const id=b.own[k];if(!id)continue;
  const data=bank.get(id);insist(data&&!b.neg[k]&&id!==11,'foreign chart owner');
  const {r,M,e,plane}=data,x=k%W,y=Math.floor(k/W);
  let lo=Infinity,hi=0;let count=0;
  for(const [u,v]of EYES){
   const d=new T.Vector3((x+u)/600-1,(y+v)/380-1,.6).applyMatrix4(VP).sub(b.eye).normalize();
   const t=plane/d.dot(r.depth);if(!(t>0&&t<125))break;
   const hit=b.eye.clone().addScaledVector(d,t).sub(r.center),a=hit.dot(r.right)/r.w+.5,q=hit.dot(r.up)/r.portrait+.5;
   if(a<0||a>1||q<0||q>1)break;
   const s=recessStrength(M,e,d.toArray(),t);if(s<=0)break;
   lo=Math.min(lo,s);hi=Math.max(hi,s);count++;
  }
  if(count!==5||hi-lo>.10)continue;
  const q=Math.floor(lo*255);if(q<=0)continue;
  image[k*2]=id;image[k*2+1]=q;authorized++;largest.add(id);
 }
 insist(authorized>=2000&&largest.size>=4,'insufficient fresh coherent source capacity');
 return {image,authorized,contributors:[...largest].sort((a,b)=>a-b)};
}
export function scoreLobe(old:Uint8Array,newer:Uint8Array,chart:Uint8Array,neg:Uint8Array){
 insist(old.length===N*4&&old.length===newer.length&&chart.length===N*2,'wrong same-frame active dimensions');
 const groups=new Map<number,Set<number>>();let strong=0,changes=0,spill=0,alpha=0,bright=0,max=0;const ds:number[]=[];
 for(let i=0;i<N;i++){
  const k=i*4;const R=newer[k]-old[k],G=newer[k+1]-old[k+1],B=newer[k+2]-old[k+2],d=Math.max(Math.abs(R),Math.abs(G),Math.abs(B));
  if(newer[k+3]!==old[k+3])alpha++;
  if(!d)continue;
  const id=chart[2*i];if(!id||id===11||!chart[2*i+1]||neg[i])spill++;
  if(Math.max(R,G,B)>1)bright++;
  ds.push(d);changes++;max=Math.max(max,d);
  if(d>=3){strong++;let hit=groups.get(id);if(!hit)groups.set(id,hit=new Set());hit.add(i);}
 }
 const group=Object.fromEntries(Array.from(groups,([id,q])=>[id,{count:q.size,...biggest(q)}]));
 const qualified=Object.values(group).filter(q=>q.largest>=96&&q.w>=12&&q.h>=10).length;
 ds.sort((a,b)=>a-b);const p99=ds[Math.max(0,Math.floor(.99*(ds.length-1)))]??0;
 return {strong,changes,spill,alpha,bright,max,p99,group,qualified,
    pass:strong>=2000&&qualified>=4&&p99<=12&&max<=16&&!spill&&!alpha&&!bright};
}
const anchor='gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);';
const note='float ambient=1.-.090*(1.-smoothstep(.05,.74,uv.y))*(1.-param.y);';
export function forkLobe(m:T.ShaderMaterial,slots:Int32Array,texture:T.DataTexture){
 insist(m.vertexShader===leafVertex&&m.fragmentShader===leafFragment&&slots.length===13&&slots[10]===-1&&leafVertex.split(anchor).length===2&&leafFragment.split(note).length===2,'wrong dormant stock shader');
 const clone=new T.ShaderMaterial().copy(Object.create(m,{uniforms:{value:{}}}) as T.ShaderMaterial);
 clone.uniforms={...m.uniforms,peiLobeSlots:{value:slots},peiLobeChart:{value:texture},peiLobeOn:{value:0}};
 clone.vertexShader='uniform int peiLobeSlots[13];flat varying int peiLobeId;\n'+leafVertex.replace(anchor,`peiLobeId=0;for(int j=0;j<13;j++)if(gl_InstanceID==peiLobeSlots[j])peiLobeId=j+1; ${anchor}`);
 const scalar=dormantAmbientStatement('peiLobeSupport');
 // Source contains two extra plain outputs only: the role-gated input,
 // and the sealed exact ambient arithmetic. No modifications after it.
 clone.fragmentShader='uniform highp sampler2D peiLobeChart;uniform int peiLobeOn;flat varying int peiLobeId;\n'+scalar.replace(note,`
  float peiLobeSupport=0.;
  if(peiLobeId>0&&peiLobeId!=11&&peiLobeOn==1){
    vec2 f=texelFetch(peiLobeChart,ivec2(gl_FragCoord.xy),0).rg;
    if(int(f.x*255.+.5)==peiLobeId)peiLobeSupport=f.y;
  }
  ${note}`);
 return clone;
}

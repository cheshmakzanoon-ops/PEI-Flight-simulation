import {BufferAttribute,Float32BufferAttribute,type BufferGeometry,type Matrix4} from 'three';
import closed from './COHORT.json' with {type:'json'};

const PIN='fb13a96448babd6aaa77225cd91c0e9b27d855ca681f0abe60c95cb2370ede43';
const fields=['position','normal','uv','color','topFlag','facadeStyle'] as const;
const raw=(t:ArrayBufferView)=>new Uint8Array(t.buffer,t.byteOffset,t.byteLength);
const dig=async(t:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(t))),x=>x.toString(16).padStart(2,'0')).join('');
const eq=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const tol=.00060;
export const chartName='peiMidWallChart';
export type MidWord=Readonly<{tiers:1|2;family:0|1|2;flip:0|1;bays:1|2|3|4;pair:0|1;salt:number}>;
export function packMid(a:MidWord){
 if(!Number.isInteger(a.salt)||a.salt<0||a.salt>63||![1,2].includes(a.tiers)||![0,1,2].includes(a.family)||
   ![0,1].includes(a.flip)||![1,2,3,4].includes(a.bays)||![0,1].includes(a.pair))throw Error('invalid middle wall chart');
 return 1+(a.tiers-1)+2*a.family+8*a.flip+16*(a.bays-1)+64*a.pair+128*a.salt;
}
export function unpackMid(a:number):MidWord|undefined{
 if(!Number.isInteger(a)||a<1||a>8192)return;
 const d=a-1, family=(d>>1)&3;
 if(family===3)return;
 return {tiers:((d&1)+1) as 1|2,family:family as 0|1|2,flip:((d>>3)&1) as 0|1,
  bays:(((d>>4)&3)+1) as 1|2|3|4,pair:((d>>6)&1) as 0|1,salt:d>>7};
}
function mix32(x:number){
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
 return (x^(x>>>16))>>>0;
}
const finite=(x:number)=>Number.isFinite(x);
const expectedShape=(a:BufferGeometry)=>!a.index&&!a.indirect&&a.groups.length===0&&!Object.keys(a.morphAttributes).length&&
 a.drawRange.start===0&&a.drawRange.count===Infinity&&Object.keys(a.attributes).length===fields.length;
const V=(a:BufferAttribute,i:number)=>[a.getX(i),a.getY(i),a.getZ(i)] as const;

/** Exact scoped sample. Narrow owner enrollment, never add the chart to the
 * original geometry here. A later reviewer would need the live typed/source
 * receipt; archived digests are not draw authority. */
export async function prepareKensingtonMidChart(g:BufferGeometry,M:Matrix4,
  manifest=closed){
 if(!globalThis.crypto?.subtle||!expectedShape(g)||!eq(M.elements,closed.matrix)||
    await dig(new TextEncoder().encode(JSON.stringify(manifest)))!==PIN)return;
 const items=fields.map(k=>{
  const q=g.getAttribute(k),a=closed.lanes[k];
  if(!(q instanceof BufferAttribute)||q.itemSize!==a.width||q.count!==closed.count||q.normalized||
     q.array.constructor.name!==a.type)return;
  return {k,q,version:q.version,src:q.array,copy:raw(q.array).slice(),sha:a.sha};
 });
 if(items.some(q=>!q))return;
 const checks=items as NonNullable<typeof items[number]>[];
 const stable=()=>expectedShape(g)&&eq(M.elements,closed.matrix)&&checks.every(x=>
  g.getAttribute(x.k)===x.q&&x.q.version===x.version&&x.q.array===x.src&&!x.q.normalized);
 const hashes=await Promise.all(checks.map(x=>dig(x.copy)));
 if(!stable()||!hashes.every((h,i)=>h===checks[i].sha&&raw(checks[i].src).every((q,j)=>q===checks[i].copy[j])))return;
 const p=checks[0].q,n=checks[1].q,u=checks[2].q,cap=checks[4].q,style=checks[5].q;
 const data=new Float32Array(closed.count*4),summary=[];
 for(const r of closed.sample){
  if(closed.reserved.includes(r.id)||r.key!==1&&r.key!==2||r.s%3||r.e%3||
     r.s+r.vertices*6>=r.e||r.s<0||r.e>closed.count)return;
  for(let i=r.s;i<r.e;i++)if(style.getX(i)!==0||cap.getX(i)!==Number(i>=r.s+r.vertices*6)||
    !V(p,i).every(finite))return;
  const fixed=mix32((r.id+2993)^Math.imul(Math.round(r.X*128),0x45d9f3b)^Math.round(r.Z*128));
  const family=(fixed%3) as 0|1|2,salt=(fixed>>>14)&63;
  const faces=[];
  for(let side=0;side<r.vertices;side++){
   const j=r.s+side*6,[a,b,c,A,C,d]=[j,j+1,j+2,j+3,j+4,j+5].map(i=>V(p,i));
   const W=u.getX(j+5),rawW=Math.hypot(d[0]-a[0],d[2]-a[2]);
   if(!eq(a,A)||!eq(c,C)||a[0]!==b[0]||a[2]!==b[2]||c[0]!==d[0]||c[2]!==d[2]||
      b[1]!==r.rim||c[1]!==r.rim||Math.max(a[1],d[1])>r.base-.37||r.base-a[1]>1.31||r.base-d[1]>1.31||
      !finite(W)||Math.abs(W-rawW)>tol||
      !eq([0,1,2,3,4,5].map(i=>u.getX(j+i)),[0,0,W,0,W,W])||
      [0,3,5].some(i=>u.getY(j+i)!==0)||
      [1,2,4].some(i=>Math.abs(u.getY(j+i)-(i===1?b[1]-a[1]:c[1]-d[1]))>tol)||
      [j,j+1,j+2,j+3,j+4,j+5].some(i=>Math.abs(n.getY(i))>1e-6||!V(n,i).every(finite)))return;
   if(W<2.68||W>21)continue;
   const sideToken=mix32(fixed^Math.imul(27+side,0x27d4eb2d)),
    bays=Math.max(1,Math.min(4,Math.floor(W/(4.35+salt/210)+.38))) as 1|2|3|4;
   const words=packMid({tiers:r.key,family,flip:(sideToken&1) as 0|1,bays,pair:((sideToken>>>8)&1) as 0|1,salt});
   // A flat per-primitive carrier: exact same four words on every vertex
   // of each original two-triangle physical wall. Zero everywhere else.
   for(let i=j;i<j+6;i++)data.set([W,r.base,r.rim,words],i*4);
   faces.push(Object.freeze({side,first:j,widthM:W,baseY:Math.fround(r.base),eaveY:r.rim,words}));
  }
  if(faces.length<3)return;
  summary.push(Object.freeze({id:r.id,featureSHA256:r.featureSHA256,stories:r.key,finish:family,faces:Object.freeze(faces)}));
 }
 if(!stable())return;
 return Object.freeze({attribute:new Float32BufferAttribute(data,4,false),sample:Object.freeze(summary),still:stable,
  stats:Object.freeze({addedDraws:0,additionalTextures:0,newTriangles:0,carrierBytes:data.byteLength,selectedWalls:summary.reduce((n,r)=>n+r.faces.length,0)})});
}

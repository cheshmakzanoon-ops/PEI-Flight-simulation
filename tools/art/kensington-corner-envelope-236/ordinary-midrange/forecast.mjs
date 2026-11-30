/** Read-only historical projection of the physically seeded windows, not role coverage. */
import {readFileSync as read}from'node:fs';import {createHash}from'node:crypto';import assert from'node:assert/strict';
import {BufferAttribute,BufferGeometry,Matrix4,Vector3,Vector4}from'three';
import {prepareKensingtonMidChart,unpackMid}from'./meter-chart.ts';
import {intervals,midMasks}from'./mid-material.ts';
const R=read(process.argv[2]),old=process.env.EXACT_KENSINGTON_OLD,H=b=>createHash('sha256').update(b).digest('hex');
assert.equal(H(R),'ce6947b5187dc60feee79c704103dda37abb25bf0ce67244c69776e1c2cfabdb');
const p=JSON.parse(R),meta=JSON.parse(read('COHORT.json')),G=new BufferGeometry();
for(const [k,v]of Object.entries(meta.lanes)){
 const b=Uint8Array.from(read(old+'/old.'+k));assert.equal(H(b),v.sha);
 G.setAttribute(k,new BufferAttribute(k==='facadeStyle'?b:new Float32Array(b.buffer),v.width));
}
const M=new Matrix4().fromArray(meta.matrix),prepared=await prepareKensingtonMidChart(G,M);assert(prepared);
const A=G.attributes.position,D=G.attributes.normal;
const cent=[];const pxCounts=[];
function inside(q){return q[0]>=0&&q[0]<1200&&q[1]>=0&&q[1]<760;}
for(const q of p.pairs){
 const P=new Matrix4().fromArray(q.matrix.slice(0,16)),V=new Matrix4().fromArray(q.matrix.slice(16)),m=P.clone().multiply(V).multiply(M);
 const wallSummary=prepared.sample.map(k=>{
  const row={id:k.id,tiers:k.stories,faces:0,modeledApertures:0,windowCenterInCanvas:0,preOcclusionOneToSix:0,minDimensionPx:null,maxDimensionPx:null};
  for(const f of k.faces){
   const d=unpackMid(f.words),a=new Vector3().fromBufferAttribute(A,f.first),z=new Vector3().fromBufferAttribute(A,f.first+5),n=new Vector3().fromBufferAttribute(D,f.first);
   const ey=new Vector3(...q.camera),front=n.dot(ey.clone().sub(a.clone().add(z).multiplyScalar(.5).applyMatrix4(M)))>0;
   const h=f.eaveY-f.baseY,salt=d.salt/63,shift=salt*.021-.0105,w=f.widthM,period=2*w/d.bays;
   const bot=.51+salt*.15,hi=Math.min(h-.48,bot+Math.min(1.59,h*.43)),tg=[{b:intervals[d.pair],y:bot,Y:hi}];
   if(d.tiers===2)tg.push({b:intervals[2+(1-d.pair)],y:h*.59,Y:h*.83});
   function pt(s,y){return new Vector4(a.x+(z.x-a.x)*s/w,f.baseY+y,a.z+(z.z-a.z)*s/w,1);}
   function pp(s,y){const v=pt(s,y).applyMatrix4(m);return v.w>.08?[(v.x/v.w+1)*600,(1-v.y/v.w)*380]:null;}
   const uf=f.first;let has=false;
   for(let j=0;j<Math.ceil(d.bays/2);j++)for(const g of tg)for(let pane=0;pane<2;pane++){
    const v=2*pane,k=pane?-shift:shift;
    let x0=(j+g.b[v]+k)*period,x1=(j+g.b[v+1]+k)*period;
    if(x0>=w||x1>w)continue;
    if(d.flip)[x0,x1]=[w-x1,w-x0];
    row.modeledApertures++;
    const s=(x0+x1)*.5,y=(g.y+g.Y)*.5,c=pp(s,y);
    if(!front||!c||!inside(c))continue;
    row.windowCenterInCanvas++;
    const eps=.002,xA=pp(s-eps,y),xB=pp(s+eps,y),yA=pp(s,y-eps),yB=pp(s,y+eps);
    if(![xA,xB,yA,yB].every(Boolean))continue;
    const du=xB.map((v,j)=>(v-xA[j])/(2*eps)),dv=yB.map((v,j)=>(v-yA[j])/(2*eps)),det=du[0]*dv[1]-du[1]*dv[0];
    if(Math.abs(det)<1e-5)continue;
    const fx=(Math.abs(dv[1])+Math.abs(dv[0]))/Math.abs(det),fy=(Math.abs(du[1])+Math.abs(du[0]))/Math.abs(det),
     size=Math.min((x1-x0)/fx,(g.Y-g.y)/fy),
     dist=ey.distanceTo(new Vector3(...pt(s,y).toArray().slice(0,3)).applyMatrix4(M));
    const mask=midMasks([w,f.baseY,f.eaveY,f.words],s,f.baseY+y,fx,fy,dist,1);assert(mask);
    if(size>=1&&size<=6&&mask.weight>=.5){
     has=true;row.preOcclusionOneToSix++;
     const r=[row.minDimensionPx,row.maxDimensionPx];row.minDimensionPx=r[0]===null?size:Math.min(r[0],size);
     row.maxDimensionPx=r[1]===null?size:Math.max(r[1],size);
    }
   }
   if(has)row.faces++;
  }
  return row;
 });
 pxCounts.push({cut:q.cut,existingTravel:q.d,model1to6Count:wallSummary.reduce((s,r)=>s+r.preOcclusionOneToSix,0),
  possibleOwners:wallSummary.filter(r=>r.preOcclusionOneToSix).map(r=>r.id),rows:wallSummary});
}
const a=prepared.attribute.array;
console.log(JSON.stringify({scope:'12 preregistered owner charts replayed against existing two neutral scenery historical lenses. First-order analytic projective derivative and geometric facing/center only. No occlusion, MSAA, HUD, optical or native authorization.',
 signedOldReceipt:H(R),chartSha256:H(Buffer.from(a.buffer,a.byteOffset,a.byteLength)),...prepared.stats,pxCounts},null,2));

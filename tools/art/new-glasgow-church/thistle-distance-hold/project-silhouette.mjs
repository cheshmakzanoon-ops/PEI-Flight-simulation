/** Prospective no-GPU silhouette forecast. Pure projecting named Three.js local objects. */
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeChurchForged} from './church-source/forged-tower/forged-finial.ts';
import {makeChurchFlightSilhouette} from './src/flight-silhouette.ts';
import arch from './church-source/plates/receipt.json' with {type:'json'};
import cams from './church-source/forged-tower/view-plan.json' with {type:'json'};
import pin from './src/flight-silhouette.generated.json' with {type:'json'};
const O=makeChurchForged(),N=makeChurchFlightSilhouette();
const s=arch.views.find(v=>v.camera.name==='scale-only').camera;
const W=984,H=600;
assert.deepEqual(arch.screen,[W,H]);
const middle=new T.Vector3(...pin.exactBounds.map(a=>(a[0]+a[1])*.5));
const copies=cams.view.map(v=>{
 const p=new T.PerspectiveCamera(s.fov,W/H,.06,320);
 p.position.fromArray(v.eye).sub(middle).normalize().multiplyScalar(166).add(middle);
 p.lookAt(middle);p.updateMatrixWorld(true);p.updateProjectionMatrix();
 return {name:v.name+' at 166',view:p.matrixWorldInverse.toArray(),pp:p.projectionMatrix.toArray(),
  eye:p.position.toArray(),aim:middle.toArray(),fov:s.fov};
});
const phases=[[0,0],[.25,0],[0,.25],[.5,.5]];
const msaa=[[.375,.125],[.875,.375],[.125,.625],[.625,.875]];
const denseN=32;
const views=[s,...copies],rows=[];
const max=(p,q)=>Math.max(p,q);
const min=(p,q)=>Math.min(p,q);
const add=(p,q)=>p+q;
function assay(Q,K){
 const points=Q.geometry.getAttribute('position'),p=P=>([
   (P.x/P.w+1)*W*.5,
   (1-P.y/P.w)*H*.5,
   (P.z/P.w+1)*.5
 ]);
 const t=new T.Vector4(),v=new T.Matrix4().fromArray(K.view),prj=new T.Matrix4().fromArray(K.pp);
 return Array.from({length:points.count},(_,i)=>{
   t.set(points.getX(i),points.getY(i),points.getZ(i),1).applyMatrix4(v).applyMatrix4(prj);
   if(!t.toArray().every(Number.isFinite)||t.w<=.06)throw Error('Not fully computable fixed far silhouette');
   return p(t);
 });
}
function bounds(pts){
 return [0,1,2].map(i=>{
  let lo=Infinity,hi=-Infinity;
  for(const p of pts){lo=min(lo,p[i]);hi=max(hi,p[i]);}
  return [lo,hi];
 });
}
for(const camera of views){
 const data=[assay(O,camera),assay(N,camera)];
 const bb=data.map((a,i)=>bounds(a.slice([O,N][i].retained)));
 const fixedFull=bounds(data[0]);
 assert(bb[0][1][1]-bb[0][1][0]<=9);
 const pRows=[];
 for(const phase of phases){
  const a0=Math.floor(min(bb[0][0][0],bb[1][0][0])+phase[0])-1,a1=Math.ceil(max(bb[0][0][1],bb[1][0][1])+phase[0])+1;
  const b0=Math.floor(min(bb[0][1][0],bb[1][1][0])+phase[1])-1,b1=Math.ceil(max(bb[0][1][1],bb[1][1][1])+phase[1])+1;
  assert(a0>0&&b0>0&&a1<W&&b1<H);
  const sx=a1-a0,sy=b1-b0;
  function raster(P,partBase,pattern){
   const unit=pattern?denseN:1,h=sy*unit,w=sx*unit,n=pattern?1:4,depth=new Float64Array(w*h*n).fill(Infinity),q=new Uint8Array(w*h*n);
   for(let i=0;i<P.length;i+=3){
    const [a,b,c]=P.slice(i,i+3),ax=a[0]+phase[0]-a0,ay=a[1]+phase[1]-b0;
    const x1=b[0]-a[0],y1=b[1]-a[1],x2=c[0]-a[0],y2=c[1]-a[1],z1=b[2]-a[2],z2=c[2]-a[2],D=x1*y2-x2*y1;
    if(D>=-1e-13)continue; // literal original FrontSide
    const xFrom=max(0,Math.floor(min(ax,min(ax+x1,ax+x2))*unit)),
     xTo=min(w-1,Math.floor(max(ax,max(ax+x1,ax+x2))*unit));
    const yFrom=max(0,Math.floor(min(ay,min(ay+y1,ay+y2))*unit)),
     yTo=min(h-1,Math.floor(max(ay,max(ay+y1,ay+y2))*unit));
    if(xTo<xFrom||yTo<yFrom)continue;
    for(let y=yFrom;y<=yTo;y++)for(let x=xFrom;x<=xTo;x++)for(let k=0;k<n;k++){
     const aI=pattern?(x+.5)/unit-ax:x+msaa[k][0]-ax,bI=pattern?(y+.5)/unit-ay:y+msaa[k][1]-ay;
     const u=(aI*y2-bI*x2)/D,v=(x1*bI-y1*aI)/D;
     if(min(u,min(v,1-u-v))< -1e-12)continue;
     const t=(y*w+x)*n+k,z=a[2]+u*z1+v*z2;
     if(z<0||z>1||z>=depth[t])continue;
     depth[t]=z;q[t]=i>=partBase?2:1;
    }
   }
   return q;
  }
  function counts(A,B,ds){
   let old=0,candidate=0,both=0,one=0,oldPixels=0,loPixels=0,allOld=0,allLo=0,weightedLists=[];
   for(let y=0;y<sy;y++)for(let x=0;x<sx;x++){
    let w0=0,w1=0,n=0;
    if(ds===1){
     for(let j=0;j<4;j++){
      const a=A[(y*sx+x)*4+j]===2?1:0,b=B[(y*sx+x)*4+j]===2?1:0;
      w0+=a;w1+=b;n+=a*b;
     }
    }else for(let v=0;v<ds;v++)for(let u=0;u<ds;u++){
     const e=((y*ds+v)*sx+x)*ds+u,a=A[e]===2?1:0,b=B[e]===2?1:0;
     w0+=a;w1+=b;n+=a*b;
    }
    // Same-pixel coverage weights and literal discrete stations are different measurements.
    old+=w0;candidate+=w1;both+=min(w0,w1);one+=n;
    if(w0>0)oldPixels++;
    if(w1>0)loPixels++;
    if(w0===(ds===1?4:ds**2))allOld++;
    if(w1===(ds===1?4:ds**2))allLo++;
    if(w0||w1)weightedLists.push([a0+x,b0+y,w0,w1]);
   }
   return {old,candidate,both,discreteSharedStations:one,weightedIoU:both/(old+candidate-both),areaVsOld:candidate/old,discreteStationIoU:one/(old+candidate-one),
    oldPixels,loPixels,allOld,allLo,...(ds===1?{resolvedPixelCounts:weightedLists}:{})};
  }
  const exactNominal=counts(raster(data[0],O.retained,false),raster(data[1],N.retained,false),1);
  const estimate=counts(raster(data[0],O.retained,true),raster(data[1],N.retained,true),denseN);
  pRows.push({phase,supportRoi:[a0,b0,a1,b1],exactNominal4x:exactNominal,regular32x32:estimate});
 }
 const m=(k)=>pRows.map(x=>x[k]).reduce((s,q)=>s.map((n,i)=>n+q[['old','candidate','both'][i]]),[0,0,0]);
 const f=([old,lo,both])=>[both/(old+lo-both),lo/old];
 rows.push({camera,projectedFinialBoundingBoxes:bb,projectedFullOriginalModelBox:fixedFull,projectedOldFinialHeightPx:bb[0][1][1]-bb[0][1][0],
  allFourPooledNominalIoUAndAreaRatio:f(m('exactNominal4x')),allFourPooledDenseIoUAndAreaRatio:f(m('regular32x32')),pRows});
}
function gate(R,k){
 const pooled=[R.flatMap(a=>a.pRows).map(x=>x[k].old).reduce(add),R.flatMap(a=>a.pRows).map(x=>x[k].candidate).reduce(add),R.flatMap(a=>a.pRows).map(x=>x[k].both).reduce(add)];
 const [a,b,c]=pooled,I=c/(a+b-c),A=b/a;
 const fails=R.flatMap(a=>a.pRows.filter(p=>p[k].weightedIoU<.60||p[k].areaVsOld<.70||p[k].areaVsOld>1.30).map(p=>({view:a.camera.name,phase:p.phase,ioU:p[k].weightedIoU,area:p[k].areaVsOld})));
 return {globalTrend:[I,A],fails,proxyPass:I>=.70&&A>=.8&&A<=1.2&&fails.length===0};
}
console.log(JSON.stringify({scope:'No native hardware, optics, RGBA or GPU. Original projected finial ownership, with exact same tall church occlusion in CPU depth and only nominal/stratified sample layouts.',canvas:[W,H],phasePurpose:'Fixed projection offsets in physical pixels, centers simulated; real MSAA pattern and coloring unavailable.',unchangedPoseGeometry:true,rows,sourceOnly:{nominal4x:gate(rows,'exactNominal4x'),estimatedDense:gate(rows,'regular32x32')}},null,2));
O.dispose();N.dispose();

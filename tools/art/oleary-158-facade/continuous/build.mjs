/** O'Leary ordinary-house group. Local art only. No canonical/runtime imports. */
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as T from 'three';
assert.equal(T.REVISION,'187');
const S=JSON.parse(r('SCOPE-SOURCE.json')),H=b=>createHash('sha256').update(b).digest('hex');
const p3=(a,b,c)=>[a,b,c].map(Math.fround);
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((q,x,i)=>q+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ell=(a)=>Math.hypot(...a),unit=(a)=>a.map(x=>x/ell(a));
const key=p=>p.join(','), clamp=(a,b,x)=>Math.max(a,Math.min(b,x));
const palette=[
 {id:512,look:'warm neutral sage / paired upper lites',siding:0x9daba0,roof:0x514d44,trim:0xd3cab1,trimDark:0x7a7f70,glass:0x55636a,
  r:'lap',floors:2,w:.96,h:1.04,long:[.23,.56,.79],longUp:[.28,.77],short:[.25,.72],shortUp:[.30,.68],pitch:.167},
 {id:339,look:'oatmeal clapboard / unequal three-bay',siding:0xc4bba4,roof:0x494d4d,trim:0xe4ddc9,trimDark:0xaca99a,glass:0x566870,
  r:'lap',floors:1,w:1.15,h:1.40,long:[.227,.525,.787],short:[.28,.70],pitch:.152},
 {id:158,look:'soft olive-stone / three inhabited-scale levels',siding:0x979b90,roof:0x5e5b57,trim:0xbebbaa,trimDark:0x777865,glass:0x485b60,
  r:'board',floors:2,w:1.24,h:1.43,long:[.18,.47,.79],longUp:[.25,.50,.81],short:[.25,.69],shortUp:[.38,.73],pitch:.285},
 {id:108,look:'muted iron-oxide / varied end rooms',siding:0x986b59,roof:0x554f4e,trim:0xd1bda9,trimDark:0x7e6357,glass:0x575f64,
  r:'lap',floors:2,w:1.32,h:1.36,long:[.16,.39,.70,.86],longUp:[.23,.54,.78],short:[.32,.73],shortUp:[.49],pitch:.180},
 {id:396,look:'gray-blue plank / wide front living lite',siding:0x8392a0,roof:0x5d5e64,trim:0xcbcfca,trimDark:0x6f7a82,glass:0x556b74,
  r:'lap',floors:1,w:1.47,h:1.29,long:[.20,.48,.74,.86],short:[.25,.67],pitch:.205},
 {id:312,look:'muted honey / staggered utility sash',siding:0xb3a58a,roof:0x53595b,trim:0xe1d2b4,trimDark:0x8b826d,glass:0x646d6b,
  r:'board',floors:1,w:1.10,h:1.34,long:[.21,.47,.70,.88],short:[.28,.70],pitch:.254},
];
const sample=(a,i,m)=>S.shots[i][m];
const P=new T.Matrix4().fromArray(sample(null,0,'P'));
const V=new T.Matrix4().fromArray(sample(null,0,'V'));
const eye=new T.Matrix4().copy(V).invert().elements.slice(12,15).map((x,i)=>x-S.tileFrames[i]);
const M=P.clone().multiply(V);
const local=(v)=>new T.Vector3(...v.map((x,i)=>x+S.tileFrames[i]));
const screen=p=>{let q=local(p).applyMatrix4(M);return [(q.x*.5+.5)*1200,(.5-q.y*.5)*760];};
const area2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const color=(h)=>new T.Color(h).toArray();
const mod=(p,i)=>.965+.045*Math.sin(p[0]*.139+p[1]*.64+i*.97)+.02*Math.cos(p[2]*.43-p[1]*.38+i);
const vtx=(p,n,c,uv,r)=>({p,n,c,uv,r});
const planeP=[];

function shell(q,look){
 assert(!q.hold&&!q.omitted&&q.faces.every(f=>f.every(v=>v.style===0))&&!(q.row.holes?.length));
 const n=q.row.footprint.length,old=q.faces,targets=[];
 assert(old.length>=2*n+2);
 for(let i=0;i<n;i++){
  const a=old[2*i],b=old[2*i+1];assert([...a,...b].every(v=>v.r===0));
  const uv=a[2].uv[0],width=ell(sub(a[2].p,a[1].p).map((x,j)=>j===1?0:x));
  const N=a[0].n,center=a.reduce((s,v)=>s.map((x,i)=>x+v.p[i]/3),[0,0,0]);
  const front=dot(sub(eye,center),N);
  const footprint=Math.abs(area2(...a.map(v=>screen(v.p))))*.5+Math.abs(area2(...b.map(v=>screen(v.p))))*.5;
  if(front>12&&width>4.5)targets.push({i,footprint});
 }
 targets.sort((a,b)=>b.footprint-a.footprint);
 const chosen=look.id===158?[0,1,2,3,4,5]:targets.slice(0,2).map(x=>x.i);
 assert(chosen.length===(look.id===158?6:2));
 const surfaces=[], proof=[],wallSlices=[];
 const paint=color(look.siding),roof=color(look.roof),trim=color(look.trim),dark=color(look.trimDark),glass=color(look.glass);
 const roofYs=old.filter(f=>f[0].r>0).flat().map(v=>v.p[1]);
 const roofMaterial=Math.max(...roofYs)-Math.min(...roofYs)>.35?1:2;
 const srcP=new Set(old.flat().map(v=>key(v.p)));
 const rowInside=(p)=>{
  const x=p[0]+S.tileFrames[0],z=p[2]+S.tileFrames[2],poly=q.world;let inside=false;
  for(let j=0;j<poly.length;j++){
   const [u,v]=poly[j],[s,t]=poly[(j+1)%poly.length];
   if((v>z)!==(t>z)&&x<(s-u)*(z-v)/(t-v)+u)inside=!inside;
  }
  return inside;
 };
 const stockCounter=new Map(),newCounter=new Map();
 function meshEdges(faces){
  const E=new Map();
  for(const f of faces)for(let i=0;i<3;i++){
   const a=key(f[i].p),b=key(f[(i+1)%3].p);assert.notEqual(a,b);
   const k=a<b?a+'|'+b:b+'|'+a;
   const item=E.get(k)??[0,0];item[0]++;item[1]+=(a<b?1:-1);E.set(k,item);
  }
  return E;
 }
 function style(v){
  const c=v.r>0?roof:paint;
  const uv=v.r>0?[v.p[0],v.p[2]]:[v.uv[0],v.p[1]];
  const z=mod(v.p,look.id);
  return {...v,uv,c:c.map(x=>x*z),r:v.r>0?roofMaterial:0};
 }
 for(let i=0;i<n;i++){
  const a=old[2*i],b=old[2*i+1],stock=[a,b];
  if(!chosen.includes(i)){surfaces.push(...stock.map(f=>f.map(style)));continue;}
  assert(a[0].uv[0]===0&&a[1].uv[0]===0&&b[2].uv[1]===0&&a[0].p.every((x,j)=>b[0].p[j]===x));
  const A=a[0].p,Q=b[2].p,topA=a[1].p[1],topB=a[2].p[1],N=a[0].n;
  const W=Math.hypot(Q[0]-A[0],Q[2]-A[2]),U=unit([Q[0]-A[0],0,Q[2]-A[2]]);
  const outer=[[0,A[1]],[W,Q[1]],[W,topB],[0,topA]];
  const orient=dot(cross(U,[0,1,0]),N)>0;
  const angular=(x,y,d)=>{
   if(d===0){
    const found=outer.findIndex(v=>x===v[0]&&y===v[1]);
    if(found!==-1)return [a[0].p,b[2].p,a[2].p,a[1].p][found];
   }
   const p=p3(A[0]+U[0]*x+N[0]*d,y,A[2]+U[2]*x+N[2]*d);
   if(d<=-.012)assert(rowInside(p),'unexpected new facade footprint crossing');
   return p;
  };
  const fit=[];
  const ground=Math.max(A[1],Q[1]),top=Math.min(topA,topB);
  const long=W>=8.0,tall=look.floors===2&&top-ground>=5.3;
  const offerings=[];
  const push=(x,width,y,height,kind)=>offerings.push({x,width,y,height,kind});
  const primary=i===targets[0].i;
  const broadPlans={
   512:{pair:[[.29,2.10]],door:.72,side:[.20,.73]},
   339:{pair:[[.61,2.16]],door:.23,side:[.26,.76]},
   158:{pair:[[.55,1.86]],door:null,side:[.27,.70]},
   108:{pair:[[.225,2.15],[.535,2.06]],door:.81,side:[.21,.72]},
   396:{pair:[[.43,2.18]],door:.78,side:[.15,.62]},
   312:{pair:[[.35,1.99]],door:.73,side:[.25,.77]}
  };
  const plan=broadPlans[look.id];
  if(primary&&W>=5.95){
   for(const [u,width]of plan.pair)push(u,width,ground+1.65,look.id===512?1.34:1.46,'paired');
   if(W>=7.45&&plan.door!==null)push(plan.door,look.id===108?1.03:.96,ground+.73,2.11,'entrance');
   if(W>12&&look.id===396)push(.17,1.20,ground+1.74,1.25,'window');
   if(W>12&&look.id===312)push(.87,1.08,ground+1.79,1.18,'window');
  } else {
   const places=long?plan.side:look.short;
   for(const [j,u]of places.entries())
    push(u,look.w*(j%2?.89:1.03),ground+1.60+.03*j,look.h,'window');
  }
  if(tall){
   const above=primary?(long?look.longUp:look.shortUp):(long?[.31,.72]:[.27,.71]);
   for(const [j,u]of (above??[.37,.75]).entries())
    push(u,look.w*(j%2?.87:.99),top-2.15+.034*j,Math.min(1.20,look.h+.08),'window');
  }
  if(look.id===158){
   offerings.length=0;
   // A compact 9.3 m stock shell needs joined-up scale rather than a
   // two-storey pattern with a blank 4.1 m belly. Both old facing sides,
   // wall edges and stock cap remain fixed. These are illustrative bays.
   assert(top-ground>8.85&&top-ground<9.55&&W>2.8&&W<11);
   if(i!==2&&i!==5){
    if(W<3.75){
     push(.49,.88,ground+4.40,1.28,'window');
     push(.49,.88,top-2.15,1.11,'window');
    }else if(W<6){
     push(.43,1.45,ground+1.72,1.37,'window');
     push(.46,1.2,ground+4.45,1.39,'window');
     push(.45,1.01,top-2.13,1.18,'window');
    }else if(i===3){
     push(.27,1.46,ground+1.64,1.39,'window');
     push(.71,1.9,ground+1.67,1.37,'paired');
     push(.27,1.43,ground+4.37,1.24,'window');
     push(.708,1.34,ground+4.47,1.32,'window');
     push(.31,1.3,top-2.07,1.09,'window');
     push(.694,1.22,top-2.16,1.19,'window');
    }else{
     push(.25,1.26,ground+1.6,1.25,'window');
     push(.67,2.19,ground+1.74,1.37,'paired');
     push(.28,1.2,ground+4.21,1.36,'window');
     push(.635,1.77,ground+4.27,1.4,'paired');
     push(.24,1.28,top-2.07,1.14,'window');
     push(.66,1.29,top-2.03,1.1,'window');
    }
   }else if(primary){
    push(.53,2.25,ground+1.63,1.36,'paired');
    push(.285,1.31,ground+4.38,1.31,'window');
    push(.724,1.15,ground+4.42,1.27,'window');
    push(.283,1.18,top-2.04,1.14,'window');
    push(.704,1.23,top-2.12,1.19,'window');
   }else{
    push(.245,1.32,ground+1.71,1.36,'window');
    push(.707,1.11,ground+1.76,1.31,'window');
    push(.267,1.39,ground+4.37,1.27,'window');
    push(.728,1.10,ground+4.41,1.28,'window');
    push(.266,1.22,top-2.06,1.14,'window');
    push(.714,1.16,top-1.99,1.08,'window');
   }
  }
  const types=[];
  for(const [j,f]of offerings.entries()){
   const x=f.x*W,width=f.width;
   const bottom=f.y+.019*j-.012*(i%2);
   const rect=[x-width/2,bottom,x+width/2,bottom+f.height];
   const zMin=f.kind==='entrance'?.662:1.25;
   if(rect[0]<.53||rect[2]>W-.53||rect[1]<ground+zMin||rect[3]>top-.48)continue;
   if(fit.some(q=>rect[0]<q[2]+.38&&rect[2]+.38>q[0]&&rect[1]<q[3]+.17&&rect[3]+.17>q[1]))continue;
   fit.push(rect);types.push(f.kind);
  }
  assert(fit.length>0);
  const polygon=v=>new T.Vector2(v[0],v[1]);
  const hole=([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]];
  const plain=outer.concat(...fit.map(hole));
  const idx=T.ShapeUtils.triangulateShape(outer.map(polygon),fit.map(q=>hole(q).map(polygon)));
  const localFaces=[];
  function triangle(a,b,c,co,r){
   let q=orient?[a,b,c]:[a,c,b];
   const p=q.map(x=>angular(...x));
   const nn=cross(sub(p[1],p[0]),sub(p[2],p[0]));
   assert(ell(nn)>1e-7);
   const n=unit(nn);
   localFaces.push(p.map((v,k)=>vtx(v,n,co.map(x=>x*mod(v,look.id)),[q[k][0],q[k][1]],r)));
  }
  function quad(a,b,c,d,co,r){triangle(a,b,c,co,r);triangle(a,c,d,co,r);}
  for(let F of idx){
   let [a,b,c]=F.map(i=>plain[i]);
   if(area2(a,b,c)<0)[b,c]=[c,b];
   triangle([...a,0],[...b,0],[...c,0],paint,0);
  }
  const snap=d=>Math.round(d*1e7)/1e7;
  // Every reveal is part of the wall skin: no overlay dark photographs.
  for(const [j,win] of fit.entries()){
   const [a,b,c,d]=win,kind=types[j],door=kind==='entrance';
   const rib=kind==='paired',th=door?.073:rib?.082:.061;
   const rim=hole(win).map(p=>[...p,0]);
   const lip=hole([a+th,b+th*.86,c-th,d-th]).map(p=>[...p,-.034]);
   const D=snap(-(door?.146:(.169+(look.id%4)*.023)));
   const back=hole([a+th+.048,b+th+.038,c-th-.045,d-th-.046]).map(p=>[...p,D]);
   const [l,bottom]=back[0],[rr,t]=back[2];
   const z=bottom+(t-bottom)*(door?.26:.53);
   const yy=[bottom,z-.029,z+.029,t];
   const center=l+(rr-l)*.51;
   const xx=rib?[l,center-.033,center+.033,rr]:[l,rr];
   const points=(side)=>{
    if(side===0)return xx.map(x=>[x,bottom,D]);
    if(side===1)return yy.map(y=>[rr,y,D]);
    if(side===2)return [...xx].reverse().map(x=>[x,t,D]);
    return [...yy].reverse().map(y=>[l,y,D]);
   };
   for(let i=0;i<4;i++){
    const h=(i+1)%4,B=points(i),col=i===0?trim:dark;
    quad(rim[i],rim[h],lip[h],lip[i],trim,3);
    triangle(lip[i],lip[h],B.at(-1),col,4);
    for(let k=B.length-1;k>=1;k--)triangle(lip[i],B[k],B[k-1],col,4);
   }
   const doorTone=color(look.id===512?0x5e655b:look.id===396?0x435260:look.id===108?0x493d36:0x62594a);
   for(let k=0;k<yy.length-1;k++)for(let h=0;h<xx.length-1;h++){
    const [x0,x1]=xx.slice(h,h+2),[y0,y1]=yy.slice(k,k+2);
    const sash=k===1||rib&&h===1;
    const shade=(k===0?.80:1.08)*(h===2?.88:1)*(j%3===1?.96:1);
    const c=door?doorTone.map(v=>v*(k===0?.81:k===1?1.22:1.06)):sash?trim:glass.map(v=>v*shade);
    quad([x0,y0,D],[x1,y0,D],[x1,y1,D],[x0,y1,D],c,door?7:sash?6:5);
   }
   proof.push({kind,wall:i,opening:win,depthM:-D,actualClearBackWidthM:rr-l,minimumSillAboveStockWallFeet:b-ground,chartOrigin:A,chartAxis:U,normal:N});
  }
  const E=meshEdges(localFaces),G=meshEdges(stock);
  const aBoundary=[...E].filter(([k,v])=>v[0]===1).map(([k])=>k).sort();
  const gBoundary=[...G].filter(([k,v])=>v[0]===1).map(([k])=>k).sort();
  assert.deepEqual(aBoundary,gBoundary,'opening patch did not preserve the four original wall boundaries');
  assert([...E.values()].every(q=>q[0]===1||(q[0]===2&&q[1]===0)),'unsealed wall or flipped aperture edges');
  wallSlices.push({wall:i,from:surfaces.length,to:surfaces.length+localFaces.length});
  surfaces.push(...localFaces);
 }
 const readonlyRoofs=old.slice(n*2).map(f=>f.map(style));surfaces.push(...readonlyRoofs);
 assert(readonlyRoofs.every((f,i)=>f.every((v,j)=>v.p===old[n*2+i][j].p)));
 assert(proof.length>=3);
 const wallY=old.slice(0,n*2).flat().map(v=>v.p[1]);
 return {wallSlices,id:look.id,look,qo:q.hash,range:q.range,stock:old,authored:surfaces,proof,wallFinishDatum:[Math.min(...wallY),Math.max(...wallY)],unchangedIsolatedRoofAndGableFaceCount:readonlyRoofs.length};
}
const models=palette.filter(p=>p.id===158).map(look=>shell(S.rows[look.id],look));
w('MODELS.json',JSON.stringify({currentExternalMount:false,region:'O’Leary foreground ordinary houses',sourceOnly:'AEB 2020 source footprints & stock generator, apertures and materials are not measured',
  P:sample(null,0,'P'),projectionShots:S.shots,worldFrame:S.tileFrames,sourceMeta:{base:S.localRevision,
  pack:S.atlas,chunk:S.chunkSHA,oldFullOriginalCPU:S.attributes,held:S.excluded,proofSHA:S.captureMetadataSHA,shotSHA:S.ScreenshotSHA},
  finishRoster:models},null,0)+'\n');
console.log(JSON.stringify(models.map(({id,look,stock,authored,proof})=>({id,stock:stock.length,authored:authored.length,windows:proof.length,walls:[...new Set(proof.map(q=>q.wall))],depth:proof[0].depthM,look:look.look})),null,2));

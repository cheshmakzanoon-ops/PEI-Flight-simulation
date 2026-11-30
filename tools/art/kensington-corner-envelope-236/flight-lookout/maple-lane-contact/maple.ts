import {BufferAttribute,BufferGeometry,Matrix4,PlaneGeometry,ShapeUtils,Vector2}from'three';

type Pair=readonly[number,number];
type Trip=readonly[number,number,number];
type Poly=readonly (readonly Pair[])[];
type OldVertex=readonly [number,Trip,Pair,Pair];
type Part=Readonly<{oldVertices:readonly OldVertex[];affineYuv:readonly Trip[];
 skin:readonly Readonly<{sign:number;rings:Poly}>[];retained:readonly Poly[];wholeNativeTriangleAreaM2:number}>;
type Fit=Readonly<{origin:Pair;along:Pair;across:Pair;chordLength:number;typedGroundMatrix:readonly number[];
 originalFloorFP:Readonly<Record<string,string>>;roadTopFromLiteralTypedStations:readonly number[];
 widthAt:Readonly<Record<string,readonly Pair[]>>;parts:Readonly<Record<string,Part>>}>;
type Pack=Readonly<{intervalM:Pair;innerTuckUnderExistingRoadM:number;topClearanceBelowOldRoadM:number;liftUpperM:number;
 fadeInM:Pair;fadeOutM:Pair;maxNewTriangles:number;maxSideGradeMPerM:number}>;
export const FIT_SHA='9e37d9bdf4ba4755f917c06aa6aa8a3d900b0d5547fc19cbfb86f9b0a94a425f';
export const PRELOCK_SHA='4a981c753f42bc709e2b845ea8cd56bee3e16ae06432e483870d8dc0c84d6d91';
const roleNames=['position','uv','index','normal'] as const;
const worldAnchor=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,-33511.66958390932,0,6568.609494547921,1]);
const normalSHA='25c0b802f5de393db35a237c1df4fa7cb66db176d9d923248c40c231bd906f11';
const H=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(b))),x=>x.toString(16).padStart(2,'0')).join('');
const same=(x:readonly unknown[],y:readonly unknown[])=>x.length===y.length&&x.every((v,i)=>Object.is(v,y[i]));
const b=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const smooth=(a:number,b:number,p:number)=>{const f=Math.max(0,Math.min(1,(p-a)/(b-a)));return f*f*(3-2*f)};
const interp=(p:number,knots:readonly Pair[])=>{
 let j=1;while(j<knots.length-1&&knots[j][0]<p)j++;
 const [a,b]=[knots[j-1],knots[j]],s=Math.max(0,Math.min(1,(p-a[0])/(b[0]-a[0])));
 return a[1]+(b[1]-a[1])*s;
};
const cross=(a:Pair,b:Pair,c:Pair)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const len=(u:Pair,v:Pair)=>Math.hypot(u[0]-v[0],u[1]-v[1]);
const U32=Uint32Array;
const key=(a:readonly number[])=>Array.from(new U32(Float32Array.from(a).buffer)).join(':');
const exactLaneVersion=(x:number)=>Number.isInteger(x)&&x>=0;

type XYTriangle=readonly [Pair,Pair,Pair];
function triangles(rings:Poly,all:readonly Pair[]):XYTriangle[]{
 const xy=rings.map(r=>r.map(v=>new Vector2(...v)));
 const ids=xy.flat(),t=ShapeUtils.triangulateShape(xy[0],xy.slice(1));
 const out:XYTriangle[]=[];
 for(const w of t){
  const q=w.map(i=>ids[i].toArray() as [number,number]) as unknown as XYTriangle;
  const edgeVisit=(tri:XYTriangle,depth:number)=>{
   if(depth>12)throw Error('collinear common topology did not converge');
   for(let j=0;j<3;j++){
    const [v,u,o]=[tri[j],tri[(j+1)%3],tri[(j+2)%3]],distance=len(v,u);
    if(distance<1e-8)continue;
    const candidates=all.flatMap(p=>{
     const angle=Math.abs(cross(v,u,p))/distance,
       t=((p[0]-v[0])*(u[0]-v[0])+(p[1]-v[1])*(u[1]-v[1]))/distance;
     return angle<1e-9&&t>1e-7&&t<distance-1e-7?[{p,t}]:[];
    }).sort((a,b)=>a.t-b.t).filter((r,j,t)=>j===0||r.t-t[j-1].t>1e-7);
    if(candidates.length){
     const L=[v,...candidates.map(r=>r.p),u];
     for(let i=1;i<L.length;i++)edgeVisit([L[i-1],L[i],o],depth+1);
     return;
    }
   }
   if(Math.abs(cross(...tri))<1e-11)return;
   out.push(tri);
  };
  edgeVisit(q,0);
 }
 return out;
}

export type RoadbedMeshes=Readonly<{
 originalIndices:()=>Uint16Array;
 neutral:BufferGeometry; raised:BufferGeometry;
 support:readonly Readonly<{face:number;role:number;plan:XYTriangle;neutral:readonly Trip[];raised:readonly Trip[]}>[];
 innerSkirts:readonly Readonly<{plan:readonly Pair[];raised:readonly Trip[]}>[];
 metrics:Readonly<{changedFaces:number[];additionalTriangles:number;maxLift:number;maxSideGrade:number;verifiedExteriorEdges:number;innerSkirtTriangles:number}>;
 still:()=>boolean;dispose:()=>void
}>;
/** Entire old terrain grade and pavement stay untouched. Independent
 * optional copies replace only exact local clipped original render facets.
 * The full original vertex records and all unrelated index words survive. */
export async function mapleRoadbedReceiver(g:BufferGeometry,model:Matrix4,fitSource:string,prelockSource:string):Promise<RoadbedMeshes|undefined>{
 const encoder=new TextEncoder();
 if(!globalThis.crypto?.subtle||typeof fitSource!=='string'||typeof prelockSource!=='string'||fitSource.length>500000||prelockSource.length>2000||
  await H(encoder.encode(fitSource))!==FIT_SHA||await H(encoder.encode(prelockSource))!==PRELOCK_SHA)return;
 const fit=JSON.parse(fitSource) as Fit,p=JSON.parse(prelockSource) as Pack;
 const valid=()=>g instanceof PlaneGeometry&&g.parameters.widthSegments===112&&g.parameters.heightSegments===112&&
  same(Object.keys(g.attributes).sort(),['normal','position','uv'])&&g.groups.length===0&&!g.indirect&&
  Object.keys(g.morphAttributes).length===0&&g.drawRange.count===Infinity&&g.drawRange.start===0&&
  same(model.elements,worldAnchor)&&same(model.elements,fit.typedGroundMatrix);
 if(!valid())return;
 const lanes=roleNames.map((name,i)=>{
  const a=name==='index'?g.index:g.getAttribute(name);
  if(!(a instanceof BufferAttribute)||a.normalized||a.count!==(i===2?75264:12769)||a.itemSize!==[3,2,1,3][i]||
    !exactLaneVersion(a.version)||!(a.array instanceof (i===2?Uint16Array:Float32Array)))return;
  return {name,a,raw:Uint8Array.from(b(a.array)),version:a.version,array:a.array};
 });
 if(lanes.some(x=>!x))return;
 const slots=lanes as NonNullable<typeof lanes[number]>[];
 const still=()=>valid()&&slots.every(q=>(q.name==='index'?g.index:g.getAttribute(q.name))===q.a&&
  q.a.array===q.array&&q.a.version===q.version&&!q.a.normalized);
 const hh=await Promise.all(slots.map(x=>H(x.raw)));
 if(!still()||!slots.every((a,i)=>hh[i]===(a.name==='normal'?normalSHA:fit.originalFloorFP[a.name])&&
   b(a.array).every((v,j)=>v===a.raw[j])))return;
 const P=Array.from(slots[0].array),UV=Array.from(slots[1].array),E=Uint16Array.from(slots[2].array),N=Array.from(slots[3].array);
 const PN=P.slice(),PC=Array(12769*4).fill(0),NC=PC.slice(),Ex:number[]=[];
 const touched=Object.keys(fit.parts).map(Number);
 if(!same(touched,[12642,12643,12644]))return;
 for(let h=0;h<E.length;h+=3)if(!touched.includes(h/3))Ex.push(E[h],E[h+1],E[h+2]);
 const [ox,oz]=fit.origin,A=fit.along,B=fit.across;
 const ret:Array<RoadbedMeshes['support'][number]>=[];
 const allPoints=touched.flatMap(i=>{
  const z=fit.parts[i];return [...z.retained,...z.skin.map(x=>x.rings)].flatMap(x=>x.flat());
 });
 type Points={old:Trip;rise:Trip;vary:Pair;s:number;cover:number;lab:number};
 const skirts:Array<{p:readonly Pair[];a:Points;b:Points}>=[];
 const road=fit.roadTopFromLiteralTypedStations.map((v,i)=>[i*fit.chordLength/5,v] as Pair);
 const oldEdges=new Map<string,{n:number;forward:number}>(),newEdges=new Map<string,{n:number;forward:number}>();
 let maxLift=0,maxSide=0;
 const orient=(x:Pair,y:Pair,z:Pair)=>cross(x,y,z);
 const originalEdges=new Map<string,number>();
 const byPair=(a:string,b:string)=>a<b?[a+'|'+b,1] as const:[b+'|'+a,-1] as const;
 const id=(i:number)=>key([P[i*3],P[i*3+1],P[i*3+2]]);
 for(const i of touched){
  const q=[E[3*i],E[3*i+1],E[3*i+2]];
  for(let j=0;j<3;j++){
   const [h]=byPair(id(q[j]),id(q[(j+1)%3]));originalEdges.set(h,1+(originalEdges.get(h)??0));
  }
 }
 for(const f of touched){
  const z=fit.parts[f],U=z.affineYuv;let accum=0;
  const base=(q:Pair)=>[0,1,2].map(i=>q[0]*U[0][i]+q[1]*U[1][i]+U[2][i]) as unknown as Trip;
  function pack(q:Pair,role:number){
   const hit=z.oldVertices.find(v=>len(v[3],q)<1e-7);
   const [s,a]=q,[y,u,v]=base(q);
   const N0=[Math.fround(ox+s*A[0]+a*B[0]-model.elements[12]),Math.fround(y),Math.fround(oz+s*A[1]+a*B[1]-model.elements[14])] as const;
   const old:Trip=hit?[P[3*hit[0]],P[3*hit[0]+1],P[3*hit[0]+2]]:N0;
   const vary:Pair=hit?[UV[2*hit[0]],UV[2*hit[0]+1]]:[Math.fround(u),Math.fround(v)];
   const cover=role?Math.max(0,Math.min(1,(Math.abs(a)-2.8+p.innerTuckUnderExistingRoadM)/(interp(s,fit.widthAt[role])+p.innerTuckUnderExistingRoadM))):1.;
   const station=smooth(...p.fadeInM,s)*(1-smooth(...p.fadeOutM,s));
   const lab=role?(1-smooth(0,1,cover))*station*(interp(s,road)-p.topClearanceBelowOldRoadM-old[1]):0;
   if(lab<0||lab>p.liftUpperM)throw Error('physical apron lift outside prelock');
   const rise:Trip=[old[0],Math.fround(old[1]+lab),old[2]];
   return {old,rise,vary,cover,lab,s};
  }
  for(const culled of [...z.retained.map(r=>({rings:r,sign:0})),...z.skin]){
   for(const triangle of triangles(culled.rings,allPoints)){
    const t=orient(...triangle)>0?triangle:[triangle[0],triangle[2],triangle[1]] as const;
    const b=t.map(q=>pack(q,culled.sign));
    accum+=Math.abs(cross(...t))*.5;
    const d=orient(...t);
    if(!(d>1e-10))throw Error('wrong old ground triangle hand');
    const slope=(K:readonly Trip[])=>{
     const [a,x,y]=K,v1=[x[0]-a[0],x[1]-a[1],x[2]-a[2]],v2=[y[0]-a[0],y[1]-a[1],y[2]-a[2]];
     const nx=v1[1]*v2[2]-v1[2]*v2[1],ny=v1[2]*v2[0]-v1[0]*v2[2],nz=v1[0]*v2[1]-v1[1]*v2[0];
     // XZ map reverses one basis orientation. The actual mesh is +Y.
     if(!(ny>1e-10))throw Error('nonpositive F32 receiver face');
     return Math.abs((nx*B[0]+nz*B[1])/ny);
    };
    maxSide=Math.max(maxSide,culled.sign?slope(b.map(a=>a.rise)):0);
    // Check that actual emitted xyz remain upward even at retained triangles.
    slope(b.map(a=>a.old));
    const es=Array.from({length:3},(_,j)=>{
     const q=b[j],meshID=P.length/3,val0=key(q.old),val1=key(b[(j+1)%3].old),[edge,dir]=byPair(val0,val1);
     const before=oldEdges.get(edge)??{n:0,forward:0};
     before.n++;before.forward+=dir;oldEdges.set(edge,before);
     const [raised,forw]=byPair(key(q.rise),key(b[(j+1)%3].rise));
     const w=newEdges.get(raised)??{n:0,forward:0};w.n++;w.forward+=forw;newEdges.set(raised,w);
     const other=b[(j+1)%3],near=2.8-p.innerTuckUnderExistingRoadM;
     if(culled.sign&&Math.abs(Math.abs(t[j][1])-near)<1e-9&&Math.abs(Math.abs(t[(j+1)%3][1])-near)<1e-9&&
        (q.lab>1e-7||other.lab>1e-7))skirts.push({p:[t[j],t[(j+1)%3]],a:q,b:other});
     P.push(...q.old);PN.push(...q.rise);UV.push(...q.vary);
     const k=3*z.oldVertices[0][0];N.push(slots[3].array[k],slots[3].array[k+1],slots[3].array[k+2]);
     NC.push(q.s,q.cover,0,0);PC.push(q.s,q.cover,q.lab,culled.sign);
     maxLift=Math.max(maxLift,q.lab);
     return meshID;
    });
    Ex.push(...es);
    ret.push(Object.freeze({face:f,role:culled.sign,plan:t,neutral:b.map(k=>k.old),raised:b.map(k=>k.rise)}));
   }
  }
  if(Math.abs(accum-z.wholeNativeTriangleAreaM2)>1e-6)throw Error('floor clipped support no longer exact');
 }
 // A hidden inward return closes the positive embankment where its
 // ground bottom continues beneath the separately retained pavement.
 // Never imply a slope across the actual road lane or leave an open gap
 // under it. These are vertical, strictly INSIDE the original pavement.
 const UV1=UV.slice(),N1=N.slice(),Ex1=Ex.slice(),innerSkirts:Array<RoadbedMeshes['innerSkirts'][number]>=[];
 for(const q of skirts){
  const a={p:q.a.rise,uv:q.a.vary,x:q.p[0]},b={p:q.b.rise,uv:q.b.vary,x:q.p[1]},
   c={p:q.a.old,uv:q.a.vary,x:q.p[0]},d={p:q.b.old,uv:q.b.vary,x:q.p[1]};
  for(const s of [[b,a,c],[b,c,d]]){
   const ks=s.map(v=>key(v.p));if(new Set(ks).size!==3)continue;
   for(let j=0;j<3;j++){
    const [e,dir]=byPair(ks[j],ks[(j+1)%3]),w=newEdges.get(e)??{n:0,forward:0};
    w.n++;w.forward+=dir;newEdges.set(e,w);
    const q=s[j];Ex1.push(PN.length/3);PN.push(...q.p);UV1.push(...q.uv);
    N1.push(slots[3].array[0],slots[3].array[1],slots[3].array[2]);PC.push(q.x[0],0,0,0);
   }
   innerSkirts.push(Object.freeze({plan:s.map(x=>x.x),raised:s.map(x=>x.p)}));
  }
 }
 const exterior=new Set([...originalEdges].filter(([,n])=>n===1).map(([a])=>a));
 for(const plane of [oldEdges,newEdges])for(const [e,u]of plane)if(exterior.has(e)?u.n!==1:u.n!==2||u.forward!==0)throw Error('physical ground split or raised apron cracked at '+e);
 if([...exterior].some(e=>!oldEdges.has(e)||!newEdges.has(e))||PN.length/3>=65536||ret.length+innerSkirts.length>p.maxNewTriangles||maxSide>p.maxSideGradeMPerM||
   !still())return;
 const make=(p:number[],C:number[],uv:number[],n:number[],ex:number[])=>{
  const f=new BufferGeometry();
  f.setAttribute('position',new BufferAttribute(Float32Array.from(p),3));
  f.setAttribute('uv',new BufferAttribute(Float32Array.from(uv),2));
  f.setAttribute('normal',new BufferAttribute(Float32Array.from(n),3));
  f.setAttribute('mapleRoadbedChart',new BufferAttribute(Float32Array.from(C),4));
  f.setIndex(new BufferAttribute(Uint16Array.from(ex),1));
  f.computeBoundingBox();f.computeBoundingSphere();return f;
 };
 const neutral=make(P,NC,UV,N,Ex),raised=make(PN,PC,UV1,N1,Ex1);
 return Object.freeze({originalIndices:()=>E.slice(),neutral,raised,support:Object.freeze(ret),innerSkirts:Object.freeze(innerSkirts),
  metrics:Object.freeze({changedFaces:touched,additionalTriangles:ret.length+innerSkirts.length-touched.length,maxLift,maxSideGrade:maxSide,verifiedExteriorEdges:exterior.size,innerSkirtTriangles:innerSkirts.length}),
  still,dispose(){neutral.dispose();raised.dispose();}});
}

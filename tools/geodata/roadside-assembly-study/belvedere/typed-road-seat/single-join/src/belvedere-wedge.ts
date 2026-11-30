/** Single detached Belvedere #796 road join. Pure typed data and Three r187 geometry; no mount or renderer. */
import {BufferAttribute,BufferGeometry,Matrix4,Vector3,REVISION} from 'three';
import {need,exact,coords,capCross,decimal,wholePlan,exactArea,signedTwiceArea,type XZ} from './rational-clip.ts';

const ROAD_M=[7500,0,27500]as const;
const FLOOR_M=[3046.5154167193305,0,30013.492613549497]as const;
const LIFT=0.062, LEGACY_HALF_WIDTH=4.8, MAX_OVERLAP=0.000221;
const OLD_CAPS=[[12770,12773],[12774,12775]]as const;
const FIT_CAPS=[[37353,37355],[37359,37360]]as const;
const FIT_FACES=[4281,4283]as const;
const FIT_EXTENT=37410,FIT_INDEX=37362;
const PLANE_ID=866;
type XYZ=readonly [number,number,number];
type Triangle=readonly [XYZ,XYZ,XYZ];
type Plan={wedgeWorldXYZ:[XYZ,XYZ,XYZ];capsIntersectFraction:[number,number];uniqueMissingWedgeAreaM2:number;
 singleTerrainTriangle:number;authoredLiteralEndpointY:number[];virtualGroundPlusWearingLiftM:number;oldQuads:number[]};
export const pins={
 'SEAT-WEDGE-PLAN.json':'3711afaeb621f144683ee4366e41dc141717400203e31e34a89994511e629c46',
 'OCCUPANCY-INPUTS.json':'6537749d8dcf9c69d0358228636fd5068dd86609686510d57e5900f28a28bb68',
 'DETACHED-ONE-DRAW-PLAN.json':'dee371d7c2843adc836d6476df3abadcf0e15e0f816af9f3796663a5d8b67cab',
 'road-position.bin':'63a4d97c0b4fe9de43d833b85849c7674cbf19aa8ec27e3e1fc817171cf0f93a',
 '16-16-pos.bin':'1bdba10c24c96f0c75f3aeeb21df955d431f1a82199ba93461dec81c0e37ec6a',
 '16-16-idx.bin':'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa',
 'combined-position.bin':'8604cf5fc337d1c1fd7cb82c0e2d6f8168ae67de6262ecb2eda1624203d6238d',
 'combined-normal.bin':'50839165f261fea48f23e93ffc573bb3f655cf8680745d046353b8d21a7ac413',
 'combined-color.bin':'fad1dfa72f598421cbe3e4b8aa97ead8d4a984250655b43ee9c9d4f7d7b32bf2',
 'combined-roadSurface.bin':'d604d3a5d29a5e4f75d85a6ffada5b25b2e2136073c083d20d505cc3522f3b65',
 'combined-E.bin':'7247669e5782c19ac499d01abf2b4b2f45ab8d04f86ce2eb71e1de6f93aaf166',
 'nrn-796.bin':'6d2b7fdf3d72137586830da7311478ac8cf754bfb6a51ec3a12b1b802f9cb0aa',
}as const;
export type SignedInput=Readonly<Record<keyof typeof pins,Uint8Array>>;
const keys=Object.keys(pins)as (keyof typeof pins)[];
const sha=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
const xyz=(p:Float32Array,i:number):XYZ=>[p[3*i],p[3*i+1],p[3*i+2]];
const xz=(p:XYZ):XZ=>[p[0],p[2]];
const sub=(a:XYZ,b:XYZ):XYZ=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const add=(a:XYZ,b:XYZ):XYZ=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const eq=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.from(a).every((v,i)=>Object.is(v,b[i]));
const snap=(p:XYZ):XYZ=>[Math.fround(p[0]),Math.fround(p[1]),Math.fround(p[2])];
const d=(a:XZ,b:XZ)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
function phi(t:Triangle){
 const [a,b,c]=t,p=sub(b,a),q=sub(c,a);
 const det=p[0]*q[2]-p[2]*q[0];need(Number.isFinite(det)&&det!==0,'degenerate audited affine face');
 const coords=(x:number,z:number)=>{
  const u=((x-a[0])*q[2]-(z-a[2])*q[0])/det;
  const v=(p[0]*(z-a[2])-p[2]*(x-a[0]))/det;
  return [1-u-v,u,v]as const;
 };
 return {coords,gradient:[(p[1]*q[2]-p[2]*q[1])/det,(p[0]*q[1]-p[1]*q[0])/det]as const,
  y:(x:number,z:number)=>{const [,u,v]=coords(x,z);return a[1]+u*p[1]+v*q[1];}};
}
function nrnNode(b:Uint8Array){
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 need(b.length===35&&v.getUint16(0)===4&&v.getUint8(2)===11,'not exact paved historical NRN row');
 const i=3+8*2, raw=[v.getUint32(i),v.getUint32(i+4)]as const;
 need(eq(raw,[186880,125491]),'wrong original shared centerline node');
 // Literal same historical WGS84 tangent projection (src/sim/geo.ts).
 const a=6378137,e=6.69437999014e-3,r=Math.PI/180, lat=46.5,ang=lat*r,q=1-e*Math.sin(ang)**2;
 const A=a*r*Math.cos(ang)/Math.sqrt(q),B=a*(1-e)*r/q**1.5;
 const xz=[(raw[0]/100000-65-(-63.2))*A,(lat-(raw[1]/100000+45))*B]as const;
 return {ordinal:796,rawRecordByteOffset:21830,sourceVertex:2,raw,xz,flags:11,renderedKindSNORM8:64};
}
function geometry(P:Float32Array,N:Float32Array,C:Float32Array,S:Int8Array,E:Uint16Array){
 const g=new BufferGeometry();
 g.setAttribute('position',new BufferAttribute(P,3));g.setAttribute('normal',new BufferAttribute(N,3));
 g.setAttribute('color',new BufferAttribute(C,3));g.setAttribute('roadSurface',new BufferAttribute(S,2,true));
 g.setIndex(new BufferAttribute(E,1));g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}
function concatenate<T extends Float32Array|Uint16Array|Int8Array>(a:T,b:T):T{
 const K=a.constructor as {new(length:number):T};
 const out=new K(a.length+b.length);out.set(a,0);out.set(b,a.length);return out;
}
export async function prepareBelvedereWedge(input:SignedInput){
 need(REVISION==='187'&&new Uint8Array(new Uint16Array([1]).buffer)[0]===1,'unsupported Three/raster data ABI');
 need(Object.keys(input).length===keys.length&&keys.every(k=>input[k] instanceof Uint8Array),'incomplete exact road bank');
 // Snapshot everything before any await; fitting never mutates the signed bank.
 const raw=Object.fromEntries(keys.map(k=>[k,new Uint8Array(input[k])]))as Record<keyof typeof pins,Uint8Array<ArrayBuffer>>;
 await Promise.all(keys.map(async k=>need(await sha(raw[k])===pins[k],'wrong exact signed '+k)));
 const p=new Float32Array(raw['road-position.bin'].buffer),P=new Float32Array(raw['combined-position.bin'].buffer),
 N=new Float32Array(raw['combined-normal.bin'].buffer),C=new Float32Array(raw['combined-color.bin'].buffer),
 S=new Int8Array(raw['combined-roadSurface.bin'].buffer),E=new Uint16Array(raw['combined-E.bin'].buffer);
 const land=new Float32Array(raw['16-16-pos.bin'].buffer),le=new Uint16Array(raw['16-16-idx.bin'].buffer);
 const plan=JSON.parse(new TextDecoder().decode(raw['SEAT-WEDGE-PLAN.json']))as Plan;
 const sources=JSON.parse(new TextDecoder().decode(raw['OCCUPANCY-INPUTS.json']));
 need(sources.modelRoadOrdinal===796&&sources.oldRoadTile==='1,5'&&sources.groundRoles[0].id==='16-16'&&
  eq(sources.oldRoadMatrix,new Matrix4().makeTranslation(...ROAD_M).elements)&&
  eq(sources.groundRoles[0].matrix,new Matrix4().makeTranslation(...FLOOR_M).elements),'different signed road/tile matrix');
 need(p.length===37260*3&&P.length===FIT_EXTENT*3&&N.length===P.length&&C.length===P.length&&S.length===FIT_EXTENT*2&&E.length===FIT_INDEX&&
  land.length===12769*3&&le.length===75264&&[p,P,N,C,land].every(a=>a.every(Number.isFinite)),'different finite signed stock/fit ABI');
 need(eq(p,P.subarray(0,p.length))&&E.every((x,i)=>x===(i<12750?i:i<12900?37260+i-12750:i-102)),'changed previously accepted one-draw bank');
 need(eq(plan.oldQuads,[12768,12774])&&plan.singleTerrainTriangle===PLANE_ID&&plan.virtualGroundPlusWearingLiftM===LIFT,'wrong exact gap recipe');
 const cap=OLD_CAPS.map(k=>k.map(j=>xz(xyz(p,j)))as [XZ,XZ]);
 const intersect=capCross(exact(cap[0][0]),exact(cap[0][1]),exact(cap[1][0]),exact(cap[1][1]));
 const cp=coords(intersect.xy),t=[decimal(intersect.t),decimal(intersect.s)];
 const ideal=[intersect.xy,exact(cap[0][0]),exact(cap[1][0])]as const;
 need(t.every((a,i)=>Math.abs(a-plan.capsIntersectFraction[i])<3e-13)&&
  Math.abs(exactArea(ideal)-plan.uniqueMissingWedgeAreaM2)<3e-11,'different exact source cap intersection');
 const radius=cap.map(f=>d(cp,f[0]));
 need(radius.every(x=>x>4.798&&x<=LEGACY_HALF_WIDTH),'extension outside original modeled half-width');
 const source=nrnNode(raw['nrn-796.bin']);
 const sourceTipError=d(source.xz,[cp[0]+ROAD_M[0],cp[1]+ROAD_M[2]]);
 const midpointErrors=cap.map(f=>d(source.xz,[ROAD_M[0]+(f[0][0]+f[1][0])/2,ROAD_M[2]+(f[0][1]+f[1][1])/2]));
 need(sourceTipError<0.001&&midpointErrors.every(x=>x<0.0001),
  'cap lines do not represent the same historical packed node');
 const fids=Array.from(le.subarray(PLANE_ID*3,PLANE_ID*3+3));
 need(eq(fids,[436,549,437]),'original N112 floor facet missing');
 const floor=fids.map(j=>sub(add(xyz(land,j),FLOOR_M),ROAD_M))as unknown as Triangle;
 const landPlane=phi(floor);
 const answer=[cp,cap[0][0],cap[1][0]].map(q=>[q[0],landPlane.y(...q)+LIFT,q[1]]as const);
 need(answer.every((v,i)=>sub(add(v,ROAD_M),plan.wedgeWorldXYZ[i]).every((x)=>Math.abs(x)<3e-10)),'different exact original N112 +.062m seat');
 const full=answer.map(snap);
 const donorColor=xyz(C,FIT_CAPS[0][0]);
 const seam=FIT_CAPS.map(([a,b],i)=>{
  const face=FIT_FACES[i],rows=Array.from(E.subarray(face*3,face*3+3));
  const expected=i===0?[37353,37354,37355]:[37359,37360,37361];
  need(eq(rows,expected)&&rows.includes(a)&&rows.includes(b),'fitted cap triangle not linked');
  const v=xyz(P,a),w=xyz(P,b);
  need(eq(xz(v),cap[i][0])&&eq(xz(w),cap[i][1])&&eq(v,full[i+1])&&v[1]===plan.authoredLiteralEndpointY[i],
   'shared original rail endpoint or fitted Y not exact');
  need(rows.every(k=>S[2*k+1]===64&&eq(xyz(C,k),donorColor))&&S[2*a]===127&&S[2*b]===-127&&Math.round(127*(1-2*t[i]))===0,
   'historical paved stock color or normalized lateral role differs');
  const vertices=rows.map(j=>xyz(P,j))as unknown as Triangle,plane=phi(vertices);
  const seamTipY=lerp(v[1],w[1],t[i]);need(Math.abs(full[0][1]-seamTipY)<1e-6,'wedge endpoint not tangent to accepted fitted seat');
  return {face,rows,cap:[a,b],upv:plane.gradient,range:full.map(q=>q[1]-plane.y(q[0],q[2])),
   originalCapXYZ:[add(xyz(p,OLD_CAPS[i][0]),ROAD_M),add(xyz(p,OLD_CAPS[i][1]),ROAD_M)],
   fittedCapXYZ:[add(v,ROAD_M),add(w,ROAD_M)],fitFaceWorldXYZ:vertices.map(q=>add(q,ROAD_M)),tipDisagreementM:full[0][1]-seamTipY};
 });
 const wedgePlane=phi(full as unknown as Triangle);
 const tilt=seam.map(o=>d(wedgePlane.gradient,o.upv));
 need(seam.every(q=>q.range.every(x=>Math.abs(x)<1e-6))&&tilt.every(x=>x<5e-7),'larger than admitted continuous fitted-side affine error');
 const support=full.map(q=>({weights:landPlane.coords(q[0],q[2]),liftM:q[1]-landPlane.y(q[0],q[2])}));
 need(support.every(q=>q.weights.every(x=>x>0.007)&&Math.abs(q.liftM-LIFT)<1e-6)&&
  full.every(q=>d(cp,xz(q))<=LEGACY_HALF_WIDTH),'not completely inside signed floor or 4.8m radius');
 need([full[1],full[2]].every(q=>d(xz(full[0]),xz(q))<=LEGACY_HALF_WIDTH),'rounded top exceeds old 4.8m node radius');
 const stored=full.map(q=>exact(xz(q)));
 need(signedTwiceArea(stored).n>0n&&Math.abs(exactArea(stored)-1.3816194497048855)<1e-11,'unexpected signed rounded contour or orientation');
 const idealOld=wholePlan(ideal,p),idealFitted=wholePlan(ideal,P,E),storedOld=wholePlan(stored,p),storedFitted=wholePlan(stored,P,E);
 need(idealOld.areaM2===0&&idealFitted.areaM2===0,'positive area overlap in exact ideal plan');
 for(const [r,id] of [[storedOld,4257],[storedFitted,4281]]as const)
  need(r.intersections.length===1&&r.intersections[0].triangle===id&&r.areaM2>0&&r.areaM2<MAX_OVERLAP&&Math.abs(r.areaM2-0.000220842307595)<3e-12,
   'overlap beyond exact representation peer and area');
 // Swap B/A to positive world-Y winding. Natural one-sided top, no skirt.
 const [a,b,c]=[full[0],full[2],full[1]],flat=[...a,...b,...c];
 const n=new Vector3().fromArray(sub(b,a)).cross(new Vector3().fromArray(sub(c,a))).normalize();
 need(n.y>.9998&&n.toArray().every(Number.isFinite),'invalid visible top or back-facing wedge');
 const railsN=[xyz(N,FIT_CAPS[1][0]),xyz(N,FIT_CAPS[0][0])]as const;
 const normalDistance=railsN.map(q=>new Vector3().fromArray(q).distanceTo(n));
 need(normalDistance.every(x=>x<1e-6),'original fitted rail normal does not match new planar top');
 const wp=new Float32Array(flat),wn=new Float32Array([...n.toArray(),...railsN[0],...railsN[1]]),
 wc=new Float32Array([...donorColor,...donorColor,...donorColor]),ws=new Int8Array([0,64,127,64,127,64]),we=new Uint16Array([0,1,2]);
 const payload={position:wp,normal:wn,color:wc,roadSurface:ws,index:we};
 const report={scope:'Detached signed one-triangle virtual road cap join, no mount, survey, image, or native approval.',source,
  oldQuads:plan.oldQuads,oldCapIntersections:t,centerlineNodeToFrozenCapIntersectionM:sourceTipError,
  centerlineNodeToBothF32CapMidpointsM:midpointErrors,
  virtualRoadOwner:'1,5',worldFromLocal:new Matrix4().makeTranslation(...ROAD_M).toArray(),
  floor:{owner:'16-16 N112',face:PLANE_ID,indices:fids,worldXYZ:floor.map(q=>add(q,ROAD_M)),affineLiftNominalM:LIFT,actualWedgeVertexSupport:support},
  before:{oldWholeFaceCount:p.length/9,fittedWholeFaceCount:E.length/3,pivotWorldXZ:[cp[0]+ROAD_M[0],cp[1]+ROAD_M[2]],connections:seam,wedgeFaces:0},
  after:{newWedgeFaces:1,upwardNormalF32:[...wn.subarray(0,3)],xyz32Storage:[a,b,c],worldXYZ:[a,b,c].map(q=>add(q,ROAD_M)),
   lateralRadiiM:radius,roundedRadiiM:[b,c].map(q=>d(xz(a),xz(q))),legacyRailNormalRowOrder:[37359,37353],
   legacyRailNormalDeltaToNewPlane:normalDistance,idealWorldXYZ:answer.map(q=>add(q,ROAD_M)),idealPlanAreaM2:exactArea(ideal),roundedPlanAreaM2:exactArea(stored),
   gradient:wedgePlane.gradient,previousPeerGradientError:tilt,
   idealOld,idealFitted,storedOld,storedFitted,representationAreaBudgetM2:MAX_OVERLAP,
   roadSurfaceSNORM8:[...ws],stockLinearColorF32:donorColor,
   appendIndices:[FIT_EXTENT,FIT_EXTENT+1,FIT_EXTENT+2],preservedPrefix:{vertices:FIT_EXTENT,indices:FIT_INDEX},
   standaloneIndices:[...we],fittedCandidateResult:{vertices:FIT_EXTENT+3,indices:FIT_INDEX+3}},
 };
 // The fitted input, its EBO and all draw/collision code remain unchanged.
 const combined=()=>{
  const out=concatenate(E,new Uint16Array([FIT_EXTENT,FIT_EXTENT+1,FIT_EXTENT+2]));
  need(eq(out.subarray(0,FIT_INDEX),E),'previous fitted EBO prefix not exact');
  return geometry(concatenate(P,wp),concatenate(N,wn),concatenate(C,wc),concatenate(S,ws),out);
 };
 return {report,model:new Matrix4().makeTranslation(...ROAD_M),combined,
  standalone:()=>geometry(wp.slice(),wn.slice(),wc.slice(),ws.slice(),we.slice()), payload:()=>({
   position:wp.slice(),normal:wn.slice(),color:wc.slice(),roadSurface:ws.slice(),index:we.slice(),
  })};
}

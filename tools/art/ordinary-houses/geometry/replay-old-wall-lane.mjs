/** An actual original AEB wall-position replay, not a current property lookup. */
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {ordinaryFacadePlan} from '../facade-plan.ts';
import {ordinaryWallMesh} from './wall-mesh.ts';
const d=process.argv[2],records=JSON.parse(read(join(d,'ROWS.json')));
const H=b=>createHash('sha256').update(b).digest('hex');
const p=read(join(d,'old.position')),r=read(join(d,'old.topFlag'));
const k='c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf';
assert.equal(H(p),k);assert.equal(H(r),records.oldLanes.topFlag.sha);
assert.equal(records.emitted,28686);assert.equal(records.featureCount,528);assert.equal(p.length,28686*12);
const pos=i=>[0,1,2].map(a=>p.readFloatLE(i*12+a*4)),same=(a,b)=>a.every((q,i)=>Object.is(q,b[i]));
const sameXZ=(a,b)=>a[0]===b[0]&&a[2]===b[2];
const total={eligibleStockRows:0,modeledRows:0,modeledWalls:0,stockWallTriangles:0,modelWallTriangles:0,
 allOriginalRoofTrianglesInModeledRows:0,windows:0,maxProjectedAreaError:0,maxNewFrontProtrusionM:0};
const samples=[],details=[];
for(const row of records.rows){
 const {id,range,flags,rawPlan}=row,n=rawPlan.length;
 if(!flags||flags.ringCount!==1||flags.facade!==0||n<4||n>8||row.stock<3.25||row.stock>10.75||
  Object.entries(flags).some(([key,v])=>typeof v==='boolean'&&v)||row.home||row.farm||row.observed||row.namedStation||id===236)continue;
 const first=range[0],cap=first+n*6;
 if(cap>=range[1]||!(cap%3===0&&range[1]%3===0))continue;
 const layout=[];
 for(let j=0;j<n;j++){
  const i=first+6*j,L=pos(i),A=pos(i+1),B=pos(i+2),R=pos(i+5);
  if(!same(L,pos(i+3))||!same(B,pos(i+4))||!sameXZ(L,A)||!sameXZ(R,B)||A[1]<=L[1]||B[1]<=R[1]||
    [0,1,2,3,4,5].some(j=>r.readFloatLE((i+j)*4)!==0))break;
  layout.push([L,A,B,R]);
 }
 if(layout.length!==n||!layout.every(([L],i)=>sameXZ(L,layout[(i+n-1)%n][3])))continue;
 if(Array.from({length:range[1]-cap},(_,i)=>r.readFloatLE((cap+i)*4)).some(x=>x!==1))continue;
 const area=layout.reduce((a,[L,,,R])=>a+(L[0]*R[2]-L[2]*R[0]),0)*.5;
 if(Math.abs(area)<45||Math.abs(area)>235)continue;
 let orgError=0;
 for(const [[L],i]of layout.map((w,i)=>[w,i])){
  orgError=Math.max(orgError,Math.hypot(L[0]+records.aebCPUAnchor[0]-rawPlan[i][0],L[2]+records.aebCPUAnchor[2]-rawPlan[i][1]));
 }
 if(orgError>.0002)continue;
 total.eligibleStockRows++;
 let local=[];
 for(const [[L,A,B,R],j]of layout.map((w,j)=>[w,j])){
  const w=Math.hypot(R[0]-L[0],R[2]-L[2]),h=Math.min(A[1],B[1])-Math.max(L[1],R[1]);
  // No door without a separately verified source-road frontage.
  const plan=ordinaryFacadePlan({widthM:w,eaveM:h,key:Math.imul(6467+id,35071)^j});
  if(!plan?.openings.length)continue;
  const out=ordinaryWallMesh({wall:{leftXZ:[L[0],L[2]],rightXZ:[R[0],R[2]],toeL:L[1],toeR:R[1],eaveL:A[1],eaveR:B[1],outward:Math.sign(area)},
   openings:plan.openings});
  if(!out)continue;
  const toWorld=a=>[a[0]+records.aebCPUAnchor[0],a[1],a[2]+records.aebCPUAnchor[2]];
  details.push({id:id+':'+j,owner:id,corners:[L,A,B,R].map(toWorld),out:out.unitOutward,
    triangles:out.triangles,representativeOpeningM:plan.openings.reduce((n,q)=>n+(q.top-q.bottom),0)/plan.openings.length});
  const [x,,z]=out.unitOutward;
  let above=0;
  for(const {position:a}of out.roles)for(let i=0;i<a.length;i+=3){
   const s=x*(a[i]-L[0])+z*(a[i+2]-L[2]);above=Math.max(above,s);
  }
  assert(above<.00022);
  total.maxNewFrontProtrusionM=Math.max(total.maxNewFrontProtrusionM,above);
  total.maxProjectedAreaError=Math.max(total.maxProjectedAreaError,Math.abs(out.originalAreaM2-out.outerAreaM2-out.apertureAreaM2));
  local.push({j,nativeSpan:[first+6*j,first+6*j+6],openings:plan.openings.length,areaM2:out.originalAreaM2,triangles:out.triangles});
 }
 if(!local.length)continue;total.modeledRows++;
 if(samples.length<4)samples.push({ordinal:id,wholeOriginalRoof:[cap,range[1]],walls:local});
 total.modeledWalls+=local.length;total.stockWallTriangles+=2*local.length;
 total.modelWallTriangles+=local.reduce((n,a)=>n+a.triangles,0);total.windows+=local.reduce((n,a)=>n+a.openings,0);
 total.allOriginalRoofTrianglesInModeledRows+=(range[1]-cap)/3;
}
assert(total.modeledRows>=25&&total.modeledWalls>100&&total.windows>120);
console.log(JSON.stringify({scope:'Typed CPU wall and recessed glazing replay against original rendered-position atlas ranges; no shader, registration, photographed material, gameplay or release.',stamp:k,
 actualStockWholeRows:528,total,samples,...(process.argv.includes('--details')?{details}:{})},null,2));

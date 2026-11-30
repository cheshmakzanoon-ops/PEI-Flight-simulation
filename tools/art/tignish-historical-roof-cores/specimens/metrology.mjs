import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {makeTignishHistoricalRoofCore,TIGNISH_HISTORICAL_CORE_ORDINALS} from './historical-roof-core.ts';
const old=JSON.parse(readFileSync('CORE-SUPPORT.json','utf8'));
const rows=TIGNISH_HISTORICAL_CORE_ORDINALS.map(i=>{
 const m=makeTignishHistoricalRoofCore(i),[g,s,t]=m.profile.coefficients;
 const b=m.profile.cells.map(x=>x*.5);
 const areas=[];let max=0,normErr=0;
 for(const [j,o]of m.parts.entries()){
  const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,v=o.geometry.index;
  let sum=0;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i),t0=g*x-Math.max(0,-z)*s-Math.max(0,z)*t;
   max=Math.max(max,Math.abs(y-t0));
  }
  for(let i=0;i<v.count;i+=3){
   const [a,b,c]=Array.from({length:3},(_,j)=>new Vector3().fromBufferAttribute(p,v.getX(i+j)));
   const n1=b.sub(a).cross(c.sub(a));
   sum+=n1.y*.5;const delta=n1.normalize().distanceTo(new Vector3().fromBufferAttribute(n,0));
   normErr=Math.max(normErr,delta);
  }
  areas.push(sum);
 }
 assert.equal(areas[0]+areas[1],old.rows[i].chartAreaM2);
 assert(max<2e-7&&normErr<1e-7);
 m.dispose();
 return {ordinal:i,originalLocalCellBounds:m.profile.cells,openAnalyticPlanes:2,
  vertices:8,triangles:4,localDimensionsM:[b[1]-b[0],-b[2],b[3]],
  chartAreaM2:areas[0]+areas[1],dropDegrees:[s,t].map(x=>Math.atan(x)*180/Math.PI),
  ownModeledRidgeRiseAboveOuterCutsM:[-b[2]*s,b[3]*t],float32MaxYQuantizationM:max,
  normalMaxUnitVectorError:normErr,worldPlacement:false,absoluteDatum:false};
});
console.log(JSON.stringify({scope:'CPU exact typed source metrology, no same-scene comparison, placement or optics',rows},null,2));

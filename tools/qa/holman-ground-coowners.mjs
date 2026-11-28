import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const OWNERS=['roads','parking','peer-building','walk'];
const VIEWS=['west','south','north','east','all'];
const P90=.45, MEDIAN=.22;
const REGISTRY='857664856ca9563743b5843add99f9773e8c3d0b9df692cf85d9f3c444316a9c';
const q=(samples,f)=>{
 const ordered=[...samples].sort((a,b)=>a-b),j=f*(ordered.length-1),i=Math.floor(j);
 const a=ordered[i], b=ordered[Math.min(i+1,ordered.length-1)];
 if(j===i||a===b)return a;
 if(!Number.isFinite(a))return a;
 if(!Number.isFinite(b))return b;
 return a+(j-i)*(b-a);
};

/**
 * This is an optimistic necessary condition, not a terrain model or fit.
 * Every cell can independently move anywhere in its permitted interval.
 * A multiply protected cell can move only if all listed owners move, and
 * is limited by the strictest cap. P90 and median are separate minimizations.
 */
export function footprintBound(rows,limits,freeLimit=Infinity){
 const caps=rows.map(r=>r.owners.length?Math.min(...r.owners.map(o=>limits[o]??0)):freeLimit);
 const distances=rows.map((r,i)=>Math.max(0,Math.abs(r.error)-caps[i]));
 const medianLow=q(rows.map((r,i)=>r.error-caps[i]),.5);
 const medianHigh=q(rows.map((r,i)=>r.error+caps[i]),.5);
 return {points:rows.length,immutable:caps.filter(x=>x===0).length,
  bestAbsP90M:q(distances,.9), bestPossibleAbsSignedMedianM:Math.max(0,medianLow,-medianHigh)};
}
export function necessary(v){return v.bestAbsP90M<=P90&&v.bestPossibleAbsSignedMedianM<=MEDIAN;}
const bySide=(rows,limits,freeLimit)=>Object.fromEntries(VIEWS.map(k=>
 [k,footprintBound(rows.filter(r=>k==='all'||r.side===k),limits,freeLimit)]));
const passes=sides=>Object.values(sides).every(necessary);
function lowestOptimisticCap(rows,enabled,freeCoMove){
 const at=x=>footprintBound(rows,Object.fromEntries(enabled.map(o=>[o,x])),freeCoMove?x:Infinity);
 if(necessary(at(0)))return 0;
 if(!necessary(at(2)))return null;
 let l=0,h=2;
 // Keep a passing upper bracket, to better than one micrometre.
 for(let i=0;i<32;i++){const m=(l+h)/2;if(necessary(at(m)))h=m;else l=m;}
 return h;
}
export function fromReserved(raw){
 const data=JSON.parse(raw);
 assert.equal(createHash('sha256').update(raw).digest('hex'),REGISTRY,'Unexpected receiver/source/mask change');
 assert.deepEqual(data.fields,['side','easting','northing','stockGameVisualHeight','surveyBareEarthHeight','protectedAtCenter','protectedAcross1mCell']);
 assert.equal(data.legacyVisualLiftM,.12);
 assert.equal(data.rows.length,66);
 const unique=new Set();
 return data.rows.map(([side,x,z,height,survey,centre,owners])=>{
  assert(VIEWS.slice(0,4).includes(side)&&[x,z,height,survey].every(Number.isFinite));
  const id=x+':'+z;assert(!unique.has(id));unique.add(id);
  assert(Array.isArray(centre)&&Array.isArray(owners)&&new Set(owners).size===owners.length&&
   centre.every(x=>owners.includes(x))&&owners.every(x=>OWNERS.includes(x)));
  return {side,error:height-data.legacyVisualLiftM-survey,owners};
 });
}
export function analyze(rows){
 const cases=[];
 for(let k=0;k<(1<<OWNERS.length);k++){
  const enabled=OWNERS.filter((_,i)=>k&(1<<i)),sides=bySide(rows,Object.fromEntries(enabled.map(o=>[o,Infinity])),Infinity);
  cases.push({enabled,sides,passesNecessaryCondition:passes(sides)});
 }
 const viable=cases.filter(r=>r.passesNecessaryCondition);
 const minimal=viable.filter(r=>!viable.some(x=>x.enabled.length<r.enabled.length&&x.enabled.every(a=>r.enabled.includes(a)))).map(r=>{
  const [a,b]=[true,false].map(freeCoMove=>Object.fromEntries(VIEWS.map(side=>
   [side,lowestOptimisticCap(rows.filter(x=>x.side===side||side==='all'),r.enabled,freeCoMove)])));
  return {enabled:r.enabled,oneBoundForAllMovableM:a,unlimitedUnprotectedMovementM:b};
 });
 const scoped300mm=bySide(rows,{roads:.3,parking:.3},.3);
 return {method:'Optimistic independent cell intervals against original 1m protected footprint; individual P90 and signed median minima need not be jointly attainable.',
  units:'metres',inputSHA256:REGISTRY,thresholds:{absoluteP90M:P90,absoluteSignedMedianM:MEDIAN},cases,minimal,
  example300mm:{sides:scoped300mm,passesNecessaryCondition:passes(scoped300mm)},
  mountDecision:'HOLD: true grade fit, cross slopes, road/parking transitions and independent native review are not tested'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const data=readFileSync(new URL('./data/holman-ground/reserved-controls.json',import.meta.url));
 console.log(JSON.stringify(analyze(fromReserved(data)),null,2));
}

#!/usr/bin/env node
// No renderer, network, geometry mutation or new flight. Conservative source-bound veto.
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const [root, oldPath, facesPath, lockPath] = process.argv.slice(2);
if (process.argv.length!==6) throw Error('usage: node conservative-souris-front-range.mjs player old-live.json exact-old-faces.json PROSPECTIVE.md');
const body=p=>readFileSync(p);
const json=p=>JSON.parse(body(p));
const sha=p=>createHash('sha256').update(body(p)).digest('hex');
const url=p=>pathToFileURL(resolve(root,p));
const original=json(oldPath), faces=json(facesPath), locked=body(lockPath).toString();
const flight=await import(url('src/sim/flight.ts'));
const {SITES}=await import(url('src/sim/places.ts'));
const source=body(join(root,'src/main.ts')).toString();
const shader=body(join(root,'src/render/town-wall-optics.ts')).toString();
const limit=Number(shader.match(/export const TOWN_WALL_MAX_DISTANCE=(\d+);/)?.[1]);
assert.equal(limit,255);
assert(locked.includes('at 26 s and 28 s, overshoot')&&locked.includes('0.16 s')&&locked.includes('56 fully signed'));
assert(source.includes('eye.copy(aircraft.root.position).addScaledVector(forward,-distance);eye.y+=far?11:4.2;'));
assert(source.includes('const distance=(far?37:16.8)*Math.max(1,1.05/camera.aspect);'));
assert(source.includes('eye.y=Math.max(eye.y,world.groundHeight(eye.x,eye.z)+.58);'));
assert(source.includes('if(snap||view===1){camera.position.copy(eye);aim.copy(tgt);}'));
assert(source.includes('camera.position.lerp(eye,1-Math.exp(-delta*7))'));
assert(source.includes('if(ui.mode!==oldMode){snap=true;oldMode=ui.mode;}'));
assert(source.includes('const delta=Math.min(.10,Math.max(0,(now-last)*.001))'));
assert(source.includes('aircraft.root.position.set(f.x,f.y,f.z)'));
assert(source.includes('forward.set(Math.sin(f.heading),0,-Math.cos(f.heading))'));
assert(source.includes('step(f,u,sceneSurface);acc-=FIXED_STEP'));
assert.equal(original.route,'souris-waterfront-pass');assert.equal(faces.browser,true);
const site=SITES.find(s=>s.id===original.route);
assert(site&&site.height===98&&site.heading===352.2);
assert.equal(flight.FIXED_STEP,1/90);
function bbox(a) {return [0,1,2].map(i=>[Math.min(...a.map(v=>v[i])),Math.max(...a.map(v=>v[i]))]);}
const water=()=>({height:-.055,land:false,runway:false});
// Confirm the offshore spawn/contact assumption against all 3 original native states.
// Future contact is not needed for the veto: airspeed stays >47 and a collision stops at
// that tick, preserving x,z and raising y, never placing the camera closer horizontally/lower.
const f=flight.spawn(site,water);
const chaseTarget=f=>[f.x-16.8*Math.sin(f.heading),f.y+4.2,f.z+16.8*Math.cos(f.heading)];
const eyeTargets=[chaseTarget(f)], states=[{...f}];
const ticks=t=>Math.min(3e3,Math.ceil(t/flight.FIXED_STEP));
let maxSpeed=0, minSpeed=Infinity, maxTranslation=0;
for(let i=1;i<=ticks(28.16);i++){
 const before=states[i-1];
 flight.step(f,flight.neutral,water);
 assert.equal(f.status,'flying'); assert(f.speed>47);
 const translation=Math.hypot(f.x-before.x,f.y-before.y,f.z-before.z)/flight.FIXED_STEP;
 minSpeed=Math.min(minSpeed,f.speed);maxSpeed=Math.max(maxSpeed,f.speed);maxTranslation=Math.max(maxTranslation,translation);
 eyeTargets.push(chaseTarget(f)); states.push({...f});
}
const tol=2e-7;
assert.equal(original.frames.length,3);
const corroboration=original.frames.map(p=>{
 assert.equal(p.route,site.id); assert(p.seal.match);
 const i=Math.round(p.f.time/flight.FIXED_STEP);
 const fixed=states[i], checked=Object.keys(fixed);
 const error={};
 for(const k of checked){
  if(typeof fixed[k]==='number'){error[k]=Math.abs(p.f[k]-fixed[k]);assert(error[k]<tol);}
  else assert.equal(p.f[k],fixed[k]);
 }
 const cb=bbox(eyeTargets.slice(0,i+1));
 // The stock terrain camera clamp only *raises* Y. It is still within the unclamped
 // upper range in all three actual prior checkpoints; the veto does not need that.
 const inHull=p.camera.every((c,i)=>c>=cb[i][0]-tol&&c<=cb[i][1]+tol);
 assert(inHull);
 return {t:p.f.time,i,aircraft:[p.f.x,p.f.y,p.f.z],actualEye:p.camera,
  numericalFlightMaximumMOrRadians:Math.max(...Object.values(error)), eyeInSourceAABB:inHull};
});
assert.deepEqual(faces.rows.map(row=>row.ordinal),[28,39,82,123]);
const rawBbox=faces.rows.map(row=>{
 const originalQ=original.frames[2];
 assert.equal(row.tile,originalQ.tile);
 assert.equal(row.expectedVertexCount,13953);
 assert.deepEqual(row.attributes,originalQ.seal.attributes);
 assert.deepEqual(row.world,originalQ.sourceWorld);
 return {ordinal:row.ordinal,triangles:row.walls.length, bounds:bbox(row.walls.flatMap(tri=>tri.world))};
});
const allowance=.1; // explicit conservative total per-axis source/GL world-word reserve, applied against veto
const until=[26,28].map(begin=>{
 const end=begin+.16, maxTick=ticks(end);
 const eb=bbox(eyeTargets.slice(0,maxTick+1));
 assert(rawBbox.every(r=>r.bounds[1][1]<eb[1][0]-allowance));
 const worlds=rawBbox.map(({ordinal,triangles,bounds})=>{
  const separations=bounds.map(([lo,hi],i)=>Math.max(0,eb[i][0]-hi-allowance, i===1?0:lo-eb[i][1]-allowance));
  const rangeLowerBound=Math.hypot(...separations);
  return {ordinal,triangles,stockWorldBounds:bounds,minimumComponentSeparationM:separations,
    minimumPossibleSlantM:rangeLowerBound,definitelyIneligible:rangeLowerBound>=limit};
 });
 return {interval:[begin,end],maxTick,endpointExtraSeconds:states[maxTick].time-end,
   unclampedChaseTargetsAABB:eb, maxPossiblyEligible:worlds.filter(w=>!w.definitelyIneligible).length,
   bounds:worlds};
});
assert(until[0].maxPossiblyEligible<2);
console.log(JSON.stringify({
 status:'HOLD before renderer: fewer than two possible named walls in the first mandatory interval',
 method:'Ordinary neutral fixed-step replay, anchored at three actual old-browser checkpoints; convex camera interpolation or exact snap, rectangular lower bound to every original triangle, over cover of all ticks from departure through each interval. Ground clamps only raise eye Y; a hypothetical contact at >47 m/s stops and cannot improve X/Z. One over-rounded source tick; conservative independent .1m relative-coordinate reserve per axis. Lower bound does not imply the remaining original wall actually renders.',
 sourceFiles:Object.fromEntries(['src/main.ts','src/sim/flight.ts','src/sim/geo.ts','src/sim/places.ts','src/render/town-wall-optics.ts'].map(n=>[n,sha(join(root,n))])),
 input:{originalNative:sha(oldPath),originalSignedFaces:sha(facesPath),unchangedProspective:sha(lockPath)},
 site:site.id,cutoffM:limit,clearanceReservePerAxisM:allowance,nominalSpeedMps:[minSpeed,maxSpeed],sampledMax3DTranslationMps:maxTranslation,corroboration,until,
 policy:'First interval alone is sufficient. No optical render, no scene edits, no roof or alternate time/asset/radius claims.'
},null,2));

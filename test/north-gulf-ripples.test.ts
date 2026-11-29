import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {project} from '../src/sim/geo.ts';
import {NORTH_GULF_RIPPLE_WINDOWS as gulf,ORIGINAL_OPEN_WATER_WINDOWS as initial,
 OPEN_WATER_WINDOWS,openWaterRippleEnvelope} from '../src/render/open-water-ripples.ts';

test('Northern extensions preserve original offshore circles and legacy sites',()=>{
 assert.deepEqual(initial,[[-63.7496421,46.1984107,1050,2200],[-64.146,46.3968,850,1900],
  [-63.50608,46.546,840,1850],[-62.451,46.140,900,2000]]);
 assert.deepEqual(gulf,[[-63.999,47.0484,920,1720],[-63.0732,46.42585,470,1050]]);
 assert.deepEqual(OPEN_WATER_WINDOWS,[...initial,...gulf]);
 for(const [i,own]of OPEN_WATER_WINDOWS.entries()){
  const c=project(own[0],own[1]);
  assert.equal(openWaterRippleEnvelope(c.x,c.z),1);
  for(const other of OPEN_WATER_WINDOWS.slice(i+1)){
   const k=project(other[0],other[1]);
   assert.ok(Math.hypot(c.x-k.x,c.z-k.z)>own[3]+other[3]+2*78);
  }
 }
});

test('Globe-envelope controls remain untouched at existing protected land/lake sites',()=>{
 for(const q of [[-63.075,46.4138],[-63.0674,46.4065],[-62.02144468,46.42678075],[-63.124,46.232]]as const){
  const p=project(...q);assert.equal(openWaterRippleEnvelope(p.x,p.z),0);
 }
});

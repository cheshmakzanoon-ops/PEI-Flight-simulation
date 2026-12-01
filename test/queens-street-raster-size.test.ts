import {test} from 'node:test';
import assert from 'node:assert/strict';
import {highDensityStreetSize,streetNativeBox} from '../src/render/queens-harbour-walls/street-raster-size.ts';
test('preserves the exact old physical raster without needing a window',()=>{
 assert.deepEqual(streetNativeBox(1,1200,760),[1200,760]);
 assert.equal(streetNativeBox(1,1200,761),undefined);
 assert.equal(streetNativeBox(1,1800,1140),undefined);
});
test('only the shipping logical dimensions under the specified high-density cap may admit new receivers',()=>{
 const known=[1.5,1800,1140,2,1200,760] as const;
 assert.deepEqual(highDensityStreetSize(...known),[1800,1140]);
 for(let i=0;i<known.length;i++){
  const d=[...known];d[i]=0;
  assert.equal(highDensityStreetSize(...(d as [number,number,number,number,number,number])),undefined);
 }
 assert.equal(highDensityStreetSize(2,2400,1520,2,1200,760),undefined);
});

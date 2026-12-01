import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyStreetRaster,type DesktopRaster} from '../src/render/queens-harbour-walls/desktop-raster.ts';
const old:DesktopRaster={css:[1200,760],buffer:[1200,760],viewport:[0,0,1200,760],deviceScale:1,rendererScale:1,
 defaultRead:true,defaultDraw:true,depthBits:24,alphaBits:8,samples:4};
const prospective:DesktopRaster={...old,buffer:[1800,1140],viewport:[0,0,1800,1140],deviceScale:2,rendererScale:1.5};
test('exact shipped and one separate standard Retina candidate have one camera aspect and distinct physical rasters',()=>{
 assert.equal(classifyStreetRaster(old),'released-1x');
 assert.equal(classifyStreetRaster(prospective),'prospect-retina');
 assert.equal(classifyStreetRaster({...prospective,buffer:old.buffer}),'stock');
 assert.equal(classifyStreetRaster({...prospective,samples:0}),'stock');
 assert.equal(classifyStreetRaster({...prospective,viewport:[1,0,1800,1140]}),'stock');
 assert.equal(classifyStreetRaster({...prospective,defaultDraw:false}),'stock');
});

import assert from 'node:assert/strict';
import {test} from 'node:test';
import {pathToFileURL} from 'node:url';
import {MeshStandardMaterial,ShaderLib} from 'three';
import {cityPavementVariant} from './pavement-finish.ts';
const repo=decodeURIComponent(new URL('../../../../',import.meta.url).pathname).replace(/\/$/, '');
assert(repo);
const {addRoadSurface}=await import(pathToFileURL(repo+'/src/render/road-surface.ts').href);
const material=(pavers,texture=true)=>{
 const m=new MeshStandardMaterial(),sh={uniforms:{},vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader};
 addRoadSurface(m,undefined,texture?{uniforms:{roadPaveA:{value:null},roadPaveB:{value:null},roadPaveBlend:{value:0}}}:undefined,undefined,pavers);
 m.onBeforeCompile(sh);
 return sh;
};
test('patches the actual Three standard paved shader without changing native vertex or alpha logic',()=>{
 const stock=material(false);
 const x=cityPavementVariant(stock.fragmentShader,{artisticPavers:false});
 assert.ok(x);
 assert.equal(stock.fragmentShader.includes('citySurfaceGain'),false);
 for(const k of ['#include <alphatest_fragment>','#include <alphahash_fragment>','#include <normal_fragment_begin>','#include <lights_fragment_end>','#include <opaque_fragment>'])assert.equal(stock.fragmentShader.split(k).length,x.split(k).length);
 assert.ok(x.indexOf('float roadNoise(')<x.indexOf('float citySealedArea('));
 assert.ok(x.indexOf('newer*exp(')<x.indexOf('vec4 city=cityAsphalt('));
 assert.ok(x.includes('vRoadSurface,px,edgePx,0.'));
 assert.ok(x.includes('rw.y<.22||rw.y>=.76'));
 assert.ok(x.includes("abs(rw.y-(84./127.))<.001"));
 assert.ok(x.includes('if(citySurfaceGain<=0.'));
});
test('known paver owners are explicitly protected; future side shader fails closed',()=>{
 const stock=material(true);
 assert.ok(cityPavementVariant(stock.fragmentShader,{artisticPavers:true}).includes('vRoadSurface,px,edgePx,victoriaBlend'));
 assert.equal(cityPavementVariant(material(false).fragmentShader,{artisticPavers:true}),undefined);
 assert.equal(cityPavementVariant(stock.fragmentShader,{artisticPavers:true,authoredAsphaltPilot:true}),undefined);
 assert.equal(cityPavementVariant(stock.fragmentShader+'void main() {',{artisticPavers:true}),undefined);
 assert.equal(cityPavementVariant(material(false,false).fragmentShader,{artisticPavers:false}),undefined);
});
test('leaves mapped paint panels unmodified and keeps finish roughness after scanned asphalt',async()=>{
 const {crossingGLSL}=await import(pathToFileURL(repo+'/src/render/mapped-crossings.ts').href);
 const b=material(false).fragmentShader;
 const withCrossing=b.replace('#include <common>','#include <common>'+crossingGLSL).replace('#include <alphatest_fragment>','float crossingAmount=0.;\n#include <alphatest_fragment>');
 const f=cityPavementVariant(withCrossing,{artisticPavers:false});
 assert.ok(f.includes('max(0.,step(.5,vCrossingStyle.y))'));
 assert.ok(f.indexOf('roughnessFactor=mix(roughnessFactor,roadPaveRough')<f.indexOf('max(.81,roughnessFactor-.047)'));
});
test('old identity endpoints are independent of CityGain, stock painted panels, and alpha',async()=>{
 const {crossingGLSL}=await import(pathToFileURL(repo+'/src/render/mapped-crossings.ts').href);
 const {cityStockMarker}=await import('./native-marker.ts');
 const s=material(true).fragmentShader;
 assert.equal(cityStockMarker(s),undefined);
 const f=s.replace('#include <common>','#include <common>'+crossingGLSL).replace('#include <alphatest_fragment>','float crossingAmount=0.;\n#include <alphatest_fragment>');
 const mark=cityStockMarker(f);
 assert.ok(mark.includes('cityOldMarker!=0&&abs(vRoadSurface.y-(64./127.))<.001&&vCrossingStyle.y<.5'));
 assert.ok(mark.includes('gl_FragColor.rgb='));
 assert.ok(!mark.includes('citySurfaceGain'));
 for(const a of ['#include <opaque_fragment>','#include <alphatest_fragment>','#include <color_fragment>'])assert.equal(mark.split(a).length,f.split(a).length);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {projectedBladeSection,propellerExposure,propellerExposurePhase,propellerExposureTexture,shutterCoverage,SHUTTER_SEC}
  from '../src/render/propeller-exposure.ts';

const period=2*Math.PI/3;
const close=(a:number,b:number,e=1e-10)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
test('shutter coverage integrates each blade once, including period crossings',()=>{
  const w=.18;
  close(shutterCoverage(.09,w,.10),1);
  close(shutterCoverage(-.04,w,.16),.25);
  close(shutterCoverage(period-.04,w,.16),.25);
  close(shutterCoverage(.17,w,.10),.6);
  for(const span of [period,2*period,4*period])for(const angle of [-3.47,-.07,0,.12,1.99,2.13,6.9]){
    close(shutterCoverage(angle,w,span),w/period);
  }
  for(const span of [.17,.43,1.14,1.96,3.41]){
    const n=2048;
    let integrated=0;
    for(let i=0;i<n;i++){
      const q=shutterCoverage((i+.5)*period/n,w,span);
      assert.ok(q>=-1e-12&&q<=1+1e-12);
      integrated+=q/n;
    }
    close(integrated,w/period,1e-6);
  }
});
test('engine and passive prop angles determine only visual exposure',()=>{
  assert.deepEqual(propellerExposure(0),{span:0,mix:0});
  assert.equal(propellerExposure(20).mix,0);
  assert.ok(propellerExposure(44.8).mix>0&&propellerExposure(44.8).mix<1);
  assert.equal(propellerExposure(110).mix,1);
  assert.equal(propellerExposure(20+155*.23).mix,1);
  assert.ok(propellerExposure(20+155*.22999).mix<1);
  close(propellerExposure(-175).span,175*SHUTTER_SEC);
  close(propellerExposure(2400*Math.PI/30).span,2.792526803190927);
});
test('coverage uses a bounded texture without changing the stock shader or geometry',()=>{
  const rows=[{r:.17,lo:-.17,hi:.19},{r:.65,lo:-.06,hi:.09},{r:1,lo:-.025,hi:-.023}];
  assert.deepEqual(projectedBladeSection(rows,.1),[0,0]);
  assert.deepEqual(projectedBladeSection(rows,1.02),[0,0]);
  assert.deepEqual(projectedBladeSection(rows,.65),[-.06,.09]);
  const {texture,select}=propellerExposureTexture(rows),pixels=texture.image.data;
  assert.equal(texture.image.width,128);assert.equal(texture.image.height,128);
  const material=new T.MeshBasicMaterial({map:texture});
  assert.equal(material.onBeforeCompile,T.Material.prototype.onBeforeCompile);
  assert.equal(material.customProgramCacheKey,T.Material.prototype.customProgramCacheKey);
  select(.55);const initial=pixels.slice(),version=texture.version;
  select(.551);assert.equal(texture.version,version);
  select(1.94);assert.ok(texture.version>version);assert.notDeepEqual(pixels,initial);
  for(let i=0;i<128*128;i++){
    const x=2*(i%128+.5)/128-1,y=2*(Math.floor(i/128)+.5)/128-1;
    if(Math.hypot(x,y)<.17||Math.hypot(x,y)>=1)assert.equal(pixels[i*4+3],0);
  }
  select(.55);assert.deepEqual(pixels,initial);
  material.dispose();texture.dispose();
});

test('stock circle phase and builtin inverse-UV phase exactly follow the same shaft',()=>{
  const {texture,select}=propellerExposureTexture([{r:.17,lo:-.1,hi:.1},{r:1,lo:-.01,hi:.01}]);
  select(.61);
  const version=texture.version;
  for(const shaft of [-.15,0,.37,1.7,Math.PI,10.9,4271]){
    const phase=propellerExposurePhase(shaft);
    assert.equal(phase.circle,shaft*.32);
    texture.rotation=phase.texture;texture.updateMatrix();
    const pixel=new T.Vector2(.72,.65).rotateAround(new T.Vector2(.5,.5),-phase.circle);
    texture.transformUv(pixel);
    const expected=new T.Vector2(.72,.65).rotateAround(new T.Vector2(.5,.5),-shaft);
    close(pixel.distanceTo(expected),0,2e-12);
  }
  assert.equal(texture.version,version);
  texture.dispose();
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DataTexture,DoubleSide,GLSL3,Scene,ShaderMaterial,Texture,Vector3} from 'three';
import {forkLiveShaderUniforms} from '../src/render/live-shader-uniforms.ts';
import {createMiscoucheFill} from '../src/render/miscouche-fill.ts';

test('ordinary clone dirties shared Three texture Source; the live fork does not',()=>{
 const sky=new Texture(),data=new DataTexture(new Uint8Array([89,0,0,255]),1,1);
 const source=new ShaderMaterial({uniforms:{sky:{value:sky},cover:{value:data},day:{value:new Vector3(1,2,3)}}});
 sky.needsUpdate=true;data.needsUpdate=true;
 const previous=[sky.source.version,data.source.version],oldVisual=source.clone();
 assert.deepEqual([sky.source.version,data.source.version],previous.map(x=>x+1));
 const versions=[sky.source.version,data.source.version],extra={value:1};
 const next=forkLiveShaderUniforms(source,{extra});
 assert.deepEqual([sky.source.version,data.source.version],versions);
 assert.notEqual(source.uniforms,next.uniforms);
 for(const k of ['sky','cover','day'])assert.equal(next.uniforms[k],source.uniforms[k]);
 assert.equal(next.uniforms.extra,extra);
 assert.equal(source.uniforms.extra,undefined);
 assert.equal(next.uniforms.sky.value,sky);
 oldVisual.dispose();next.dispose();source.dispose();sky.dispose();data.dispose();
});

test('live fork preserves ordinary render parameters and keeps overrides isolated',()=>{
 const m=new ShaderMaterial({defines:{ORIGINAL:1},glslVersion:GLSL3,side:DoubleSide,depthWrite:false,
  wireframe:true,lights:true,uniforms:{shade:{value:4}},vertexShader:'current vertex',fragmentShader:'current fragment'});
 const n=forkLiveShaderUniforms(m,{shade:{value:3}});
 assert.notEqual(n.defines,m.defines);assert.deepEqual(n.defines,m.defines);
 for(const k of ['glslVersion','side','depthWrite','wireframe','lights','vertexShader','fragmentShader']as const)
  assert.equal(n[k],m[k]);
 assert.equal(n.uniforms.shade.value,3);assert.equal(m.uniforms.shade.value,4);
 m.dispose();n.dispose();
});

test('actual Miscouche art retains the real atlas upload epoch and original texture pointer',()=>{
 const canopyAtlas=new Texture();canopyAtlas.needsUpdate=true;
 const material=new ShaderMaterial({uniforms:{canopyAtlas:{value:canopyAtlas}},
  fragmentShader:'void main(){float a=1.; gl_FragColor.a=clamp((a-.30)*3.8,0.,1.);}'});
 const epoch=canopyAtlas.source.version;
 const y=createMiscoucheFill(new Scene(),material,()=>8,true);
 assert(y&&y.total>0);
 assert.equal(canopyAtlas.source.version,epoch);
 assert.equal(y.mesh.material.uniforms.canopyAtlas,material.uniforms.canopyAtlas);
 assert.equal(y.mesh.material.uniforms.canopyAtlas.value,canopyAtlas);
 assert.equal(y.mesh.material.uniforms.fillAlpha.value,0);
 y.dispose();material.dispose();canopyAtlas.dispose();
});

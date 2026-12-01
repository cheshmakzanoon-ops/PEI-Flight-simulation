import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {ShaderMaterial, SRGBColorSpace} from 'three';
import {detachedRoofCompose, roofScope75} from '../src/render/souris-harbour/compose-roof.ts';
const H=(a:Uint8Array)=>createHash('sha256').update(a).digest('hex');
const packed=readFileSync(new URL('../src/render/souris-harbour/roof-art.rgba.gz',import.meta.url));
const strata=()=>new Uint8Array(gunzipSync(packed));
test('exact original opaque authored roof texture and 39 original vertex IDs only',()=>{
 assert.equal(packed.length,73686);
 assert.equal(H(packed),'48d340e464bf04cc4f375f914cd78039fc26293d3bd3969903e81558ab543dda');
 const raw=strata();assert.equal(raw.length,512*512*4);
 assert.equal(H(raw),'238e8a43ca938b30730970f99529892412fa85ea1107ed58d25a88f4a5faa1e7');
 for(let i=3;i<raw.length;i+=4)assert.equal(raw[i],255);
 for(let i=0;i<22275;i++){assert.equal(roofScope75(i,1,0),i>=4761&&i<4800);}
 assert.equal(roofScope75(4761,0,0),false);assert.equal(roofScope75(4761,1,87),false);
});
const material=()=>new ShaderMaterial({vertexColors:true,uniforms:{srsWestLive:{value:1}},
 vertexShader:' attribute float topFlag, facadeStyle;\nvoid main(){ vec4 p=vec4(0.); }',
 fragmentShader:' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;\n void main(){ vec3 c=tint; if(srsWestLive==1.){c*=1.;}}'});
test('roof shader keeps live original uniform identity and refuses reversed or corrupted asset',async()=>{
 const source=material(),raw=strata();
 const part=await detachedRoofCompose(source,raw);
 assert.ok(part);assert.equal(part.gain.value,0);
 assert.equal(part.map.colorSpace,SRGBColorSpace);assert.equal(part.map.flipY,false);
 assert.equal(part.material.uniforms.srsWestLive,source.uniforms.srsWestLive);
 part.dispose();part.dispose();
 raw[1000]^=1;assert.equal(await detachedRoofCompose(source,raw),undefined);
 assert.equal(await detachedRoofCompose(new ShaderMaterial(),strata()),undefined);
});

/* Pure offline source reconstruction of two observed, non-waiver Borden candidates.
 * node tools/qa/borden-orthophoto/regenerate.mjs [checkout] [native-body-output]
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';

const root=resolve(process.argv[2]??'.'), native=process.argv[3]&&resolve(process.argv[3]);
const render=join(root,'src/render');
const {build}=createRequire(join(root,'package.json'))('esbuild');
const world=read(join(render,'world.ts'),'utf8');
const extra=`
export {vertex,landFrag};
export {OrthophotoSeams} from './orthophoto-seams.ts';
export {INLAND_ORTHO_WINDOWS} from './inland-ortho-windows.ts';
export {labAerialFragment} from './aerial-perspective-lab.ts';
export {BORDEN_STOCK_DEPTH_PROGRAMS} from './borden-opaque-pins.ts';
export {Texture,ShaderMaterial} from 'three';`;
const bundled=await build({stdin:{contents:world+extra,resolveDir:render,loader:'ts'},write:false,format:'esm',bundle:true,platform:'node',define:{'import.meta.env.BASE_URL':'"/"'}});
const q=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const expected={
 '6-10':'36a7637687409f31d19dbecb9acc0648def9d77af972fcf0c6d34f9800de35f8',
 '6-11':'36a7637687409f31d19dbecb9acc0648def9d77af972fcf0c6d34f9800de35f8',
 '9-13':'a9f11d483349659ed8efcb5377ecba70bab832b9408a5ddf7aac0d6161bc6029',
 '9-14':'a9f11d483349659ed8efcb5377ecba70bab832b9408a5ddf7aac0d6161bc6029',
};
const digest=s=>createHash('sha256').update(s).digest('hex');
const knobs=Array(32).fill(false);
knobs[5]=true; // existing close forest floor
knobs[13]=true; // ordinary meadow
knobs[25]=knobs[26]=''; // no carried authored grass/dune shaders
const {fragment}=q.labAerialFragment(q.landFrag(...knobs));
const parent=digest(q.vertex+'\0'+fragment);
assert.equal(parent,'fa1470fedc07129c412085390240c9f3576ff6e6ae47ee44410834d7cbe9e8f3');
assert(q.BORDEN_STOCK_DEPTH_PROGRAMS.has(parent));
const standard=new q.OrthophotoSeams({capabilities:{isWebGL2:true,maxTextures:32}},new q.Texture(),{
 tracadie:true,counties:true,inland:q.INLAND_ORTHO_WINDOWS.map(x=>x.name),
});
const cases=[];
for(const [id,sha] of Object.entries(expected)){
 const m=new q.ShaderMaterial({vertexShader:q.vertex,fragmentShader:fragment});standard.bind(id,m);
 assert.equal(m.vertexShader,q.vertex);
 const body=m.vertexShader+'\0'+m.fragmentShader;
 assert.equal(digest(body),sha);
 assert(q.BORDEN_STOCK_DEPTH_PROGRAMS.has(sha));
 assert.equal(m.fragmentShader.split('gl_FragDepth').length,1);
 assert.equal(m.fragmentShader.split('discard').length,fragment.split('discard').length);
 assert(m.fragmentShader.includes('orthoSharedRows'));
 if(native)assert.equal(read(join(native,'shader-'+sha+'.txt'),'utf8'),body);
 cases.push({id,sourceSHA256:sha,approvedAsOpaqueSource:q.BORDEN_STOCK_DEPTH_PROGRAMS.has(sha),matchesObserved:!!native,
  extraFragmentLines:m.fragmentShader.split('\n').length-fragment.split('\n').length});
 m.dispose();
}
console.log(JSON.stringify({parent,cases},null,2));

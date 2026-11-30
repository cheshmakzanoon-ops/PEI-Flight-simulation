import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {SOURCE} from './wall-pins.generated.ts';
import {exactTignishArtSources,enrolledStockWords,stripTignishArtInsertions,TIGNISH_FINISH,ART_RULES} from './tignish-aged-walls.ts';
export const accepted=(native=false)=>({
 tile:SOURCE.pin.id,atlas:SOURCE.atlas,wire:SOURCE.pin.wire,
 vertexCount:SOURCE.pin.drawingVertexCount,start:0,nonindexed:true,
 longitudeScale:native?SOURCE.pin.authorizedChromiumUV:SOURCE.pin.authorizedNodeUV,
 typedWords:{...SOURCE.pin.words,uv:native?SOURCE.pin.nativeUV:SOURCE.pin.words.uv}});
const out=process.argv[2];assert(out);mkdirSync(out);
const H=x=>createHash('sha256').update(x).digest('hex');
const put=(n,x)=>writeFileSync(join(out,n),x,{flag:'wx'});
const cases=[];
for(const [path,active,target]of [['stock','pared-source','unexpanded-three'],['old-expanded','pared-linked','exact-expanded-offline']]){
 const s={vertexShader:readFileSync('inputs/'+path+'.vert.glsl','utf8'),fragmentShader:readFileSync('inputs/'+path+'.frag.glsl','utf8')};
 const proof=accepted(path==='old-expanded');assert(enrolledStockWords(proof));
 const lens=await exactTignishArtSources(s,proof,target);assert(lens);
 assert.deepEqual(stripTignishArtInsertions(lens),s);
 put(active+'.vert.glsl',lens.vertexShader);put(active+'.frag.glsl',lens.fragmentShader);
 cases.push({path,art:active,target,sha256:[H(lens.vertexShader),H(lens.fragmentShader)],
 exactOriginalReconstruction: [H(s.vertexShader),H(s.fragmentShader)],extraVertexLanes:0,extraTextures:0,extraDraws:0});
}
put('DESIGN.json',JSON.stringify({finish:TIGNISH_FINISH,rule:ART_RULES},null,2)+'\n');
put('BUILD.json',JSON.stringify({sourceWords:SOURCE.receipt,cases,scope:'source-only GLSL emitted offline, not current live WebGL'},null,2)+'\n');
console.log(JSON.stringify(cases,null,2));

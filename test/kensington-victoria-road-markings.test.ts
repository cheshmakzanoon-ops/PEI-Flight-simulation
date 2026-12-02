import assert from'node:assert/strict';
import {test} from'node:test';
import {readFileSync} from'node:fs';
import {composeHistoricalVictoriaRoad} from'../src/render/kensington-west-street/compose-historical-victoria-road.ts';
const stages=JSON.parse(readFileSync(new URL('./fixtures/kensington-west-road-stock-hook.json',import.meta.url),'utf8'));
const permit={
 positions:'781b840e4e36db964e4cf2f54f00fb786b2e6521853222445d9e5a56a9a65423',
 source:'5131b73594adabc5266c2d04e877927694c0de869da2c3f13d8879ff74810f82',vertices:9258,
};
test('road markings compose only with the original physical road and shader source',async()=>{
 for(const p of [{...permit,positions:'bad'},{...permit,source:'bad'},{...permit,vertices:9252}])
  assert.equal(await composeHistoricalVictoriaRoad(stages,p),undefined);
 assert.equal(await composeHistoricalVictoriaRoad({...stages,fragment:stages.fragment+' '},permit),undefined);
 const result=await composeHistoricalVictoriaRoad(stages,permit);
 assert(result);
 assert(Object.isFrozen(result));
 assert.match(result.vertex,/gl_VertexID>=198&&gl_VertexID<222/);
 assert.doesNotMatch(result.vertex,/gl_VertexID>=5016&&gl_VertexID<5034/);
 assert.doesNotMatch(result.vertex,/gl_VertexID>=4992/);
 assert.doesNotMatch(result.fragment,/peiMatchedRoadWord|gl_FragDepth\s*=/);
 assert.equal((result.fragment.match(/#include <alphatest_fragment>/g)||[]).length,
  (stages.fragment.match(/#include <alphatest_fragment>/g)||[]).length);
});

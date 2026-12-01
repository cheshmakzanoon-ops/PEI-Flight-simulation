import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkedCoverage,giveRoadWearingCourse} from '../src/render/queens-north-road/road-wearing-course.ts';
import {NORTH_WEAR_PLAN} from '../src/render/queens-north-road/plan.generated.ts';
const plan=NORTH_WEAR_PLAN;
const stock={vertexShader:'#include <common>\nattribute float crossingSlot;\n#include <begin_vertex>',
 fragmentShader:'#include <common>\nflat in vec2 vCrossingStyle;\nfloat roadNoise(vec2 p){\n}\nfloat roadPaveAmount=roadPaveBlend*paveClass;\n#include <roughnessmap_fragment>'};
test('northern asphalt uses two complete exact native triangles sets; it does not rewrite marks or raster state',()=>{
 assert(checkedCoverage(plan));
 assert.deepEqual(plan.protected,[[25194,25200],[25236,25242]]);
 const a=giveRoadWearingCourse(stock,plan);assert(a);
 assert.match(a.vertexShader,/gl_VertexID>=25200&&gl_VertexID<25218\)\?1:\(gl_VertexID>=25218&&gl_VertexID<25236/);
 assert.match(a.fragmentShader,/vCrossingStyle\.y<\.5/);
 assert.match(a.fragmentShader,/float collar=smoothstep\(26\.58562635,33\.98562635,meter\)/);
 assert(!/discard|gl_FragDepth|roughnessFactor/.test(a.fragmentShader));
});
test('scope refuses false marked overlaps, incomplete lanes or a different stock shader',()=>{
 for(const span of [[25201,25218],[25197,25218],[25218,25233],[25218,40000]])assert.equal(
  checkedCoverage({...plan,legs:[{...plan.legs[0],span},plan.legs[1]]}),false);
 assert.equal(giveRoadWearingCourse({...stock,fragmentShader:stock.fragmentShader.replace('vCrossingStyle','wrong')},plan),undefined);
});

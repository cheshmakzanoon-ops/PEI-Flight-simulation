import assert from'node:assert/strict';import{readFileSync as read}from'node:fs';import{createHash}from'node:crypto';
import{exactMapleGroundSources,MAPLE_LINKED_OLD as K}from'./finish.ts';
const src=process.env.FLOOR_LANES,H=b=>createHash('sha256').update(b).digest('hex');
const V=read(src+'/ground.vert','utf8'),F=read(src+'/ground.frag','utf8');
assert.deepEqual([H(V),H(F)],[K.V,K.F]);
const a=await exactMapleGroundSources(V,F);assert(a);
const keep=(V,F)=>({V,F,hashes:{V:H(V),F:H(F)}});
console.log(JSON.stringify({cases:{'signed old ground':keep(V,F),'Maple roadbed':keep(a.vertexShader,a.fragmentShader)},readOnlySourceEmissions:4,glContext:false}));

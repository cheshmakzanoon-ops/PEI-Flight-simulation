import assert from'node:assert/strict';import{readFileSync as read}from'node:fs';import{createHash}from'node:crypto';
import{graftPhysicalShoulder}from './finish.ts';import{SHOULDER_RENDER_CONTRACT as K}from './receiver.ts';
const src=process.env.EXACT_STREET_LANES,H=b=>createHash('sha256').update(b).digest('hex');
const V=read(src+'/ground.vert','utf8'),F=read(src+'/ground.frag','utf8');
assert.deepEqual([H(V),H(F)],[K.material.oldVertex,K.material.oldFragment]);
const a=graftPhysicalShoulder(V,F);assert(a);
const keep=(V,F)=>({V,F,hashes:{V:H(V),F:H(F)}});
console.log(JSON.stringify({cases:{'signed old ground':keep(V,F),'physical shoulder':keep(a.vertexShader,a.fragmentShader)},
 readOnlySourceEmissions:4,glContext:false}));

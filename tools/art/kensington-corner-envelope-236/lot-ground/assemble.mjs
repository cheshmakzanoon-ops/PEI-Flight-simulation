import {readFileSync as read} from 'node:fs';
import {createHash}from'node:crypto';
import assert from 'node:assert/strict';
import {LOT_GROUND,LOT_GROUND_DECLARATIONS,LOT_GROUND_PASS,spliceLotGround} from './lot-ground.ts';

const H=x=>createHash('sha256').update(x).digest('hex'), L=process.env.EXACT_STREET_LANES;
const v=read(L+'/ground.vert','utf8'),f=read(L+'/ground.frag','utf8');
assert.deepEqual([H(v),H(f)],Object.values(LOT_GROUND.linked));
const active=spliceLotGround({vertexShader:v,fragmentShader:f});assert(active);
assert.equal(active.vertexShader,v);
assert.equal(active.fragmentShader.replace(LOT_GROUND_DECLARATIONS+'\n','').replace(LOT_GROUND_PASS,''),f);
const cases={};
for(const [name,F] of [['V9 old ground',f],['lot-ground optional',active.fragmentShader]])cases[name]={V:v,F,hashes:{V:H(v),F:H(F)}};
console.log(JSON.stringify({cases,readOnlySourceEmissions:4,glContext:false}));

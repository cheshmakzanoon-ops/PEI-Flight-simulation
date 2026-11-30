import assert from'node:assert/strict';
import {readFileSync as read}from'node:fs';
import {createHash}from'node:crypto';
import {graftMidWalls}from'./mid-material.ts';
const H=x=>createHash('sha256').update(x).digest('hex');
const V=read('reference/stock.vert','utf8'),F=read('reference/stock.frag','utf8');
assert.deepEqual([H(V),H(F)],['5525932130cc7d2aa34bf5b58f83fb48b956fad3f60c6f617b39ca96e857875d',
 '3f9e34cf6b5792411a4e7452dc984a1870239cf5e75ed07b775ef2bd25745c92']);
const d=graftMidWalls(V,F);assert(d);
const s=(V,F)=>({V,F,hashes:{V:H(V),F:H(F)}});
console.log(JSON.stringify({cases:{'signed old AEB':s(V,F),'packed mid AEB':s(d.vertexShader,d.fragmentShader)},readOnlySourceEmissions:4,glContext:false}));

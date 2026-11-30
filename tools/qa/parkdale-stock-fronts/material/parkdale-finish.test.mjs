import {readFileSync as read} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeParkdalePlan,parkdaleSources} from './parkdale-finish.ts';
const E=JSON.parse(read(new URL('../PARKDALE-EXACT.json',import.meta.url)));
const exactSource=read(process.argv[2]??new URL('../../../../src/render/buildings.ts',import.meta.url),'utf8');
const v=exactSource.split('const buildingV=\x60')[1].split('\x60;')[0];
const f=exactSource.split('const buildingF=')[1].split(')=>\x60')[1].split('\x60;')[0];
test('source scoped to 32 vertical pairs and three visibly different families',()=>{
 const p=makeParkdalePlan(E.owners);assert.equal(p.walls.length,32);
 assert.deepEqual([...new Set(p.styles.filter((_,i)=>i%4===0))],[0,1,2]);
 assert.deepEqual(p.walls.map(x=>x.slice(0,2)),E.owners.flatMap(o=>o.treatment?o.faces.map(x=>[x.start,x.start+6]):[]));
 assert.ok(p.walls.every(([a,b])=>a>=12198&&!(a<=8057*3&&b>8056*3)));
 assert.notDeepEqual(p.tint.slice(0,4),p.tint.slice(-4));assert.notDeepEqual(p.tint.slice(-4),p.tint.slice(88,92));
});
test('overlaps, signed pair lengths, invalid data and promoted control fail closed',()=>{
 const bad=(fn)=>{let a=structuredClone(E.owners);fn(a);return makeParkdalePlan(a);};
 assert.equal(bad(x=>x[0].treatment=true),undefined);
 assert.equal(bad(x=>x[1].faces[0].metric[2]=Infinity),undefined);
 assert.equal(bad(x=>x[1].faces[1].start=x[1].faces[0].start+3),undefined);
 assert.equal(bad(x=>x[2].faces[0].count=3),undefined);
 assert.equal(bad(x=>x[3].treatment=false),undefined);
});
test('retains original colour, log depth, fog and native shadow code and has an off bypass',()=>{
 const plan=makeParkdalePlan(E.owners), s=parkdaleSources(v,f,plan);
 assert.equal(s.vertexShader.match(/if\(gl_VertexID/g).length,3);
 assert.ok(s.fragmentShader.includes('if(peiParkdaleGain>0.&&peiParkdaleFace>=0&&d<1190.)'));
 for(const x of ['#include <logdepthbuf_fragment>','groundedCast=buildingShade','float mist=1.-exp','void main(){'])assert.equal(s.fragmentShader.split(x).length,f.split(x).length);
 assert.equal(parkdaleSources(v.replace('modelMatrix','notMatched'),f,plan),undefined);
 assert.equal(parkdaleSources(v,f+' void main(){',plan),undefined);
});

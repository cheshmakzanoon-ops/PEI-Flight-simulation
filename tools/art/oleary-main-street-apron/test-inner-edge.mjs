import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {INNER_EDGE_SEGMENTS} from './inner-edge-coordinates.ts';
import {composeApronInboard} from './inner-edge-finish.ts';
const d=process.argv[2];
const g=await import(pathToFileURL(d+'/src/render/parking-material.ts'));
const m=await import(pathToFileURL(d+'/node_modules/three/build/three.module.js'));
function near([x,z],[a,b]){
 const dx=b[0]-a[0],dz=b[1]-a[1];
 const t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
 return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
const nearOne=p=>Math.min(...INNER_EDGE_SEGMENTS.map(e=>near(p,e)));
assert.equal(INNER_EDGE_SEGMENTS.length,8);
for(const [a,b]of INNER_EDGE_SEGMENTS){
 assert(nearOne(a)<.00001&&nearOne(b)<.00001&&nearOne([(a[0]+b[0])/2,(a[1]+b[1])/2])<.00001);
}
assert(nearOne([-398,67])>8);
const s=g.parkingMaterial(new m.Vector3(0,1,0),undefined,true);
const v=composeApronInboard(s.vertexShader,s.fragmentShader);
assert(v);
assert.equal((v.fragment.match(/dist2=min\(dist2,peiInboardSegment/g)||[]).length,8);
assert.equal((v.fragment.match(/vec3 finish=peiApronInboardRGB\(c,p,park.y,f\);/g)||[]).length,1);
assert(!v.fragment.includes('vec3 finish=peiMatteApron(c,p,edge,f);'));
assert(v.fragment.includes('if(originalAlphaRole<.82 || d<.35 || d>2.2)return c;'));
assert(v.fragment.includes('gl_FragColor=vec4(mix(c,vec3(.56,.68,.72),1.-exp(-d*.000021)),alpha);'));
assert(v.fragment.includes('if(alpha<.004)discard;'));
assert.equal(composeApronInboard(v.vertex,v.fragment),undefined);
console.log('Eight exact segment/alpha-geometry restrictions and whole-color stage preserved statically. No native optical or install claim.');

/** Rebuild exact original and single-row q1333 triangles from the checkout; no requests. */
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const repo=resolve(process.argv[2]),base=pathToFileURL(repo+'/src/').href;
const sha=b=>createHash('sha256').update(b).digest('hex');
registerHooks({
 resolve(i,c,next){return i==='three'||i.startsWith('three/')?next(i,{...c,parentURL:pathToFileURL(repo+'/package.json').href}):next(i,c);},
 load(u,c,next){const a=next(u,c);return u.startsWith(base)&&a.source?{...a,source:Buffer.from(a.source).toString().replaceAll('import.meta.env.BASE_URL',"'/offline-priority-only/'")}:a;}
});
const imp=s=>import(pathToFileURL(repo+'/'+s));
const [T,{shapes,proof},{eastRoofRimWire:Q}]=await Promise.all([import('three'),imp('tools/art/east-point-measured-roofs/rim/stock-owner.mjs'),imp('src/render/east-roof-rim-wire.generated.ts')]);
assert.equal(T.REVISION,'187');assert.equal(Q.sourceWire,proof.wire);
const B=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const roles=Object.fromEntries(['position','uv','normal','topFlag'].map(k=>[k,{roles:[]}]));
const attr={},orig=new T.BufferGeometry(),prosp=new T.BufferGeometry();
for(const [k,p] of Object.entries(Q.lane)){
 const q=shapes[k],b=q.array.BYTES_PER_ELEMENT*p.size,n=B(q.array),single=Buffer.from(p.inserted,'base64').subarray((3168-Q.newRows[0])*b);
 const candidate=Buffer.concat([n.subarray(0,3036*b),single,n.subarray(3084*b)]);
 assert.equal(single.length,150*b);assert.equal(candidate.length,12090*b);
 assert.equal(sha(n),p.pin);
 const n48=candidate.subarray(2970*b,3036*b),o48=n.subarray(2970*b,3036*b);
 assert(n48.equals(o48));
 assert(candidate.subarray(3186*b).equals(n.subarray(3084*b)));
 const a=new q.array.constructor(12090*p.size);new Uint8Array(a.buffer).set(candidate);
 if(roles[k]){
  const r=(v,lo,hi)=>Array.from(v.subarray(lo*p.size,hi*p.size));
  roles[k].roles=[{old:r(q.array,2970,3036)},{old:r(q.array,3036,3084),candidate:r(a,3036,3186)}];
 }
 attr[k]={candidateSHA:sha(candidate),candidateInsertSHA:sha(single),preserved48SHA:sha(n48),prefixSHA:sha(n.subarray(0,3036*b)),suffixSHA:sha(n.subarray(3084*b))};
 if(k!=='townWallFit'){orig.setAttribute(k,q);prosp.setAttribute(k,new T.BufferAttribute(a,p.size));}
}
function bounds(m){m.computeBoundingBox();m.computeBoundingSphere();return {lo:m.boundingBox.min.toArray(),hi:m.boundingBox.max.toArray(),sphere:[m.boundingSphere.center.toArray(),m.boundingSphere.radius]};}
assert.deepEqual(bounds(orig),bounds(prosp));
const b=bounds(orig);
console.log(JSON.stringify({scope:'Signed existing original q1333 and exact isolated row49 splice; transient audit only.',
 wire:Q.sourceWire,center:Q.owner,lanes:roles,equalBoxAndSortSphere:{sphere:b.sphere},attr}));

import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {finishedCorner,OPENINGS,MAX_PAD,RECESS} from './specimen.ts';
import {EDGES,rel} from './shell.ts';
const V=process.argv[2],H=b=>createHash('sha256').update(b).digest('hex');
const a=JSON.parse(read('THRESHOLD-LOCK.json'));
for(const [k,f]of [['previousSourceSeal','SOURCE.sha256'],['previousBuildSeal','BUILD.sha256'],['previousArt','dist/models/broadway-236-corner.glb']])
 assert.equal(H(read(join(V,f))),a[k]);
const old=await import(pathToFileURL(join(V,'specimen.ts')).href);
const C=JSON.parse(read('dist/models/broadway-236-corner.json')),P=JSON.parse(read(join(V,'dist/models/broadway-236-corner.json')));
assert.deepEqual(C.materials,P.materials);
assert(read('dist/models/broadway-236-control.glb').equals(read(join(V,'dist/models/broadway-236-control.glb'))));
assert(read('exact-shell.generated.ts').equals(read(join(V,'exact-shell.generated.ts'))));
assert.equal(MAX_PAD,old.MAX_PAD);assert.equal(RECESS,old.RECESS);
assert.equal(OPENINGS.length,old.OPENINGS.length);
const margins=OPENINGS.map((o,i)=>o.style!=='entry'?[o,old.OPENINGS[i]]:[{...o,b:a.oldSillM},old.OPENINGS[i]]);
for(const [p,q]of margins)assert.deepEqual(p,q);
const x=finishedCorner(false),y=old.finishedCorner(false),e=EDGES[8];
function outside(a){
 const o=a.mesh.geometry,d=o.getAttribute('position'),all=new Map();
 const keys=['position','normal','color','uv'],count=(k)=>o.attributes[k].itemSize;
 let n=0,omitted=0;
 for(const p of o.groups)for(let i=p.start;i<p.start+p.count;i+=3){
  const P=[0,1,2].map(j=>rel(e,[d.getX(i+j),d.getY(i+j),d.getZ(i+j)]));
  const f=P.every(([s,y,z])=>s>=-2e-6&&s<=e.length+2e-6&&z>=-.248&&z<=.094&&y<=a0.unchangedHeadM+2e-6);
  if(f){omitted++;continue;}
  const q=[String(p.materialIndex)];
  for(const name of keys){
   const array=o.attributes[name].array,b=count(name)*i,l=3*count(name);
   q.push(Buffer.from(array.buffer,array.byteOffset+4*b,4*l).toString('hex'));
  }
  const k=q.join(':');all.set(k,(all.get(k)??0)+1);n++;
 }
 return {all,n,omitted};
}
const a0=a,t=outside(x),p=outside(y);assert.deepEqual(t.all,p.all);assert.equal(t.n,p.n);assert(t.omitted>p.omitted);
x.dispose();y.dispose();
console.log(JSON.stringify({immutablePredecessor:a.previousSourceSeal,revision:'only the lower part of the illustrated side-8 entry and its supporting planar splits',
 exactSameOtherTriangleTuples:t.n,affectedFaceCounts:[p.omitted,t.omitted],
 controlStillByteExact:true,originalSignedShellStillByteExact:true,allSixMapHashesAndDimensionsStillExact:true,
 eachPeerOpeningCenterSizeHeadFootUntouched:true,externalLocation:false,rendered:false},null,2));

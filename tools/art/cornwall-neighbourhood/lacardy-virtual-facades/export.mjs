import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {REVISION} from 'three';
import {makeLacardyFaces,originalProof} from './facade.ts';
import {SIGNED} from './owners.generated.ts';
const O=resolve(process.argv[2]??'payload');mkdirSync(O,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength);
const put=(name,b)=>{
 writeFileSync(join(O,name),b);const b0=readFileSync(join(O,name));assert.equal(sha(b0),sha(b));
 return {file:name,bytes:b.length,sha256:sha(b)};
};
assert.equal(REVISION,'187');
assert.equal(sha(readFileSync('OWNERS.json')),'c507283fba21e6cfb58673bc823612c7a7f1a30b58918e72ed7b99f8f79f3732');
const original=originalProof(),A=makeLacardyFaces(original);
assert(A);
const rails=Object.fromEntries(Object.entries(A.mesh.geometry.attributes).map(([k,v])=>[k,put(k+'.bin',bytes(v.array))]));
const originalExcluded=SIGNED.owners.map(x=>[...x.vertexSpan]);
const n=31812,E=Uint16Array.from(Array.from({length:n},(_,i)=>i).filter(i=>originalExcluded.every(([a,b])=>i<a||i>=b)));
assert.equal(E.length,n-12);
const safe=E.filter(i=>SIGNED.oldWallPeerAndRoofRowsProtected.some(([a,b])=>i>=a&&i<b));
assert.equal(safe.length,SIGNED.oldWallPeerAndRoofRowsProtected.reduce((n,[a,b])=>n+b-a,0));
const complement=put('future-unchanged-stock-complement.u16le.bin',bytes(E));
A.mesh.userData={scope:'Detached virtual reference planes, no placement/program/physical claim',
 sourceVirtualRows:A.faces.map(x=>[x.own,x.edge]),originalWallSpans:originalExcluded,project:'Cornwall',
 oldRoofsAndReturns:'not exported, retain unchanged',apertureRoleCodes:A.roles};
globalThis.FileReader=class { readAsArrayBuffer(blob){void blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.({target:this});});} };
const glb=await new GLTFExporter().parseAsync(A.mesh,{binary:true,onlyVisible:true});
assert(glb instanceof ArrayBuffer);
const glt=await new GLTFLoader().parseAsync(glb,'');
const meshes=[];glt.scene.traverse(m=>{if(m.isMesh)meshes.push(m)});
assert.equal(meshes.length,1);const [m]=meshes;
assert(!m.geometry.index&&!m.material.transparent&&m.material.depthWrite&&m.material.opacity===1);
assert.equal(m.geometry.getAttribute('position').count,A.triangles*3);
assert(bytes(m.geometry.getAttribute('position').array).equals(bytes(A.mesh.geometry.getAttribute('position').array)));
assert(bytes(m.geometry.getAttribute('color').array).equals(bytes(A.mesh.geometry.getAttribute('color').array)));
for(const key of ['_ownerSlot','_apertureRole']){
 const native=A.mesh.geometry.getAttribute(key),re=glt.scene.getObjectByProperty('isMesh',true).geometry.getAttribute(key.toLowerCase());
 assert.equal(re.count,native.count);for(let i=0;i<native.count;i++)assert.equal(re.getX(i),native.getX(i));
}
const gltf=put('lacardy-stock-wall-pair.glb',Buffer.from(glb));
assert(rails.position.bytes===A.triangles*36);
const raw=Buffer.from(glb),headerLen=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+headerLen).toString());
assert(doc.meshes.length===1&&doc.meshes[0].primitives.length===1&&doc.materials.length===1&&!doc.images&&!doc.textures);
for(const [j,x]of SIGNED.owners.entries())for(const [k,lane]of Object.entries(original[j].lanes))assert.equal(sha(bytes(lane)),x.rawSixLaneSha[k],k);
console.log(JSON.stringify({scope:'Two locally registered illustrative recessed wall specimens. No current as-built claim, game binary, stock suppression, door, ground grading, roof, photograph, or real material map.',
 exactSourceRows:SIGNED.owners.map(q=>({i:q.i,edge:q.streetFace,priorWallSpan:q.vertexSpan,eyes:q.actualPoseForecastPairs.map(x=>x.d)})),
 material:{drawsWithinDetachedStudy:1,geometryTriangles:A.triangles,notProvenNative:true,surface:'opaque matte baked original vertex pigments with true geometry; dim sky-tinted glass substitute'},
 rawGeometryLanes:rails,optionalFutureOriginalComplementOnly:complement,glb:gltf,
 authoredOutput:A.faces,allNonSubjectOriginalProtection:{originalWordOrderRetained:true,roofHoldFullFeatureVertexSpans:SIGNED.oldWallPeerAndRoofRowsProtected},
 cpuPortableGlbReimportExact:true},null,2));

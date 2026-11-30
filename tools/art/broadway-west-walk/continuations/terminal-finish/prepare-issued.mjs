/** Makes an observer-only replay fixture from the exact Q733 test source. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [repo,out]=process.argv.slice(2);assert(repo&&out);
const dir='tools/art/broadway-west-walk/continuations/';
const path=join(repo,dir,'terminal-contact/terminal-contact.test.mjs');
let js=readFileSync(path,'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
assert.equal(hash(js),'6c69c6c1b6ce1629e1061d300daa56381748a64572ed5abe7d9a199c2300559c');
assert.equal(hash(readFileSync(join(repo,dir,'terminal-contact/terminal-contact.ts'))),'573b1914b1c5d732bdd175e87a9dfc9d9acb2719795e8f0bc07633fff2b50230');
assert.equal(hash(readFileSync(join(repo,dir,'three-runs.ts'))),'d88ebae18fddef1cdf1ca3c5be2985e1ff8b812d1c04113accf8985032fe537f');
const once=(a,b)=>{assert(js.indexOf(a)>=0&&js.indexOf(a)===js.lastIndexOf(a));js=js.replace(a,b);};
once("import {readFileSync as read} from 'node:fs';","import {readFileSync as read,writeFileSync as write} from 'node:fs';");
once("await import('../three-runs.ts')","await import(pathToFileURL(join(repo,'"+dir+"three-runs.ts')).href)");
once("await import('./terminal-contact.ts')","await import(pathToFileURL(join(repo,'"+dir+"terminal-contact/terminal-contact.ts')).href)");
once('const src=study.meshes[0].geometry;',`const dst=process.argv[4];
assert(dst,'use an isolated output folder');
for(const [i,m]of study.meshes.entries()){
 for(const k of ['position','normal','uv','color','contactRole']){
  const a=m.geometry.getAttribute(k);
  write(join(dst,'run-'+i+'.'+k+'.f32'),Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength),{flag:'wx'});
 }
 // Read the exact original receiver at the issued Float32 local position.
 const p=m.geometry.getAttribute('position'), b=Buffer.alloc(p.count*8);
 for(let j=0;j<p.count;j++)b.writeDoubleLE(floor(ox+p.getX(j),oz+p.getZ(j)),j*8);
 write(join(dst,'run-'+i+'.floor.f64'),b,{flag:'wx'});
}
const conf={originalGroup:study.group.position.toArray(),set:study.meshes.map((m,i)=>({
 name:m.name,vertices:m.geometry.attributes.position.count,capVertices:m.userData.capVertices,
 stationRange:m.userData.sourceStations,laneNames:Object.keys(m.geometry.attributes).sort(),laneDigests:report[i].digests,
 initialLaneVersions:Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,a])=>[k,a.version])),
 color:m.material.color.toArray(),cpuProofOnly:true})), terrain:landDesc.sha256, source:road, grade:ground};
write(join(dst,'ISSUED.json'),JSON.stringify(conf,null,2)+'\\n',{flag:'wx'});
const src=study.meshes[0].geometry;`);
writeFileSync(out,js,{flag:'wx'});

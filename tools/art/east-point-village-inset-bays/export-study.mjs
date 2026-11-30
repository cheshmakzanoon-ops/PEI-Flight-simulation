import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {sealedOriginal,createStudio} from './east-bays.ts';
const digest=b=>createHash('sha256').update(b).digest('hex');
const raw=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const bytes=read('ORIGINAL.json'),source=await sealedOriginal(bytes);
const frame=x=>Buffer.alloc(x);
function chunk(body,type,pad){const n=(body.length+3)&~3,h=frame(8);h.writeUInt32LE(n);h.writeUInt32LE(type,4);return Buffer.concat([h,body,Buffer.alloc(n-body.length,pad)]);}
async function pack(active){
 const s=createStudio(source,active);
 const nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[],data=[];
 const schema=[['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0'],['color','COLOR_0']];
 let offset=0;
 const shapes=s.root.children.map((m,i)=>{
  const name=active?(i===0?'unaltered-originating-virtual-roof-and-returns':'original-authored-inset-walls'):'old-virtual-whole-envelope';
  const {color:c,roughness:r,metalness:k}=m.material;
  const mi=materials.push({alphaMode:'OPAQUE',doubleSided:false,pbrMetallicRoughness:{baseColorFactor:[...c.toArray(),1],roughnessFactor:r,metallicFactor:k}})-1;
  const attrs={}; const attrsSHA={};
  for(const [a,b] of schema){
   if(a==='color'&&(!active||i===0))continue;
   const x=m.geometry.attributes[a],n=x.itemSize,t=x.array;
   assert(t instanceof Float32Array&&t.every(Number.isFinite));
   const l=raw(t),bi=bufferViews.push({buffer:0,byteOffset:offset,byteLength:l.length,target:34962})-1;data.push(l);offset+=l.length;
   assert.equal(offset%4,0);
   const d={bufferView:bi,componentType:5126,count:x.count,type:'VEC'+n};
   if(a==='position'){d.min=m.geometry.boundingBox.min.toArray();d.max=m.geometry.boundingBox.max.toArray();}
   attrs[b]=accessors.push(d)-1;attrsSHA[a]=digest(l);
  }
  nodes.push({name,mesh:meshes.push({name,primitives:[{attributes:attrs,material:mi,mode:4}]})-1});
  return {name,triangles:m.geometry.attributes.position.count/3,attrsSHA};
 });
 const d={asset:{version:'2.0',generator:'Three r187 detached East Point wall depth design'},
  scene:0,scenes:[{nodes:nodes.map((x,i)=>i)}],buffers:[{byteLength:offset}],nodes,meshes,materials,accessors,bufferViews};
 const hdr=frame(12),j=chunk(Buffer.from(JSON.stringify(d)),0x4e4f534a,32),b=chunk(Buffer.concat(data),0x004e4942,0);
 hdr.write('glTF');hdr.writeUInt32LE(2,4);hdr.writeUInt32LE(12+j.length+b.length,8);
 const file=Buffer.concat([hdr,j,b]);
 const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
 assert.equal(scene.children.length,shapes.length);
 for(let i=0;i<shapes.length;i++){
  const m=scene.children[i],q=shapes[i];assert(m.isMesh&&!m.material.transparent&&m.material.opacity===1);
  assert.deepEqual(m.matrix.toArray(),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  assert.equal(m.geometry.attributes.position.count,q.triangles*3);
  for(const [k,h] of Object.entries(q.attrsSHA))assert.equal(digest(raw(m.geometry.attributes[k].array)),h);
 }
 s.dispose();
 const reports={file:active?'east-193-inset.glb':'east-193-neutral.glb',sha256:digest(file),bytes:file.length,shapes,
   triangles:shapes.reduce((a,b)=>a+b.triangles,0),rendered:false,portableLoader:'Three r187 GLTFLoader parse, no browser'};
 return {file,reports};
}
const A=await pack(false), B=await pack(true);
const report={schema:1,scope:'Studio files; no geographic transforms, textures, physics or game activation',source:digest(bytes),old:A.reports,inset:B.reports};
const out=JSON.stringify(report,null,2)+'\n';
if(process.argv.includes('--verify')){
 for(const q of [A,B])assert(q.file.equals(read(q.reports.file)));
 assert.equal(out,read('EXPORT.json','utf8'));
}else{
 for(const q of [A,B])write(q.reports.file,q.file,{flag:'wx'});
 write('EXPORT.json',out,{flag:'wx'});
}
console.log(B.reports.triangles,'authored+protected triangles /',B.reports.bytes,'bytes, exact loader round trip');

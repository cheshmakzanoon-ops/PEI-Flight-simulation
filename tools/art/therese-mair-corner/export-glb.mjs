/** Renderer-free glTF2 geometry/material export. Procedural Three GLSL intentionally not baked. */
import {makeMairExterior,LOCAL_DESIGN,MAIR_PROVENANCE} from './mair.ts';
import {writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const align=a=>(a+3)&~3;
const h=b=>createHash('sha256').update(b).digest('hex');
const path=process.argv[2]??'mair-exterior.glb';
const {group,dispose}=makeMairExterior({refined:false});
const asset={version:'2.0',generator:'original authored Three.js detached asset'};
const root={asset,scene:0,scenes:[{name:'Unmeasured historical form study',nodes:[0]}],
 nodes:[{name:group.name,children:[],extras:{...MAIR_PROVENANCE,units:'unitless interpretation; glTF consumer may choose its own exhibit scale'}}],
 meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
const sections=[],counts={};let length=0;
function encode(a,key){
 assert.equal(a.array.constructor.name,'Float32Array');
 const data=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
 const off=align(length);
 if(off>length)sections.push(Buffer.alloc(off-length));
 const view=root.bufferViews.length;root.bufferViews.push({buffer:0,byteOffset:off,byteLength:data.length,target:34962});
 sections.push(data);length=off+data.length;
 const access={bufferView:view,componentType:5126,count:a.count,type:a.itemSize===3?'VEC3':'VEC2'};
 if(key==='position'){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<a.array.length;i++){const k=i%3;lo[k]=Math.min(lo[k],a.array[i]);hi[k]=Math.max(hi[k],a.array[i]);}
  Object.assign(access,{min:lo,max:hi});
 }
 const idx=root.accessors.length;root.accessors.push(access);return idx;
}
for(const m of group.children){
 const g=m.geometry,k=m.userData.role,q=m.material, j=root.meshes.length;
 const material={name:q.name,pbrMetallicRoughness:{baseColorFactor:[...q.color.toArray(),1],metallicFactor:q.metalness,roughnessFactor:q.roughness},
  alphaMode:'OPAQUE',doubleSided:false};
 if(q.emissiveIntensity&&q.emissive.getHex())material.emissiveFactor=q.emissive.toArray().map(x=>x*q.emissiveIntensity);
 root.materials.push(material);
 counts[k]=g.attributes.position.count/3;
 root.meshes.push({name:k,primitives:[{attributes:{POSITION:encode(g.attributes.position,'position'),
  NORMAL:encode(g.attributes.normal,'normal'),TEXCOORD_0:encode(g.attributes.uv,'uv')},material:j,mode:4}]});
 root.nodes[0].children.push(j+1);
 root.nodes.push({name:m.name,mesh:j,extras:{role:k,ranges:m.userData.ranges}});
}
root.buffers=[{byteLength:length}];const mesh=Buffer.concat(sections);
assert.equal(mesh.byteLength,length);
function block(type,payload,pad){
 const n=align(payload.length),head=Buffer.alloc(8);
 head.writeUInt32LE(n,0);head.writeUInt32LE(type,4);
 return Buffer.concat([head,payload,Buffer.alloc(n-payload.length,pad)]);
}
const a=block(0x4E4F534A,Buffer.from(JSON.stringify(root)),32),b=block(0x004E4942,mesh,0);
const head=Buffer.alloc(12);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(12+a.length+b.length,8);
const glb=Buffer.concat([head,a,b]);write(path,glb,{flag:'wx'});
const receipt={scope:'Original detached geometry/material, not georeference, aerial paint or rendered proof',
 output:path,byteLength:glb.length,sha256:h(glb),roles:counts,triangles:Object.values(counts).reduce((a,b)=>a+b,0),detached:LOCAL_DESIGN,
 originalMeshSourceSHA256:h(Buffer.from(JSON.stringify(root.meshes))),textureCount:0,externalFiles:0,photoPixels:0,
 staticMaterialFallback:true};
console.log(JSON.stringify(receipt,null,2));dispose();

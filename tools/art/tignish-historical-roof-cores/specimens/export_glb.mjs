/** Deterministic offline glTF from the exact no-texture original Three.js meshes. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {makeTignishHistoricalRoofCore,TIGNISH_HISTORICAL_CORE_ORDINALS} from './historical-roof-core.ts';
const sha=x=>createHash('sha256').update(x).digest('hex');
const words=a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const align=n=>(n+3)&~3;
assert.equal(new Uint8Array(new Uint16Array([0x1234]).buffer)[0],0x34,'glTF needs an explicit little-endian host');
const ordinal=Number(process.argv[2]),name=process.argv[3];
assert(TIGNISH_HISTORICAL_CORE_ORDINALS.includes(ordinal)&&typeof name==='string');
const model=makeTignishHistoricalRoofCore(ordinal);assert(model);
try{
 const {group,parts}=model;
 const src={asset:{version:'2.0',generator:'Detached Three.js local roof-core proof'},scene:0,
  scenes:[{name:'Independent modeled interior; no world anchor',nodes:[0]}],
  nodes:[{name:group.name,children:[1,2],extras:group.userData}],meshes:[],bufferViews:[],accessors:[],materials:[],buffers:[]};
 const blocks=[];let size=0;
 const append=(a,tag)=>{
  const i=tag==='index';assert(a.array instanceof (i?Uint16Array:Float32Array));
  const byteOffset=align(size),data=words(a);
  blocks.push(Buffer.alloc(byteOffset-size),data);size=byteOffset+data.length;
  const view=src.bufferViews.push({buffer:0,byteOffset,byteLength:data.length,target:i?34963:34962})-1;
  const info={bufferView:view,componentType:i?5123:5126,count:a.count,type:i?'SCALAR':'VEC3'};
  if(tag==='P'){
   info.min=[0,1,2].map(k=>Math.min(...a.array.filter((v,j)=>j%3===k)));
   info.max=[0,1,2].map(k=>Math.max(...a.array.filter((v,j)=>j%3===k)));
  }
  return src.accessors.push(info)-1;
 };
 const mat=parts[0].material;
 src.materials.push({name:mat.name,alphaMode:'OPAQUE',doubleSided:false,
  pbrMetallicRoughness:{baseColorFactor:[...mat.color.toArray(),1],metallicFactor:mat.metalness,roughnessFactor:mat.roughness}});
 for(const [i,mesh] of parts.entries()){
  assert.equal(mesh.material,mat);
  const g=mesh.geometry;
  src.nodes.push({name:mesh.name,extras:mesh.userData,mesh:i});
  src.meshes.push({name:mesh.name,primitives:[{mode:4,material:0,attributes:{POSITION:append(g.attributes.position,'P'),NORMAL:append(g.attributes.normal,'N')},
   indices:append(g.index,'index')}]});
 }
 src.buffers.push({byteLength:size});
 const chunk=(raw,type,fill)=>{
  const head=Buffer.alloc(8),n=align(raw.length);head.writeUInt32LE(n,0);head.writeUInt32LE(type,4);
  return Buffer.concat([head,raw,Buffer.alloc(n-raw.length,fill)]);
 };
 const bytes=Buffer.concat(blocks);assert.equal(bytes.length,size);
 const J=chunk(Buffer.from(JSON.stringify(src)),0x4E4F534A,32),B=chunk(bytes,0x004E4942,0);
 const head=Buffer.alloc(12);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(J.length+B.length+12,8);
 const raw=Buffer.concat([head,J,B]);writeFileSync(name,raw,{flag:'wx'});
 console.log(JSON.stringify({subject:group.userData.subject,file:name,bytes:raw.length,sha256:sha(raw),
  roles:parts.map(x=>x.name),vertices:8,triangles:4,renderer:false,colorSurvey:false,worldAnchor:false},null,2));
}finally{model.dispose();}

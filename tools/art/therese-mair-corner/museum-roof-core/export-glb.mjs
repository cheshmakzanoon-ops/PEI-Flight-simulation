/** Deterministic renderer-free export from the exact Three mesh attributes. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {makeMairMuseumRoofCore} from './museum-roof-core.ts';
const h=b=>createHash('sha256').update(b).digest('hex');
const file=process.argv[2]??'museum-roof-core.glb',align=a=>(a+3)&~3;
assert.equal(new Uint8Array(new Uint16Array([0x1234]).buffer)[0],0x34,'glTF export needs little endian');
const model=makeMairMuseumRoofCore();assert(model);
const {group,parts,dispose}=model;
try {
 const json={asset:{version:'2.0',generator:'Q715 detached historical roof core, original Three geometry'},
  scene:0,scenes:[{name:'One local model, no world placement',nodes:[0]}],
  nodes:[{name:group.name,extras:group.userData,children:[1,2]}],meshes:[],
  materials:[],buffers:[],bufferViews:[],accessors:[]};
 const blocks=[];let byteLength=0;
 function store(a,key){
  const idx=key==='index';assert(a.array instanceof (idx?Uint16Array:Float32Array));
  const off=align(byteLength);if(off>byteLength)blocks.push(Buffer.alloc(off-byteLength));
  const raw=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength),len=raw.length;
  blocks.push(raw);byteLength=off+len;
  const view=json.bufferViews.push({buffer:0,byteOffset:off,byteLength:len,target:idx?34963:34962})-1;
  const out={bufferView:view,componentType:idx?5123:5126,count:a.count,type:idx?'SCALAR':a.itemSize===3?'VEC3':'VEC2'};
  if(key==='position'){
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   a.array.forEach((x,i)=>{const k=i%3;lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);});
   Object.assign(out,{min:lo,max:hi});
  }
  return json.accessors.push(out)-1;
 }
 const shared=parts[0].material;
 json.materials.push({name:shared.name,alphaMode:'OPAQUE',doubleSided:false,
  pbrMetallicRoughness:{baseColorFactor:[...shared.color.toArray(),1],metallicFactor:shared.metalness,roughnessFactor:shared.roughness}});
 for(const [i,m] of parts.entries()){
  const g=m.geometry;assert.equal(m.material,shared);
  const A=g.attributes;
  json.nodes.push({name:m.name,mesh:i,extras:m.userData});
  json.meshes.push({name:m.userData.role,primitives:[{attributes:{POSITION:store(A.position,'position'),
   NORMAL:store(A.normal,'normal'),TEXCOORD_0:store(A.uv,'uv')},indices:store(g.index,'index'),material:0,mode:4}]});
 }
 json.buffers.push({byteLength});
 const bin=Buffer.concat(blocks);assert.equal(bin.length,byteLength);
 function chunk(data,type,pad){
  const n=align(data.length),header=Buffer.alloc(8);
  header.writeUInt32LE(n,0);header.writeUInt32LE(type,4);
  return Buffer.concat([header,data,Buffer.alloc(n-data.length,pad)]);
 }
 const g=chunk(Buffer.from(JSON.stringify(json)),0x4e4f534a,32),b=chunk(bin,0x004e4942,0);
 const head=Buffer.alloc(12);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(head.length+g.length+b.length,8);
 const bytes=Buffer.concat([head,g,b]);writeFileSync(file,bytes,{flag:'wx'});
 const typed=Object.fromEntries(parts.map(m=>[m.userData.role,Object.fromEntries(
  Object.entries({...m.geometry.attributes,index:m.geometry.index}).map(([k,a])=>[k,h(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))]))]));
 console.log(JSON.stringify({output:file,bytes:bytes.length,sha256:h(bytes),typed,scope:'museum-only detached open 2020 roof interior prediction',
  sourceAuthority:group.userData.receipt,worldAnchor:false,neighbor:false,vertices:12,triangles:8,drawRoles:2,materialCount:1,
  rawPointPolygonCopies:0,renderer:false},null,2));
}finally{dispose();}

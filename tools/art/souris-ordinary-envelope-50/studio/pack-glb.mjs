import assert from 'node:assert/strict';
import {encodeRGB} from './png.mjs';
import {createHash} from 'node:crypto';
const H=b=>createHash('sha256').update(b).digest('hex');
export const raw=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const own=['position','normal','uv','color'];
const gltf=['POSITION','NORMAL','TEXCOORD_0','COLOR_0'];
const chunk=(a,type,pad=0)=>{
 const n=(a.length+3)&~3,h=Buffer.alloc(8);h.writeUInt32LE(n);h.writeUInt32LE(type,4);
 return Buffer.concat([h,a,Buffer.alloc(n-a.length,pad)]);
};
export function onlyGLB(model){
 assert.equal(new Uint8Array(new Uint16Array([0x5418]).buffer)[0],0x18);
 const nodes=[],meshes=[],materials=[],images=[],textures=[],accessors=[],bufferViews=[],blocks=[],trace=[];
 const builtMaterials=new Map(),builtTextures=new Map(),extensions=new Set();
 let ptr=0;
 const append=(b,target)=>{
  if(ptr%4){const pad=4-ptr%4;blocks.push(Buffer.alloc(pad));ptr+=pad;}
  const view={buffer:0,byteOffset:ptr,byteLength:b.length,...(target?{target}:undefined)};
  ptr+=b.length;blocks.push(b);return bufferViews.push(view)-1;
 };
 const packTexture=t=>{
  if(builtTextures.has(t))return builtTextures.get(t);
  const h=model.textures.get(t);assert(h,'texture has no readonly authored bytes');
  const data=h.data,len=h.width*h.height*3;assert.equal(data.length,len);
  const png=encodeRGB(data,h.width,h.height),texture={sampler:0,source:images.push({bufferView:append(png),mimeType:'image/png',name:t.name})-1};
  const i=textures.push(texture)-1;builtTextures.set(t,i);
  trace.push({name:t.name,width:h.width,height:h.height,raw:H(data),png:H(png)});
  return i;
 };
 const packMaterial=m=>{
  if(builtMaterials.has(m))return builtMaterials.get(m);
  assert(m.isMeshStandardMaterial&&!m.transparent&&m.opacity===1&&m.side===0);
  const p={baseColorFactor:[...m.color.toArray(),1],metallicFactor:m.metalness,roughnessFactor:m.roughness};
  const stored={name:m.name,alphaMode:'OPAQUE',doubleSided:false,pbrMetallicRoughness:p};
  if(m.map)p.baseColorTexture={index:packTexture(m.map)};
  if(m.roughnessMap){assert(!m.metalnessMap||m.metalnessMap===m.roughnessMap);p.metallicRoughnessTexture={index:packTexture(m.roughnessMap)};}
  if(m.normalMap){assert.equal(m.normalScale.x,m.normalScale.y);stored.normalTexture={index:packTexture(m.normalMap),scale:m.normalScale.x};}
  if(m.aoMap)stored.occlusionTexture={index:packTexture(m.aoMap),strength:m.aoMapIntensity};
  if(m.isMeshPhysicalMaterial){
   assert(m.metalness===0&&m.transmission===0&&m.clearcoat===0&&m.sheen===0&&m.iridescence===0&&m.emissive.getHex()===0);
   assert(Number.isFinite(m.ior)&&m.ior>=1&&m.ior<=2.5&&Number.isFinite(m.specularIntensity)&&m.specularIntensity>=0&&m.specularIntensity<=1);
   const ior='KHR_materials_ior',spec='KHR_materials_specular';
   extensions.add(ior);extensions.add(spec);
   stored.extensions={[ior]:{ior:m.ior},[spec]:{specularFactor:m.specularIntensity,specularColorFactor:m.specularColor.toArray()}};
  }
  const i=materials.push(stored)-1;builtMaterials.set(m,i);return i;
 };
 const bounds=[];
 for(const mesh of model.group.children){
  assert(mesh.isMesh&&mesh.position.lengthSq()===0&&mesh.rotation.x===0&&mesh.rotation.y===0&&mesh.rotation.z===0&&mesh.scale.toArray().every(x=>x===1));
  const g=mesh.geometry;assert(!g.index&&mesh.material.every(m=>m.isMaterial));
  const primitives=g.groups.map(q=>({mode:4,material:packMaterial(mesh.material[q.materialIndex]),
   attributes:Object.fromEntries(own.flatMap((s,j)=>{
    const a=g.attributes[s];if(!a)return[];
    const n=a.itemSize,count=q.count,w=a.array.subarray(n*q.start,n*(q.start+count));
    assert(w instanceof Float32Array&&w.length===n*count&&w.every(Number.isFinite));
    const acc={bufferView:append(raw(w),34962),componentType:5126,count,type:'VEC'+n};
    if(s==='position'){
     const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
     w.forEach((x,i)=>{min[i%3]=Math.min(min[i%3],x);max[i%3]=Math.max(max[i%3],x);});Object.assign(acc,{min,max});
    }
    return [[gltf[j],accessors.push(acc)-1]];
   }))}));
  bounds.push({name:mesh.name,vertex:g.attributes.position.count,primitives:primitives.length,position:H(raw(g.attributes.position.array))});
  nodes.push({mesh:meshes.push({name:mesh.name,primitives})-1,name:mesh.name,extras:mesh.userData});
 }
 assert(model.group.position.lengthSq()===0&&nodes.length>0&&nodes.length<8);
 const root=nodes.push({name:model.group.name,children:nodes.map((_,i)=>i),extras:model.group.userData})-1;
 const desc={asset:{version:'2.0',generator:'Detached Three.js relative-envelope architectural specimen'},scene:0,scenes:[{nodes:[root]}],
  nodes,meshes,materials,bufferViews,accessors,buffers:[{byteLength:ptr}],
  ...(extensions.size?{extensionsUsed:[...extensions].sort()}:{}),
  ...(textures.length?{textures,images,samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}]}:{})};
 const j=chunk(Buffer.from(JSON.stringify(desc)),0x4e4f534a,32),b=chunk(Buffer.concat(blocks),0x004e4942),h=Buffer.alloc(12);
 h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(j.length+b.length+12,8);
 const bytes=Buffer.concat([h,j,b]);assert(bytes.length<=5*1024*1024);
 const receipt={sha256:H(bytes),byteLength:bytes.length,groups:bounds,triangles:bounds.reduce((a,b)=>a+b.vertex/3,0),
  primitives:bounds.reduce((a,b)=>a+b.primitives,0),materials:trace,localOnly:true,nativeRender:false};
 return {bytes,receipt,desc};
}

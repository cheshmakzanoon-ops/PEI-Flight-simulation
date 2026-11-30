/** Renderer-free authored standard glTF, one independent asset per old panel. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {formFinishedFacade} from './finished-face.ts';
import {encodeRGB} from './png.mjs';
const H=x=>createHash('sha256').update(x).digest('hex');
const pin={
 'ancestry/deep-facade.ts':'437018ec247efaf5562e8190c63a225cecea86ac652897c27542f45ba1eee70d',
 'ancestry/profiles.generated.ts':'48e85d6e9cd7443cc7f95d1a3e41743714e05c889a9b48861422960282e5eb52',
 'ancestry/source.profiles.json':'a4aac8e3a7e18717249315484de718c33144f45690e2239c97d6620d122f95c9'
};
const start=(x=0)=>Buffer.alloc(x);
function raw(a){return Buffer.from(a.buffer,a.byteOffset,a.byteLength);}
const alg=['position','normal','uv','color'];
const names=['POSITION','NORMAL','TEXCOORD_0','COLOR_0'];
const mask=(n)=>Array.from({length:n},(_,i)=>i);
const chunk=(a,type,pad=0)=>{
 const count=(a.length+3)&~3;
 const h=start(8);h.writeUInt32LE(count);h.writeUInt32LE(type,4);
 return Buffer.concat([h,a,Buffer.alloc(count-a.length,pad)]);
};
export function buildFacadeGLB(row){
 for(const [f,s]of Object.entries(pin))assert.equal(H(readFileSync(new URL(f,import.meta.url))),s);
 assert.equal(new Uint8Array(new Uint16Array([0x5418]).buffer)[0],0x18);
 const model=formFinishedFacade(row);if(!model)return;
 try{
  const {atlas:A,mesh:m,oldCount,skins}=model;assert(A);
  const p=m.geometry, blocks=[],access=[],views=[];
  const material=m.material.map(x=>({name:x.name,alphaMode:'OPAQUE',doubleSided:false,
   pbrMetallicRoughness:{baseColorFactor:[...x.color.toArray(),1],metallicFactor:x.metalness,roughnessFactor:x.roughness}}));
  Object.assign(material[0].pbrMetallicRoughness,{baseColorTexture:{index:0},metallicRoughnessTexture:{index:2}});
  Object.assign(material[0],{normalTexture:{index:1,scale:m.material[0].normalScale.x},occlusionTexture:{index:2,strength:m.material[0].aoMapIntensity}});
  let ptr=0;
  const append=(b,target)=>{
   if(ptr%4){const pad=4-ptr%4;blocks.push(start(pad));ptr+=pad;}
   const bufferView=views.push({buffer:0,byteOffset:ptr,byteLength:b.length,...(target?{target}:undefined)})-1;
   ptr+=b.length;blocks.push(b);return bufferView;
  };
  const emit=(role,i,n)=>{
   const a=p.attributes[role],w=a.itemSize,words=a.array.subarray(i*w,(i+n)*w);
   assert(words instanceof Float32Array&&words.length===w*n);
   const idx={bufferView:append(raw(words),34962),componentType:5126,count:n,type:'VEC'+w};
   if(role==='position'){
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    words.forEach((f,j)=>{lo[j%3]=Math.min(lo[j%3],f);hi[j%3]=Math.max(hi[j%3],f);});
    Object.assign(idx,{min:lo,max:hi});
   }
   return access.push(idx)-1;
  };
  const prim=p.groups.map(g=>({mode:4,material:g.materialIndex,
   attributes:Object.fromEntries(alg.map((k,i)=>[names[i],emit(k,g.start,g.count)]))}));
  const maps=[];
  const images=[A.base,A.normal,A.roughAO].map((subject,i)=>{
   const png=encodeRGB(subject,A.width,A.height);const name=['base-color','tangent-normal','ao-roughness'][i];
   maps.push({name,format:'PNG RGB',width:A.width,height:A.height,sha256:H(png),unencodedRGB:H(subject),byteLength:png.length});
   return {bufferView:append(png),mimeType:'image/png',name};
  });
  const desc={asset:{version:'2.0',generator:'Original procedural Three.js architectural finish study'},
   scene:0,scenes:[{nodes:[0],name:m.name}],nodes:[{mesh:0,name:m.name,extras:m.userData}],
   meshes:[{name:m.name,primitives:prim}],materials:material,images,textures:mask(3).map(source=>({sampler:0,source})),
   samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],bufferViews:views,accessors:access,buffers:[{byteLength:ptr}]};
  const j=chunk(Buffer.from(JSON.stringify(desc)),0x4e4f534a,32),b=chunk(Buffer.concat(blocks),0x004e4942,0),h=start(12);
  h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(j.length+b.length+12,8);
  const bytes=Buffer.concat([h,j,b]);assert(bytes.length<6*1024*1024);
  const pos=p.attributes.position,norm=p.attributes.normal;
  const receipt={scope:'Detached local illustration only; exact inherited old outline/opening geometry, not site-known finish',row,
   material:m.name,byteLength:bytes.length,sha256:H(bytes),partCount:prim.length,
   originalOldVertexCount:oldCount,vertexCount:pos.count,triangles:pos.count/3,newTrimSkins:skins.length,
   originalPosition: H(raw(pos.array.subarray(0,oldCount*3))),originalNormal:H(raw(norm.array.subarray(0,oldCount*3))),
   framingDepthExtentM:[p.boundingBox.min.z,p.boundingBox.max.z],localXB:[p.boundingBox.min.x,p.boundingBox.max.x],
   localYB:[p.boundingBox.min.y,p.boundingBox.max.y],materials:maps,originalDataAgeClaim:false,
   topologyExpandBeyondSource:false,worldAnchor:false,siteInstall:false,photos:0,nativeRender:false};
  assert(receipt.triangles<4500&&receipt.partCount<=12);
  return {bytes,receipt};
 }finally{model.dispose();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const row=Number(process.argv[2]),out=process.argv[3],r=buildFacadeGLB(row);
 assert(out&&r,'not an issued detached row/output');
 writeFileSync(out,r.bytes,{flag:'wx'});console.log(JSON.stringify(r.receipt,null,2));
}

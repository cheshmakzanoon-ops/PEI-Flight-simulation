import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {deflateSync,inflateSync,crc32} from 'node:zlib';
import {finishSample,sourceRoles,chartPosition,roleList,BASEGLB_SHA,COURSE_M} from './materials.ts';
export const H=b=>createHash('sha256').update(b).digest('hex');
const raw=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
export const W=2048,Y=512,tw=512,th=128,edge=12;
export const paired={base:'east-193-inset-sheltered-course.glb',maps:['wall-base.png','wall-rough.png'],receipt:'FINISH.json'};
export function tile(side,role){return [((side*8+role)%4)*tw,Math.floor((side*8+role)/4)*th];}
const boot=async()=>await sourceRoles(read('original/ORIGINAL.json'));
function pngChunk(k,bytes){const h=Buffer.alloc(8),z=Buffer.alloc(4);h.writeUInt32BE(bytes.length,0);h.write(k,4,4);
 z.writeUInt32BE(crc32(Buffer.concat([h.subarray(4),bytes])));return Buffer.concat([h,bytes,z]);}
const magic=Buffer.from([137,80,78,71,13,10,26,10]);
function encodePNG(rgb){
 assert.equal(rgb.length,W*Y*3);const rows=Buffer.alloc((W*3+1)*Y),ih=Buffer.alloc(13);
 ih.writeUInt32BE(W,0);ih.writeUInt32BE(Y,4);ih[8]=8;ih[9]=2;
 for(let r=0;r<Y;r++)rgb.copy(rows,r*(W*3+1)+1,r*W*3,(r+1)*W*3);
 return Buffer.concat([magic,pngChunk('IHDR',ih),pngChunk('IDAT',deflateSync(rows,{level:9})),pngChunk('IEND',Buffer.alloc(0))]);
}
export function decodePNG(b){
 assert(b.subarray(0,8).equals(magic));let ip=8,w=0,h=0,tail=false,arr=[];
 while(ip<b.length){const n=b.readUInt32BE(ip),q=b.toString('ascii',ip+4,ip+8),v=b.subarray(ip+8,ip+8+n);
  assert.equal(b.readUInt32BE(ip+8+n),crc32(b.subarray(ip+4,ip+8+n)));
  if(q==='IHDR'){assert.equal(n,13);w=v.readUInt32BE(0);h=v.readUInt32BE(4);assert.deepEqual(Array.from(v.subarray(8)),[8,2,0,0,0]);}
  else if(q==='IDAT')arr.push(v);else if(q==='IEND')tail=true;else throw Error('Unexpected map chunk');
  ip+=12+n;
 }
 assert(tail&&ip===b.length&&w===W&&h===Y);const u=inflateSync(Buffer.concat(arr)),bpp=w*3,rgb=Buffer.alloc(w*h*3);
 assert.equal(u.length,(bpp+1)*h);for(let i=0;i<h;i++){assert.equal(u[i*(bpp+1)],0);u.copy(rgb,i*bpp,i*(bpp+1)+1,(i+1)*(bpp+1));}
 return rgb;
}
export function glb(raw){
 assert.equal(raw.toString('ascii',0,4),'glTF');
 const n=raw.readUInt32LE(12);assert.equal(raw.readUInt32LE(4),2);assert.equal(raw.readUInt32LE(8),raw.length);
 assert.equal(raw.readUInt32LE(16),0x4e4f534a);const end=n+20,j=JSON.parse(raw.toString('utf8',20,end));
 assert.equal(raw.readUInt32LE(end+4),0x004e4942);assert.equal(raw.readUInt32LE(end),raw.length-end-8);
 return {j,bin:raw.subarray(end+8)};
}
const round4=n=>(n+3)&~3;
function glbChunk(x,k,pad){const h=Buffer.alloc(8);h.writeUInt32LE(round4(x.length));h.writeUInt32LE(k,4);return Buffer.concat([h,x,Buffer.alloc(round4(x.length)-x.length,pad)]);}
function glbPack(j,data){const a=glbChunk(Buffer.from(JSON.stringify(j)),0x4e4f534a,32),b=glbChunk(data,0x004e4942,0),h=Buffer.alloc(12);
 h.write('glTF',0);h.writeUInt32LE(2,4);h.writeUInt32LE(12+a.length+b.length,8);return Buffer.concat([h,a,b]);}
export function lane(asset,i){const a=asset.j.accessors[i],v=asset.j.bufferViews[a.bufferView];
 assert(!v.byteStride&&!a.byteOffset&&!a.sparse);return asset.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);}
export function makeUV(src){
 const q=new Float32Array(660*2);
 for(let i=0;i<660;i++){
  const s=src.side[i],role=src.role[i],f=src.whole[s],[ix,iy]=tile(s,role),u=src.authored.uv[2*i],y=src.authored.uv[2*i+1];
  assert(u>=-1e-6&&u<=f.w+1e-6&&y>=-1e-6&&y<=f.top+1e-6);
  q[2*i]=(ix+edge+.5+u/f.w*(tw-2*edge-1))/W;
  q[2*i+1]=(iy+edge+.5+y/f.top*(th-2*edge-1))/Y;
 }
 return q;
}
function bake(src){
 const tex=Buffer.alloc(W*Y*3),mr=Buffer.alloc(W*Y*3);
 for(let side=0;side<2;side++)for(let role=0;role<8;role++){
  const [x,z]=tile(side,role),f=src.whole[side],du=f.w/(tw-2*edge-1),dy=f.top/(th-2*edge-1);
  for(let j=0;j<th;j++)for(let i=0;i<tw;i++){
   const u=Math.min(f.w,Math.max(0,(i-edge)*du)),y=Math.min(f.top,Math.max(0,(j-edge)*dy)),world=chartPosition(f,u,y);
   const m=finishSample(roleList[role],side,u,y,world[0],world[2],du,dy),idx=((j+z)*W+i+x)*3;
   tex[idx]=Math.round(m.srgb[0]*255);tex[idx+1]=Math.round(m.srgb[1]*255);tex[idx+2]=Math.round(m.srgb[2]*255);
   mr[idx]=255;mr[idx+1]=Math.round(m.roughness*255);mr[idx+2]=0;
  }
 }
 return [tex,mr].map(encodePNG);
}
export async function build(){
 const src=await boot(),old=read('original/east-193-inset.glb');assert.equal(H(old),BASEGLB_SHA);
 assert.equal(H(read('original/ORIGINAL.json')),'69d7849cf60313ed3166d717d770512d599f4904aa9945b2a483234452a008dc');
 const a=glb(old),j=a.j,originalProtected=structuredClone([j.nodes,j.scenes,j.meshes[0],j.materials[0]]);
 const t=j.meshes[1].primitives[0],oldRoleAttrs=structuredClone(t.attributes);
 assert.equal(t.material,1);assert.equal(j.meshes[0].primitives[0].material,0);
 for(const [name,key] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv'],['COLOR_0','color']]) assert(lane(a,t.attributes[name]).equals(raw(src.authored[key])),name);
 const data=[a.bin];let at=a.bin.length;
 const append=(q,target)=>{const pad=round4(at)-at;if(pad){data.push(Buffer.alloc(pad));at+=pad;}
  const n=j.bufferViews.push({buffer:0,byteOffset:at,byteLength:q.length,...(target?{target}:undefined)})-1;
  data.push(q);at+=q.length;return n;};
 const uv=makeUV(src),V=append(raw(uv),34962);
 t.attributes.TEXCOORD_1=j.accessors.push({bufferView:V,componentType:5126,count:660,type:'VEC2'})-1;
 // Preserve entire old color bytes/accessor for replay, but do not multiply old flat tint into a newly baked base material.
 delete t.attributes.COLOR_0;t.attributes._SOURCE_COLOR=oldRoleAttrs.COLOR_0;
 const images=bake(src);
 j.images=images.map((b,i)=>({bufferView:append(b),mimeType:'image/png',name:i?'authored linear roughness + neutral occlusion + dielectric metal zero':'authored sRGB weatherboard and window finish'}));
 j.samplers=[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}];j.textures=j.images.map((_,source)=>({sampler:0,source}));
 j.materials[1]={...j.materials[1],name:'Weathered board / pale trim / backed glazing, one opaque draw',pbrMetallicRoughness:{
  baseColorFactor:[1,1,1,1],baseColorTexture:{index:0,texCoord:1},metallicFactor:0,roughnessFactor:1,metallicRoughnessTexture:{index:1,texCoord:1}}};
 j.buffers[0].byteLength=at;
 assert.deepEqual([j.nodes,j.scenes,j.meshes[0],j.materials[0]],originalProtected);
 const file=glbPack(j,Buffer.concat(data)),newDoc=glb(file);assert(newDoc.bin.subarray(0,a.bin.length).equals(a.bin));
 const layout=Object.fromEntries(Object.entries(t.attributes).map(([k,n])=>[k,H(lane(newDoc,n))]));
 return {file,images,scope:{schema:1,source:BASEGLB_SHA,output:H(file),bytes:file.length,unchangedOldBinaryPrefix:H(a.bin),
  laneSHA:layout,maps:images.map((b,i)=>({file:paired.maps[i],sha256:H(b),decodedSHA:H(decodePNG(b)),width:W,height:Y})),
  noGeometryChange:true,oldTenTrianglesProtected:true,authoredTriangles:220,roles:{side0:roleList,side1:roleList},
  tileLayout:[tw,th],bleedGuardPixels:edge,courseM:COURSE_M,normalMap:false,opaque:true,confirmedNative:false}};
}
if(process.argv[1]?.endsWith('portable.mjs')){
 const out=await build(),json=JSON.stringify(out.scope,null,2)+'\n',names=[paired.base,...paired.maps,paired.receipt];
 const data=[out.file,...out.images,Buffer.from(json)];
 if(process.argv.includes('--verify'))for(let i=0;i<names.length;i++)assert(data[i].equals(read(names[i])),names[i]);
 else for(let i=0;i<names.length;i++)write(names[i],data[i],{flag:'wx'});
 console.log(json);
}

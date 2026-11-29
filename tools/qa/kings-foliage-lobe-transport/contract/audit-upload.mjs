/** The real r187 uploader issues calls to a strict recorder. No native GL, fake raster, or camera. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {makeAddressProbe,originalDataTexture,TABLE_SHA} from './data-textures.mts';
const [root,tableFile]=process.argv.slice(2);if(!root||!tableFile)throw Error('usage: node audit-upload.mjs REPO GENERATED_RGBA32F');
const bpath=path.dirname(createRequire(path.join(path.resolve(root),'package.json')).resolve('three')),pkg=path.resolve(bpath,'..');
const hash=b=>createHash('sha256').update(b).digest('hex');
const enginePins={'src/renderers/webgl/WebGLTextures.js':'954bb7dcbc2f508f6d995a649787d1a147b5a0692bb1f0b38362b9a906fe6ab4','src/renderers/webgl/WebGLUtils.js':'63b51eb813151817e52d9b2fcb9f91fee3f111f3924af71ec8337caf367ed740','src/textures/DataTexture.js':'2c2a008a69a4be320698f24dbea286de80e73a2aec4f5bb4ad88a4c2ecb0c9aa'};
for(const [n,v]of Object.entries(enginePins))assert.equal(hash(readFileSync(path.join(pkg,n))),v,n);
const load=n=>import(pathToFileURL(path.join(pkg,n)).href);
const T=await load('build/three.module.js');
const {WebGLTextures}=await load('src/renderers/webgl/WebGLTextures.js'),{WebGLUtils}=await load('src/renderers/webgl/WebGLUtils.js'),{WebGLProperties}=await load('src/renderers/webgl/WebGLProperties.js');
const gl={TEXTURE_2D:0x0de1,TEXTURE_3D:0x806f,TEXTURE_2D_ARRAY:0x8c1a,TEXTURE0:0x84c0,RGBA:0x1908,RGBA32F:0x8814,RED_INTEGER:0x8d94,R32UI:0x8236,FLOAT:0x1406,UNSIGNED_INT:0x1405,CLAMP_TO_EDGE:0x812f,NEAREST:0x2600,TEXTURE_WRAP_S:0x2802,TEXTURE_WRAP_T:0x2803,TEXTURE_MAG_FILTER:0x2800,TEXTURE_MIN_FILTER:0x2801,UNPACK_FLIP_Y_WEBGL:0x9240,UNPACK_PREMULTIPLY_ALPHA_WEBGL:0x9241,UNPACK_COLORSPACE_CONVERSION_WEBGL:0x9243,UNPACK_ALIGNMENT:0x0cf5,NONE:0};
const order=[],extensionsSeen=new Set(),memory={textures:0};let active=null,next=0;
gl.createTexture=()=>{const c={id:++next};order.push(['new',c.id]);return c;};
gl.deleteTexture=t=>order.push(['del',t.id]);
gl.texParameteri=(target,k,v)=>{assert.equal(target,gl.TEXTURE_2D);order.push(['parameter',active,k,v]);};
const state={
 bindTexture:(target,texture,slot)=>{assert.equal(target,gl.TEXTURE_2D);active=texture.id;order.push(['bind',active,slot]);},
 activeTexture:slot=>order.push(['active',slot]),pixelStorei:(k,v)=>order.push(['unpack',k,v]),
 texStorage2D:(target,levels,format,w,h)=>order.push(['allocate',active,target,levels,format,w,h]),
 texSubImage2D:(target,level,x,y,w,h,format,type,src)=>{assert.ok(ArrayBuffer.isView(src));order.push(['upload',active,target,level,x,y,w,h,format,type,src.constructor.name,src.byteLength,hash(Buffer.from(src.buffer,src.byteOffset,src.byteLength))]);}
};
const ext={has:k=>(extensionsSeen.add(k),false),get:k=>{throw Error('unexpected required extension: '+k);}};
const props=WebGLProperties(),tx=new WebGLTextures(gl,ext,state,props,{maxTextureSize:4096,getMaxAnisotropy:()=>1},WebGLUtils(gl,ext),{memory,render:{frame:0}});
const raw=readFileSync(tableFile),src=new Uint8Array(raw);
const t=await originalDataTexture(T,src);src[0]^=1;
await assert.rejects(()=>originalDataTexture(T,src),/changed original/);
await assert.rejects(()=>originalDataTexture(T,src.subarray(1)),/unsupported source/);
const m=makeAddressProbe(T);
let expected=0;for(let f=0;f<4;f++){const C=[8190,8190,26384,26384][f];for(let p=1;p<=C;p++){const word=m.image.data[expected],slot=expected%6,g=1+expected%511;assert.equal(word>>>31,1);assert.equal((word>>>30)&1,0);assert.equal((word>>>27)&7,slot);assert.equal((word>>>25)&3,f);assert.equal((word>>>16)&511,g);assert.equal(word&65535,p);expected++;}}assert.equal(expected,69148);assert.ok(m.image.data.subarray(expected).every(x=>x===0));
assert.equal(hash(Buffer.from(t.image.data.buffer)),TABLE_SHA);
const expectedAlloc=[[1,gl.RGBA32F],[2,gl.R32UI]],expectedUpload=[[1,gl.RGBA,gl.FLOAT,'Float32Array',1110016,TABLE_SHA],[2,gl.RED_INTEGER,gl.UNSIGNED_INT,'Uint32Array',277504,hash(Buffer.from(m.image.data.buffer))]];
const records=[];
for(const[v,z,slot]of[[t,0,0],[m,1,1]]){
 const start=order.length;tx.setTexture2D(v,slot);let first=order.slice(start);const [id,iformat]=expectedAlloc[z],[,f,type,kind,bytes,pin]=expectedUpload[z];
 assert.deepEqual(first.filter(r=>r[0]==='allocate'),[['allocate',id,gl.TEXTURE_2D,1,iformat,256,271]]);
 assert.deepEqual(first.filter(r=>r[0]==='upload'),[['upload',id,gl.TEXTURE_2D,0,0,0,256,271,f,type,kind,bytes,pin]]);
 assert.deepEqual(first.filter(r=>r[0]==='unpack'),[['unpack',gl.UNPACK_FLIP_Y_WEBGL,false],['unpack',gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false],['unpack',gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE],['unpack',gl.UNPACK_ALIGNMENT,4]]);
 assert.deepEqual(first.filter(r=>r[0]==='parameter'),[['parameter',id,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],['parameter',id,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],['parameter',id,gl.TEXTURE_MAG_FILTER,gl.NEAREST],['parameter',id,gl.TEXTURE_MIN_FILTER,gl.NEAREST]]);
 const secondAt=order.length;tx.setTexture2D(v,slot);assert.deepEqual(order.slice(secondAt),[['bind',id,gl.TEXTURE0+slot]]);
 records.push({role:z===0?'sampled direction/lobe table':'synthetic integer address transfer control',internalFormat:z===0?'RGBA32F':'R32UI',unit:slot,uploadedBytes:bytes,uploadedSourceSHA256:pin,element:kind,width:256,height:271,immutableStorageLevels:1,minMag:'NEAREST',unpackAlignment:4,flipY:false,premultiplyAlpha:false,colorConversion:'NONE',secondBindDidNotReupload:true});
}
assert.equal(memory.textures,2);t.dispose();m.dispose();assert.equal(memory.textures,0);assert.deepEqual(order.filter(r=>r[0]==='del'),[['del',1],['del',2]]);assert.equal(extensionsSeen.has('EXT_color_buffer_float'),false);
console.log(JSON.stringify({scope:'CPU ONLY: real pinned Three.js upload dispatcher to a call recorder, no driver, GLSL compilation, hardware sample or world image.',three:T.REVISION,enginePins,records,allValidAddressTags:expected,allZeroPaddingEntries:228,isolatedCallerMutation:true,deniedWrongOrTruncatedBytes:true,requestedExtensionObjects:[],extensionAvailabilityQueries:[...extensionsSeen].sort(),allAllocationsReleased:true,pass:true},null,2));

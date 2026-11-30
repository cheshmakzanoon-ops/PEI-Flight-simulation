/** Read the exported binary bytes independently of the generator.
 * No dependency on the mesh builder, renderer, material source, or WebGL. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {inflateSync} from 'node:zlib';
const H=b=>createHash('sha256').update(b).digest('hex');
const originalFit=read('src/mclean-upper-hip.generated.ts');
const originalFitFileSHA256='40e5b8bb4f031cb06a1e7d7b1017aaf683225a1cbf15eb0db166b4df036f68d7';
assert.equal(H(originalFit),originalFitFileSHA256);
const fit=JSON.parse(originalFit.toString('utf8').split('MCLEAN_UPPER_HIP=')[1].split(' as const')[0]);
const hipAsLocal=fit.indices.slice(6).flatMap(i=>{
 const [x,y,z]=fit.vertices[i];return [x,y-fit.baseY,z];
});
assert.equal(hipAsLocal.length,54);assert.equal(fit.baseY,23.8);
const hipReference=Buffer.alloc(4*hipAsLocal.length);
for(let i=0;i<hipAsLocal.length;i++)hipReference.writeFloatLE(hipAsLocal[i],i*4);
const originalFitVisibleLocalPositionSHA256=H(hipReference);
const expect={
  'near-overlay-control':936,'near-joined':1176,'mid-overlay-control':552,'mid-joined':688
};
const lanes={SCALAR:1,VEC2:2,VEC3:3}, sizes={5123:2,5126:4};
const rows=[];
for(const [name,triangles]of Object.entries(expect)){
  const bytes=read('out/mclean-inn-'+name+'.glb');
  assert.equal(bytes.subarray(0,4).toString('ascii'),'glTF');
  assert.equal(bytes.readUInt32LE(4),2);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const j=bytes.readUInt32LE(12),end=20+j,binAt=end+8;
  assert(j%4===0&&bytes.subarray(16,20).toString('ascii')==='JSON');
  const g=JSON.parse(bytes.subarray(20,end)),bin=bytes.subarray(binAt);
  assert.equal(bytes.readUInt32LE(end+4),0x004e4942);
  assert.equal(bytes.readUInt32LE(end),bin.length);
  assert.equal(g.buffers[0].byteLength,bin.length);
  assert(!g.buffers[0].uri&&!g.images[0].uri);
  assert.equal(g.asset.version,'2.0');
  assert.deepEqual(g.scenes[g.scene].nodes,[0]);
  assert.deepEqual(Object.keys(g.nodes[0]).sort(),['mesh','name']);
  assert.equal(g.extras.drawingNotMounted,true);
  assert.equal(g.extras.scope.stockMount,false);
  assert.equal(g.extras.scope.asBuilt,false);
  assert.equal(g.extras.scope.photoPixels,false);
  const vf=g.bufferViews.map((v,i)=>{
    assert.equal(v.buffer,0);
    assert(v.byteOffset%4===0&&v.byteLength>0&&v.byteOffset+v.byteLength<=bin.length);
    if(i)assert(v.byteOffset>=g.bufferViews[i-1].byteOffset+g.bufferViews[i-1].byteLength);
    return bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);
  });
  const arr=(i,type,ctype)=>{
    const a=g.accessors[i],b=vf[a.bufferView];
    assert(a.type===type&&a.componentType===ctype&&a.byteOffset===0&&!a.normalized&&!a.sparse);
    assert.equal(b.length,a.count*lanes[type]*sizes[ctype]);
    return {a,b,n:Array.from({length:a.count*lanes[type]},(_,j)=>ctype===5126?b.readFloatLE(j*4):b.readUInt16LE(j*2))};
  };
  let hip,maxNormalDrift=0,minArea=Infinity,sum=0;
  const primitives=[];
  for(const p of g.meshes[g.nodes[0].mesh].primitives){
    assert.equal(p.mode,4);
    const m=g.materials[p.material];assert(m&&m.alphaMode===undefined&&m.doubleSided===undefined);
    const pos=arr(p.attributes.POSITION,'VEC3',5126);
    const norm=arr(p.attributes.NORMAL,'VEC3',5126);
    const col=arr(p.attributes.COLOR_0,'VEC3',5126);
    const idx=arr(p.indices,'SCALAR',5123);
    assert.equal(pos.a.count,norm.a.count);assert.equal(pos.a.count,col.a.count);
    assert(pos.n.every(Number.isFinite)&&col.n.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
    for(let axis=0;axis<3;axis++){
      const s=pos.n.filter((_,k)=>k%3===axis);
      assert.equal(pos.a.min[axis],Math.min(...s));assert.equal(pos.a.max[axis],Math.max(...s));
    }
    let uv=false;
    if(p.attributes.TEXCOORD_0!==undefined){
      assert(p.material===0&&m.pbrMetallicRoughness.baseColorTexture.index===0);
      const u=arr(p.attributes.TEXCOORD_0,'VEC2',5126);
      assert.equal(pos.a.count,u.a.count);assert(u.n.every(Number.isFinite));uv=true;
    } else assert.notEqual(p.material,0);
    assert.equal(Math.min(...idx.n),idx.a.min[0]);assert.equal(Math.max(...idx.n),idx.a.max[0]);
    for(let k=0;k<norm.n.length;k+=3){
      const drift=Math.abs(Math.hypot(...norm.n.slice(k,k+3))-1);
      assert(drift<=2e-6);maxNormalDrift=Math.max(maxNormalDrift,drift);
    }
    assert(idx.n.every(x=>x<pos.a.count)&&idx.a.count%3===0);
    if(p.material===0)hip=H(Buffer.concat(idx.n.slice(0,18).map(i=>pos.b.subarray(i*12,(i+1)*12))));
    for(let k=0;k<idx.n.length;k+=3){
      const [a,b,c]=idx.n.slice(k,k+3).map(x=>pos.n.slice(x*3,x*3+3));
      const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
      const q=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
      assert(q>1e-10,'clipped or quantized glTF zero triangle');minArea=Math.min(minArea,q);
    }
    sum+=idx.a.count/3;primitives.push({material:p.material,faces:idx.a.count/3,shadedVertices:pos.a.count,uv});
  }
  assert.equal(sum,triangles);assert.equal(sum,g.extras.triangles);
  assert.equal(hip,g.extras.exactSixHipPositionSHA256);
  assert.equal(hip,originalFitVisibleLocalPositionSHA256);
  const image=g.images[g.textures[0].source];assert.equal(image.mimeType,'image/png');
  const png=vf[image.bufferView];
  assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  const imageChunks=[],zip=[];let offset=8;
  while(offset<png.length){
    const size=png.readUInt32BE(offset),tag=png.subarray(offset+4,offset+8).toString('ascii');
    const data=png.subarray(offset+8,offset+8+size);
    imageChunks.push(tag);
    if(tag==='IHDR')assert.deepEqual([data.readUInt32BE(0),data.readUInt32BE(4),data[8],data[9]],[128,128,8,2]);
    if(tag==='IDAT')zip.push(data);
    offset+=12+size;
  }
  assert.equal(offset,png.length);
  assert.deepEqual(imageChunks,['IHDR','IDAT','IEND']);
  const raw=inflateSync(Buffer.concat(zip));assert.equal(raw.length,128*(1+3*128));
  assert(Array.from({length:128},(_,i)=>raw[(1+3*128)*i]).every(b=>b===0));
  rows.push({name,bytes:bytes.length,artifactSHA256:H(bytes),exactSixHipPositionSHA256:hip,
    identicalGeneratedImageSHA256:H(png),primitives,triangles,minAreaM2:minArea,maxNormalDrift});
}
assert.equal(new Set(rows.map(x=>x.exactSixHipPositionSHA256)).size,1);
assert.equal(new Set(rows.map(x=>x.identicalGeneratedImageSHA256)).size,1);
assert.deepEqual(rows.map(x=>x.primitives.length),[3,4,3,4]);
console.log(JSON.stringify({method:'four binary container, model, sampled position/min/max, exact index/hip reconstruction, embedded PNG, no scene transform and scope checks',originalFitFileSHA256,originalFitVisibleLocalPositionSHA256,rows},null,2));

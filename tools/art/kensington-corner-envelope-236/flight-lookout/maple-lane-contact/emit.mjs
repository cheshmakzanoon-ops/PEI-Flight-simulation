import {createHash}from'node:crypto';
import {writeFileSync as write, mkdirSync as mkdir}from'node:fs';
import {gzipSync}from'node:zlib';
import{fixture}from'./fixture.mjs';
const {q}=await fixture(),H=b=>createHash('sha256').update(b).digest('hex');
const parts=q.support,bits={},w=process.argv.includes('--emit');
if(w)mkdir('payload',{recursive:true});
const rgba=(tag,a,n)=>{const raw=Buffer.from(a.buffer,a.byteOffset,a.byteLength),data=gzipSync(raw,{level:9});
 bits[tag]={rawSha:H(raw),bytes:raw.length,sha:H(data),compressedBytes:data.length,count:a.length/n,components:n,type:a.constructor.name};
 if(w)write('payload/'+tag+'.gz',data);
};
for(const [kind,g] of [['neutral',q.neutral],['raised',q.raised]]){
 for(const l of ['position','normal','uv','mapleRoadbedChart']){
  const a=g.getAttribute(l);rgba(kind+'-'+l+'.f32le',a.array,a.itemSize);
 }
 rgba(kind+'-indices.u16le',g.index.array,1);
}
rgba('original-indices.u16le',q.originalIndices(),1);
console.log(JSON.stringify({authority:'Detached road mesh unchanged; rails/floor separated; actual GLSL/native proof not claimed.',
 scope:q.metrics,geometry:{neutralMeshTriangles:q.neutral.index.count/3,raisedMeshTriangles:q.raised.index.count/3,positions:q.raised.getAttribute('position').count,extraDraws:0,
 renderOnly:true,privateNoAuthority:true,textureBytes:0,expectedExtraTerrainVec4:true},
 parts:parts,innerSkirts:q.innerSkirts,bits},null,2));q.dispose();

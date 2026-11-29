import fs from 'node:fs';import assert from 'node:assert/strict';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';import*as T from'three';
import{Terrain}from'./src/sim/terrain.ts';import{Roads,decodeRoads}from'./src/render/roads.ts';import{gravelPilot}from'./src/render/aggregate.ts';
const j=p=>JSON.parse(fs.readFileSync(p)),hash=b=>createHash('sha256').update(b).digest('hex'),buf=p=>gunzipSync(fs.readFileSync(p)),target=j('selected.json');const source=buf('public/world/roads.bin.gz'),digest=hash(source),data=Uint8Array.from(source).buffer,rows=decodeRoads(data);assert.equal(digest,'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');const h=buf('public/world/height.bin.gz'),terrain=new Terrain(j('public/world/terrain.json'),new Int16Array(h.buffer,h.byteOffset,h.length/2));const r=await Roads.create(new T.Scene(),terrain,undefined,undefined,undefined,undefined,{data,roads:rows,digest,montagueVerified:false},undefined,gravelPilot(),true);
// A synchronous drift witness for the stock material hook source used in the renderer's library probe.
function hookStamp(m){let v={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(v,undefined);const s=v.vertexShader+'\0'+v.fragmentShader;let a=2166136261,b=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=(Math.imul(b,33)^c)>>>0;}return [s.length,(a>>>0).toString(16),(b>>>0).toString(16)].join(':');}
const capt=new Map(),type={lines:1,zebra:2,ladder:3},F=Math.fround;
for(const q of target){let [row,s,flags]=q.nrn,rw=rows[row];assert.equal(rw.flags,flags);let a=rw.points[s],b=rw.points[s+1],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz),g=Math.ceil(L/500);assert(Math.abs(q.nativeSegmentLength-L)<.0001);
 for(let j=0;j<g;j++){const p=j/g,t=(j+1)/g,x0=a.x+dx*p,z0=a.z+dz*p,x1=a.x+dx*t,z1=a.z+dz*t,X=x1-x0,Z=z1-z0,len=Math.hypot(X,Z),w=[2,2.8,3.6,4.8,6.4][flags&7],rx=Z*w/len,rz=-X*w/len,K=Math.ceil(len/28);
  const key=Math.floor((x0+x1)/10000)+','+Math.floor((z0+z1)/10000),tile=r.tiles.get(key);assert(tile);
  for(let k=0;k<K;k++){
   if(Math.min((j+(k+1)/K)*L/g,q.span[1])-Math.max((j+k/K)*L/g,q.span[0])<=-.4)continue;
   if(!capt.has(key)){const mesh=r.mesh(tile);capt.set(key,{tile,geo:mesh.geometry,p:mesh.geometry.attributes.position,material:mesh.material.customProgramCacheKey(),hook:hookStamp(mesh.material),records:[],used:new Set});}
   const c=capt.get(key),{x:ox,z:oz}=tile,P=c.p,p0=k/K,t1=(k+1)/K,x=x0+p0*X-ox,z=z0+p0*Z-oz,u=x0+t1*X-ox,v=z0+t1*Z-oz;
   const pair=[[x+rx,z+rz],[x-rx,z-rz],[u+rx,v+rz],[u+rx,v+rz],[x-rx,z-rz],[u-rx,v-rz]].map(a=>a.map(F));const pulled=[];
   for(let base=0;base<P.count;base+=6){if(pair.every(([gx,gz],o)=>P.getX(base+o)===gx&&P.getZ(base+o)===gz))pulled.push(base);}
   assert.equal(pulled.length,1,'native source owner unique');let start=pulled[0];assert(!c.used.has(start));c.used.add(start);
   const [cx,cz,ax,az,H,halfWidth]=q.art;assert.equal(halfWidth,1.2);const W=Buffer.alloc(169);W.writeUInt32LE(start);for(let i=0;i<18;i++)W.writeFloatLE(P.array[start*3+i],4+4*i);
   [cx-ox,cz-oz,ax,az,H].forEach((v,o)=>W.writeFloatLE(v,76+4*o));W.writeUInt8(type[q.style],96);for(let k=0;k<18;k++)W.writeFloatLE(c.geo.attributes.normal.array[start*3+k],97+4*k);c.records.push({row,originalSegment:s,first:j,substep:k,way:q.way,tag:q.style,center:q.art.slice(0,2),size:q.art.slice(4),start,encoded:W.toString('base64')});
  }
 }
}
let dataOut={},evidence={};for(let [key,c]of capt){
 const rows=c.records.sort((a,b)=>a.start-b.start),bytes=Buffer.concat(rows.map(p=>Buffer.from(p.encoded,'base64')));dataOut[key]=[c.p.count,c.material,c.hook,bytes.toString('base64')];evidence[key]={count:c.p.count,original:Object.fromEntries(Object.entries(c.geo.attributes).map(([k,a])=>[k,hash(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))])),material:c.material,mappedPanels:rows.map(({encoded,...r})=>r),extraGPUBytes:c.p.count,vertexUniformPayloadBytes:12*6*4};}
fs.writeFileSync('../mapped-crossings.generated.ts','// Physical renderer registration adapted from OSM contributors (ODbL), the Statistics Canada NRN and NRCan terrain (OGL Canada).\n// See data/odbl/mapped-crossings. Each certified six-vertex panel stores its original Float32 positions/normals and local metre basis.\nexport const CROSSING_TILES:Readonly<Record<string,readonly [number,string,string,string]>>='+JSON.stringify(dataOut,null,1)+';\n');
fs.writeFileSync('../tile-geometry.json',JSON.stringify(evidence,null,1)+'\n');console.log(Object.fromEntries(Object.entries(evidence).map(([k,e])=>[k,[e.count,e.mappedPanels.length,e.extraGPUBytes]])));

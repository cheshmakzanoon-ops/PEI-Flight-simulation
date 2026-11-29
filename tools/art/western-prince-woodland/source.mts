import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
const [repo,archive,out='source.json']=process.argv.slice(2);
const h=(b:ArrayBufferView)=>createHash('sha256').update(b).digest('hex');
const pins:Record<string,string>={'src/render/vegetation.ts':'7204270d7dc5cdb2827f550a6d314274ac2370b8492d2fb8479ec94e40917b23','src/render/stock-crown-program.ts':'8b4a7c4a6c5e3818c8bc36931d444b158b4e209233c6ca847e9138a6886dce39','src/sim/tree-layout.ts':'fb13ce88f8e4d7e5c55cd0aa667df77c7961d4f07c0418614fb84af2dfd6c225','src/sim/tree-clearance.generated.ts':'5c8dbd8fad3a624050726a91afd6614b6a334eaaf122e987a6050fea31d3ce5a','tools/art/build_canopy.py':'e79128a34a68ae378712589e2fb6a2472288edad35c9f9edd0b83f57b5eb5885','public/world/woodland/stream-v1/index.json':'5878c49f6a6c2cb896606c07be2d2943586edad10f45871116d36ef88d716efe','public/world/buildings/index.json':'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0'};
const pin=(b:Buffer,sha:string)=>{assert.equal(h(b),sha);return b};
const get=(p:string)=>read(repo+'/'+p);
for(const [file,hash] of Object.entries(pins))pin(get(file),hash);
const ab=(b:Buffer)=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const json=(a:Buffer)=>JSON.parse(a.toString('utf8'));
const imports=(p:string)=>import(pathToFileURL(repo+'/'+p).href);
const [{Terrain},{Cover},{Vegetation},{ForestStream},{project},{decodeRoads}]=await Promise.all([
 imports('src/sim/terrain.ts'),imports('src/sim/cover.ts'),imports('src/render/vegetation.ts'),imports('src/sim/forest-stream.ts'),imports('src/sim/geo.ts'),imports('src/render/roads.ts')]);
const floorMeta=json(get('public/world/terrain.json')),coverMeta=json(get('public/world/cover.json'));
const height=pin(gunzipSync(get('public/world/'+floorMeta.file)), '661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const cov=gunzipSync(pin(get('public/world/'+coverMeta.file),'46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863'));
const t=new Terrain(floorMeta,new Int16Array(ab(height))),c=new Cover(coverMeta.width,coverMeta.height,cov);
const toPhysical=json(pin(read(archive+'/receipt.json'),'67b35abc5b849ad7135a2f67d86fe439337e4681fb3d7e6920a07539ac983470')).routes['west-signed-rise-audit'].frames;
const groundFiles={p:'0bb1ac4226713ee86b7122d5cba7b98c79f73f4d5b319f71274eeefd46d3ce07',i:'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa'};
const P=new Float32Array(ab(pin(read(archive+'/300-old-p.f32'),groundFiles.p))),E=new Uint16Array(ab(pin(read(archive+'/300-old-i.u16'),groundFiles.i)));
pin(read(archive+'/650-old-p.f32'),groundFiles.p);pin(read(archive+'/650-old-i.u16'),groundFiles.i);
assert.deepEqual(toPhysical['300'].baseline.model,toPhysical['650'].baseline.model);
assert.equal(P.length,12769*3);assert.equal(E.length,75264);
const M=toPhysical['300'].baseline.model as number[],ori=[-53600,0,-16400];
const world=Array.from({length:P.length/3},(_,i)=>[P[3*i]+M[12],P[3*i+1],P[3*i+2]+M[14]]);
const context=[-53932,-16647,-53323,-16125],focus=[-53792,-16453,-53528,-16287];
const inside=(b:number[],x:number,z:number)=>x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3];
const hit=(a:number[],b:number[])=>a[0]<=b[2]&&a[1]<=b[3]&&b[0]<=a[2]&&b[1]<=a[3];
const bbox=(a:number[][])=>[Math.min(...a.map(p=>p[0])),Math.min(...a.map(p=>p[2])),Math.max(...a.map(p=>p[0])),Math.max(...a.map(p=>p[2]))];
const faces:{f:number;p:number[][];b:number[]}[]=[];
for(let i=0;i<E.length;i+=3){
 const p=[world[E[i]],world[E[i+1]],world[E[i+2]]],b=bbox(p);if(hit(b,context))faces.push({f:i/3,p,b});
}
function surface(x:number,z:number){
 for(const {p:[a,b,c],b:d} of faces)if(inside(d,x,z)){
  const q=((b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]));
  const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/q,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/q;
  if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)return u*a[1]+v*b[1]+(1-u-v)*c[1];
 }
 throw Error('Missing stock facet sample: '+x+','+z);
}
const fw='public/world/woodland/stream-v1/',cat=get(fw+'index.json'),idx=json(cat);
const wanted=idx.tiles.find((v:{id:string})=>v.id==='7-8');assert(wanted);
const pack=idx.packs[wanted.pack],whole=get(fw+pack.file);
assert.equal(whole.length,pack.bytes);
const part=whole.subarray(wanted.offset,wanted.offset+wanted.bytes),decoded=pin(gunzipSync(part,{maxOutputLength:104976}),wanted.sha256);assert.equal(decoded.length,104976);
const shim=async(url:RequestInfo|URL,init?:RequestInit)=>{
 const n=new URL(String(url)).pathname.split('/').pop();
 if(n==='index.json')return new Response(cat);
 const range=new Headers(init?.headers).get('Range');
 if(n===pack.file&&range===`bytes=${wanted.offset}-${wanted.offset+wanted.bytes-1}`)return new Response(part,{status:206,headers:{'Content-Range':`bytes ${wanted.offset}-${wanted.offset+wanted.bytes-1}/${pack.bytes}`}});
 return new Response(null,{status:404});
};
const fs=new ForestStream('http://offline.invalid/',shim);
await fs.warm((context[0]+context[2])/2,(context[1]+context[3])/2);
const stand=fs.captureHeightPlan('7-8',wanted.sha256);assert(stand);
const owner=Object.assign(Object.create(Vegetation.prototype),{t,cover:c,roofBits:new Uint32Array(8),
 forestStream:{height(x:number,z:number,alt:number,v:number){const s=stand.height(x,z,v);return s||alt;}}});
const road=decodeRoads(ab(pin(gunzipSync(get('public/world/roads.bin.gz')),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1')));
const roadBoxes:number[][]=[];
for(const r of road)for(let i=1;i<r.points.length;i++){
 const [a,b]=[r.points[i-1],r.points[i]],m=11;const q=[Math.min(a.x,b.x)-m,Math.min(a.z,b.z)-m,Math.max(a.x,b.x)+m,Math.max(a.z,b.z)+m];
 if(hit(q,context))roadBoxes.push(q);
}
const build=json(get('public/world/buildings/index.json')),bpack=pin(get('public/world/buildings/tiles.pack'),'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557');
const buildBoxes:number[][]=[];
for(const v of build.tiles){
 const [w,s,e,n]=v.bounds,a=project(w,n),b=project(e,s);
 if(!hit([a.x,a.z,b.x,b.z],context))continue;
 const rows=json(gunzipSync(pin(bpack.subarray(v.offset,v.offset+v.bytes),v.sha256)));
 for(const f of rows.features){
  const q=bbox(f.footprint.map(([lon,lat]:number[])=>{const p=project(lon,lat);return[p.x,0,p.z]}));
  q[0]-=2;q[1]-=2;q[2]+=2;q[3]+=2;if(hit(q,context))buildBoxes.push(q);
 }
}
const dw=(t.right-t.left)/c.width,dh=(t.bottom-t.top)/c.height;
const cell=(x:number,z:number)=>[Math.floor((x-t.left)/dw),Math.floor((z-t.top)/dh)];
const [ca,cb]=cell(context[0]-90,context[1]-90),[cc,cd]=cell(context[2]+90,context[3]+90);
const raw:number[]=[];
for(let j=cb;j<=cd;j++)for(let i=ca;i<=cc;i++){let k=(j*c.width+i)*2;raw.push(c.bytes[k],c.bytes[k+1])}
const dry=(box:number[])=>{
 const [x0,z0]=cell(box[0],box[1]),[x1,z1]=cell(box[2],box[3]);
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
  const k=(j*c.width+i)*2;
  if(c.bytes[k]!==10)return false;
  for(let g=-1;g<=1;g++)for(let f=-1;f<=1;f++)if(c.bytes[k+(g*c.width+f)*2+1]<232)return false;
 }
 return !roadBoxes.some(b=>hit(b,box))&&!buildBoxes.some(b=>hit(b,box));
};
const roots:{key:string;row:number[];grade:number;envelope:number[];eligible:boolean;why:string}[]=[];
const count:Record<string,number>={};
let maxSeat=-Infinity,minSeat=Infinity;
for(let j=Math.floor(context[1]/192);j<=Math.floor(context[3]/192);j++)for(let i=Math.floor(context[0]/192);i<=Math.floor(context[2]/192);i++){
 const rows=Vegetation.prototype.tile.call(owner,i,j) as Float32Array;
 for(let s=0;s<rows.length;s+=8){
  const [x,y,z,H,W,F,tone,slot]=rows.subarray(s,s+8);if(!inside(context,x,z))continue;
  const grade=surface(x,z),r=W/2+1.01,r0= Math.max(H*1.25+12,r);
  const min=Math.min(...faces.filter(f=>hit(f.b,[x-r0,z-r0,x+r0,z+r0])).flatMap(f=>f.p.map(p=>p[1])));
  const down=Math.max(0,y+H-min)+.06;
  const env=[x-r,z-r,x+r+down*.60/.74,z+r+down*.31/.74];
  const why=!inside(focus,x,z)?'context':!stand.height(x,z,.5)?'missing EFI':!dry(env)?'categorical/source exclusion':(grade-y<0||grade-y>=H*.20)?'root seat':'art';
  count[why]=(count[why]??0)+1;
  if(why==='art'){minSeat=Math.min(minSeat,grade-y);maxSeat=Math.max(maxSeat,grade-y)}
  roots.push({key:`${Math.floor(x/12)}:${Math.floor(z/12)}`,row:[x,y,z,H,W,F,tone,slot],grade,envelope:env,eligible:why==='art',why});
 }
}
const baseA=toPhysical['300'].baseline,baseB=toPhysical['650'].baseline;
const cams=[baseA,baseB].map((a,k)=>{const {camera:v,projection:p}=a, inv=new T.Matrix4().fromArray(v).invert();return {id:k?'650':'300',distance:toPhysical[k?'650':'300'].d,v,p,eye:inv.elements.slice(12,15)}});
writeFileSync(out,JSON.stringify({
 scope:'Westerly Prince detached art only from actual old terrain/cameras; original procedural roots reconstructed (not a native draw roster and no photography used)',
 base:execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),pins,
 source:{land:'NRCan atlas CGVD2013 resampled and independently old N112 renderer typed data',landCover:'ESA WorldCover 2021 10m regridded by this project to about 47m; only broad old class10 support',stand:'EFI2020 licensed OGL PEI, 20m model stand; W and individual positions/variants synthetic',roads:'existing pinned NRN road points',building:'existing pinned AEB OGL game clearance and pack',roadBoxes,buildBoxes,forest:{id:'7-8',chunkWire:h(part),chunkDecoded:h(decoded),pack:h(whole)},groundFiles},
 cameras:cams,focus,context,origin:ori,viewport:[1080,700],grid:{x:t.left+ca*dw,z:t.top+cb*dh,w:cc-ca+1,h:cd-cb+1,dx:dw,dz:dh,rg:raw},
 terrain:{triangleOrdinals:faces.map(q=>q.f),position:faces.flatMap(q=>q.p.flatMap(p=>p.map((v,i)=>v-ori[i])))},roots,eligibility:{count,artRootSeatM:[minSeat,maxSeat]}})+'\n');
console.log({count,artRootSeatM:[minSeat,maxSeat],focus,oldFaces:faces.length,roads:roadBoxes.length,builds:buildBoxes.length,efi:wanted.sha256});

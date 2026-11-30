import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {registerHooks} from 'node:module';
import * as T from 'three';
const repo=resolve(process.argv[2]),out=resolve(process.argv[3]);
const cfg=JSON.parse(read(new URL('./PRELOCK.json',import.meta.url)));
const H=x=>createHash('sha256').update(x).digest('hex');
const base=url(repo+'/src/').href;
registerHooks({load(u,c,n){const r=n(u,c);return u.startsWith(base)&&r.source?{...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:r;}});
const asset=p=>read(resolve(repo,'public/world',p)),json=p=>JSON.parse(asset(p)),bin=p=>gunzipSync(asset(p));
const buf=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
const arr=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);
const imp=p=>import(url(resolve(repo,'src',p)).href);
const [{Roads,decodeRoads},{RoadPavement},{gravelPilot},{World},{Terrain},{Cover},{SITES,RUNWAYS},
 {spawn,step,FIXED_STEP,neutral},{COASTAL_SPECS},{WORLD_COLS,WORLD_ROWS},
 {CROSSING_TILES},{decodeSidewalks},{decodeParkingSurfaces},{decodeConfederationTrail},
 {SIDEWALKS},{MAPPED_PARKING},{CONFEDERATION_TRAIL},{regularRoadGround}]=await Promise.all(
 ['render/roads.ts','render/road-pavement.ts','render/aggregate.ts','render/world.ts','sim/terrain.ts','sim/cover.ts','sim/places.ts',
 'sim/flight.ts','sim/coastal-surveys.generated.ts','sim/coastal-terrain.ts','render/mapped-crossings.generated.ts',
 'render/sidewalks.ts','render/parking-surfaces.ts','render/confederation-trail.ts','render/sidewalks.generated.ts',
 'render/parking-surfaces.generated.ts','render/confederation-trail.generated.ts','render/road-contact.ts'].map(imp));
const R=bin('roads.bin.gz'),tm=json('terrain.json'),h=bin(tm.file),cm=json('cover.json'),mask=bin(cm.file);
const roadHash='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
assert.equal(H(R),roadHash);
assert.equal(H(h),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(H(mask),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
assert.equal(H(R.subarray(cfg.sourceNRN.packedOffset,cfg.sourceNRN.packedOffset+cfg.sourceNRN.length)),cfg.sourceNRN.sourceBytesSHA256);
const terrain=new Terrain(tm,new Int16Array(arr(h))),cover=new Cover(cm.width,cm.height,new Uint8Array(arr(mask))),roads=decodeRoads(arr(R));
assert.equal(roads.length,19465);
assert.equal(roads[cfg.sourceNRN.ordinal].flags,cfg.sourceNRN.flags);
const scene=new T.Scene();
const r=await Roads.create(scene,terrain,undefined,undefined,undefined,undefined,{data:arr(R),roads,digest:roadHash,montagueVerified:false},undefined,gravelPilot(),true);
// Call the actual original stock emission. No crossings for this generated
// tile; do not treat non-target peers' roadSurface as generic unverified gravel.
const tile=r.tiles.get(cfg.owners.road);assert(tile);
assert.equal(CROSSING_TILES[cfg.owners.road],undefined);
const road=r.mesh(tile,[],false),g=road.geometry,roadOrigin=road.position.toArray();
assert.deepEqual(roadOrigin,[-12500,0,27500]);
assert.equal(road.material.customProgramCacheKey(),'pei-road-surface-v3-pavement|mapped-aggregate-b1');
assert.equal(g.index,null);
const {position:P,normal:N,color:C,roadSurface:A}=g.attributes;
assert(P.array instanceof Float32Array&&N.array instanceof Float32Array&&C.array instanceof Float32Array&&A.array instanceof Int8Array&&A.normalized);
const [{x:ax,z:az},{x:bx,z:bz}]=roads[cfg.sourceNRN.ordinal].points;
assert.equal(roads[cfg.sourceNRN.ordinal].points.length,2);
const dx=bx-ax,dz=bz-az,n=Math.ceil(Math.hypot(dx,dz)/500),chunks=[];
for(let j=0;j<n;j++){
 const p=j/n,q=(j+1)/n;
 const x0=ax+p*dx,z0=az+p*dz,x1=ax+q*dx,z1=az+q*dz,V=x1-x0,W=z1-z0,L=Math.hypot(V,W);
 assert.equal([Math.floor((x0+x1)/2/5000),Math.floor((z0+z1)/2/5000)].join(','),cfg.owners.road);
 const px=W*3.6/L,pz=-V*3.6/L,m=Math.ceil(L/28);
 const starts=[];for(let s=0;s<tile.segments.length;s+=5)
  if(tile.segments.slice(s,s+5).every((w,i)=>w===[x0,z0,x1,z1,10][i]))starts.push(s);
 // This independently confirms the row is present and uniquely registered.
 // Projected road station scan below requires unique typed positions too.
 assert.equal(starts.length,1);
 chunks.push({x0,z0,x1,z1,V,W,px,pz,m});
}
const f32=Math.fround;
const rows=[];
for(const [j,k] of cfg.sourceNRN.chunkStations){
 const {x0,z0,V,W,px,pz,m}=chunks[j],p=k/m,q=(k+1)/m;
 assert(k>=0&&k<m);
 const x=x0+p*V,z=z0+p*W,u=x0+q*V,v=z0+q*W;
 assert(terrain.isLand((x+u)*.5,(z+v)*.5));
 const py=terrain.meshElevation(x,z)+.55,qy=terrain.meshElevation(u,v)+.55;
 const lx=x-tile.x,lz=z-tile.z,lu=u-tile.x,lv=v-tile.z;
 const words=[lx+px,py,lz+pz,lx-px,py,lz-pz,lu+px,qy,lv+pz,
  lu+px,qy,lv+pz,lx-px,py,lz-pz,lu-px,qy,lv-pz].map(f32);
 const hit=[];
 for(let s=0;s<P.count;s+=6)if(words.every((w,i)=>Object.is(w,P.array[s*3+i])))hit.push(s);
 assert.equal(hit.length,1,'Unique exact old quads');
 const start=hit[0];
 assert.deepEqual([...A.array.subarray(start*2,(start+6)*2)],[127,64,-127,64,127,64,127,64,-127,64,-127,64]);
 assert(start%6===0&&(!rows.length||rows.at(-1).start+6===start));
 rows.push({j,k,start,centre:[[x,z],[u,v]],vertices:[0,1,2,3,4,5].map(i=>Array.from(P.array.subarray((start+i)*3,(start+i+1)*3)))});
}
const first=rows[0].start,last=rows.at(-1).start+6;
assert.equal(last-first,42);
for(let q=1;q<rows.length;q++)for(const [i,j] of [[2,0],[5,1]])assert.deepEqual(rows[q-1].vertices[i],rows[q].vertices[j],'Stock whole common station');
assert(first>=6&&last+6<=P.count);
const from=v=>g.attributes[v].array,select=(n,i=first,j=last)=>buf(from(n).subarray(i*g.attributes[n].itemSize,j*g.attributes[n].itemSize));
const old=X=>X.map(p=>[p[0]+tile.x,p[2]+tile.z]),xz=rows.flatMap(a=>old(a.vertices));
const bb=(points,pad=0)=>[Math.min(...points.map(x=>x[0]))-pad,Math.min(...points.map(x=>x[1]))-pad,Math.max(...points.map(x=>x[0]))+pad,Math.max(...points.map(x=>x[1]))+pad];
const bounds=bb(xz),meet=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
const [i,j]=cfg.owners.terrain.split('-').map(Number),w=(terrain.right-terrain.left)/WORLD_COLS,d=(terrain.bottom-terrain.top)/WORLD_ROWS;
const x0=terrain.left+i*w,z0=terrain.top+j*d;
assert(!COASTAL_SPECS.some(a=>a.tileX===i&&a.tileZ===j));
const ground=World.prototype.patch.call({terrain,mat:new T.ShaderMaterial()},x0,z0,w,d,112);
const fg=ground.geometry,fo=ground.position.toArray();
assert.deepEqual(Object.keys(fg.attributes).sort(),['normal','position','uv']);
assert.equal(fg.index.count,75264);
const edgeClearance=Math.min(bounds[0]-x0,x0+w-bounds[2],bounds[1]-z0,z0+d-bounds[3]);
assert(edgeClearance>=cfg.owners.minOriginalTileEdgeM);
const texCells=(T,X)=>{
 const [a,b]=terrain.uv(...X);
 return [Math.floor(a*T.width-.5),Math.floor(b*T.height-.5)];
};
const [a0,b0]=texCells(cover,[bounds[0],bounds[1]]),[a1,b1]=texCells(cover,[bounds[2],bounds[3]]);
let minCode=255,nCover=0;
const landKinds=new Map();
for(let y=b0;y<=b1+1;y++)for(let x=a0;x<=a1+1;x++){
 const at=(y*cover.width+x)*2,d=cover.bytes[at+1];
 landKinds.set(cover.bytes[at],(landKinds.get(cover.bytes[at])??0)+1);
 minCode=Math.min(minCode,d);nCover++;
}
assert((minCode-128)*2>=cfg.owners.coverMinSignedDryM);
const worldRunway=RUNWAYS.map(r=>bb([[r.p.x,r.p.z],[r.q.x,r.q.z]],r.width+18));
assert(worldRunway.every(b=>!meet(bounds,b)));
const checkpoints=cfg.qualification.firstTravelWindows.map(([u,v])=>[u,v-.001]);
const site=SITES.find(v=>v.id===cfg.qualification.route);
assert(site);
const surface=(x,z)=>{const land=cover.legacyDistance(terrain,x,z)>=0;return {land,runway:false,height:terrain.contactHeight(x,z,land)};};
const frames=[];
for(const [a,b] of checkpoints){
 for(const target of [a,(a+b)/2,b]){
  const f=spawn(site,surface),[x,z]=[f.x,f.z];
  let k=0;
  for(;k<3600&&Math.hypot(f.x-x,f.z-z)<target;k++)step(f,neutral,surface,FIXED_STEP);
  const camera=new T.PerspectiveCamera(53,1080/700,.08,350000),dx=Math.sin(f.heading),dz=-Math.cos(f.heading);
  camera.position.set(f.x-16.8*dx,f.y+4.2,f.z-16.8*dz);
  camera.lookAt(f.x+7.8*dx,f.y+1.18+Math.sin(f.pitch)*4.5,f.z+7.8*dz);
  camera.updateMatrixWorld(true);
  frames.push({dist:Math.hypot(f.x-x,f.z-z),f:[f.x,f.y,f.z],idealEye:camera.position.toArray(),
   P:camera.projectionMatrix.toArray(),V:camera.matrixWorldInverse.toArray(),heading:f.heading,
   suitableForNativePhotoClaim:false});
 }
}
const readPeer=stamp=>{
 const data=bin(stamp.asset.replace(/^world\//,''));
 assert.equal(H(data),stamp.decodedSha256??stamp.rawSha256??stamp.sha256??stamp.rawSHA??stamp.decodedSha);
 return data;
};
const walks=decodeSidewalks(arr(readPeer(SIDEWALKS))),parks=decodeParkingSurfaces(arr(readPeer(MAPPED_PARKING))),
 trails=decodeConfederationTrail(arr(readPeer(CONFEDERATION_TRAIL)));
const hardscape=Object.fromEntries([['walks',walks],['parking',parks],['trail',[...trails.values()]]].map(([k,v])=>[k,{allOwners:v.length,overlapOwners:v.filter(q=>meet(bounds,q.box)).map(q=>q.id??q.key)}]));
// Test current road peer quads by their real stock typed clipping, not 5km
// AABBs or endpoint only. Adjacent exact row neighbors are intentionally
// enrolled solely for continuity checks, no pose/actor deletion.
const nearby=[];
for(const [owner,t] of r.tiles){
 if(Math.abs(t.x-tile.x)>5000||Math.abs(t.z-tile.z)>5000)continue;
 const mesh=owner===cfg.owners.road?road:r.mesh(t,[],false),p=mesh.geometry.attributes.position.array;
 for(let s=0;s<p.length/3;s+=6){
  if(owner===cfg.owners.road&&s>=first&&s<last)continue;
  const xyz=Array.from({length:6},(_,i)=>[p[(s+i)*3],p[(s+i)*3+1],p[(s+i)*3+2]]);
  const points=xyz.map(p=>[p[0]+t.x,p[2]+t.z]);
  if(!meet(bb(points,.05),bounds))continue;
  nearby.push({owner,start:s,origin:[t.x,0,t.z],vertices:xyz});
 }
 if(mesh!==road)mesh.geometry.dispose();
}
const naive=regularRoadGround(terrain),fP=fg.attributes.position.array,fE=fg.index.array;
const groundPoint=i=>[fP[i*3]+fo[0],fP[3*i+1],fP[3*i+2]+fo[2]];
const facets=[];
for(let k=0;k<fE.length;k+=3){
 const ids=Array.from(fE.subarray(k,k+3)),q=ids.map(groundPoint);
 if(meet(bounds,bb(q.map(p=>[p[0],p[2]]),.01)))facets.push({primitive:k/3,index:ids});
}
assert(facets.length>0&&facets.length<=75);
const cross=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
const height=(a,b,c,x,z)=>{
 const T=[x,0,z],div=cross(a,b,c);
 return (cross(T,b,c)*a[1]+cross(a,T,c)*b[1]+cross(a,b,T)*c[1])/div;
};
let solverResidual=0;
for(const f of facets){
 const [a,b,c]=f.index.map(groundPoint);
 for(const [x,z] of [[(a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3],[a[0],a[2]],[b[0],b[2]],[c[0],c[2]]])
  solverResidual=Math.max(solverResidual,Math.abs(height(a,b,c,x,z)-naive(x,z)));
}
assert(solverResidual<.00002);
const staged={},emit=(name,a)=>{
 write(resolve(out,name),buf(a),{flag:'wx'});staged[name]={sha256:H(buf(a)),length:a.length,content:a.constructor.name};
};
for(const n of ['position','normal','color','roadSurface'])emit('road-'+n+'.bin',from(n));
for(const n of ['position','normal','uv'])emit('ground-'+n+'.bin',fg.attributes[n].array);
emit('ground-index.bin',fg.index.array);
const probe={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
road.material.onBeforeCompile(probe,undefined);
emit('road-hook-V.glsl',Buffer.from(probe.vertexShader));
emit('road-hook-F.glsl',Buffer.from(probe.fragmentShader));
const receipt={schema:'green-bay-road-source-replay-v1',base:cfg.revision,sources:{road:roadHash,terrain:H(h),cover:H(mask)},
 route:{id:site.id,start:site,firstWindows:cfg.qualification.firstTravelWindows,poseStatus:'neutral CPU ideal eye only',frames},
 bounds,cover:{minCode,signedDryM:(minCode-128)*2,taps:nCover,class:[...landKinds]},
 road:{tile:cfg.owners.road,normalVersion:N.version,origin:roadOrigin,wholeVertexCount:P.count,subspan:[first,last],rows,materialHook:road.material.customProgramCacheKey(),
  vertexNormalized:A.normalized,width:7.2,projectedSource:roads[cfg.sourceNRN.ordinal].points,sourcePeerQuads:nearby,
  selectedTypedHashes:Object.fromEntries(Object.keys(g.attributes).map(n=>[n,H(select(n))])),
  adjacent:[first-6,last].map(o=>({start:o,vertices:Array.from({length:6},(_,i)=>[...P.array.subarray(3*(o+i),3*(o+i+1))])}))},
 receiver:{tile:cfg.owners.terrain,origin:fo,x0,z0,w,d,seamClearanceM:edgeClearance,exactSourceVertexCount:fg.attributes.position.count,exactSourceIndexCount:fg.index.count,
   sourceStatus:'actual World.patch isolated unstitched mesh; not a live/linked floor epoch or detail-ready assertion',facets,barycentricVsRegularRoadGroundMaxResidualM:solverResidual},
 protectedHardscape:{crossingRegistered:false,runwaysOverlap:0,stockContourOrGradeSiteActive:false,rawAssets:hardscape},staged};
write(resolve(out,'STOCK-EXACT.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({bounds,roadOrigin,span:receipt.road.subspan,whole:receipt.road.wholeVertexCount,receiverOrigin:fo,hardscape,solverResidual,nearby:nearby.map(p=>[p.owner,p.start]),edgeClearance,cover:receipt.cover},null,2));

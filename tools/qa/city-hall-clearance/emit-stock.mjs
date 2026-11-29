import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const [repo,out]=process.argv.slice(2); const at=p=>pathToFileURL(repo+'/'+p);
const {Scene}=await import(at('node_modules/three/build/three.module.js'));
const {Terrain}=await import(at('src/sim/terrain.ts'));
const {Cover}=await import(at('src/sim/cover.ts'));
const {COASTAL_SPECS}=await import(at('src/sim/coastal-surveys.generated.ts'));
const {WORLD_COLS,WORLD_ROWS}=await import(at('src/sim/coastal-terrain.ts'));
const {Roads,decodeRoads}=await import(at('src/render/roads.ts'));
const {gravelPilot}=await import(at('src/render/aggregate.ts'));
const {decodeSidewalks,sidewalkGeometry,sidewalkGrid}=await import(at('src/render/sidewalks.ts'));
const {SIDEWALKS}=await import(at('src/render/sidewalks.generated.ts'));
const {project,ORIGIN,METRES_PER_LON,METRES_PER_LAT}=await import(at('src/sim/geo.ts'));
const read=f=>readFileSync(repo+'/public/world/'+f),unzip=f=>gunzipSync(read(f));
const hash=b=>createHash('sha256').update(b).digest('hex');
const raw=unzip('roads.bin.gz'),data=Uint8Array.from(raw).buffer,h=unzip('height.bin.gz');
const ground=new Terrain(JSON.parse(read('terrain.json').toString()),new Int16Array(h.buffer,h.byteOffset,h.length/2));
const roads=await Roads.create(new Scene(),ground,undefined,undefined,undefined,undefined,{data,roads:decodeRoads(data),digest:hash(raw),montagueVerified:false},undefined,gravelPilot(),true);
const subject=project(-63.129555,46.23530),range=105;
const cm=JSON.parse(read('cover.json').toString()),cd=unzip('cover.bin.gz');
const cover=new Cover(cm.width,cm.height,Uint8Array.from(cd));
let minCover=Infinity,cuts=0;
const allowed=(x,z)=>{
 const d=cover.distance(ground,x,z);minCover=Math.min(minCover,d);
 const [u,v]=ground.uv(x,z);
 const allow=d>.3&&!COASTAL_SPECS.some(q=>Math.floor(u*WORLD_COLS)===q.tileX&&Math.floor(v*WORLD_ROWS)===q.tileZ);
 if(!allow)cuts++;
 return allow;
};
const roadsOut=[],walkOut=[];
for(const [key,tile]of roads.tiles){
 if(Math.hypot(tile.x-subject.x,tile.z-subject.z)>11000)continue;
 const m=roads.mesh(tile);if(!m)continue;
 const p=m.geometry.getAttribute('position'),flags=m.geometry.getAttribute('roadSurface');
 for(let i=0;i<p.count;i+=3){
  const tri=[0,1,2].map(j=>[m.position.x+p.getX(i+j),p.getY(i+j),m.position.z+p.getZ(i+j)]);
  if(tri.some(r=>Math.abs(r[0]-subject.x)<range&&Math.abs(r[2]-subject.z)<range))
   roadsOut.push({key,tri,first:i,surface:flags?.array[2*i+1]??null});
 }
 m.geometry.dispose();
}
const s=unzip(SIDEWALKS.asset),walk=decodeSidewalks(Uint8Array.from(s).buffer),g=sidewalkGrid(ground);
for(const t of walk){
 if(t.box[0]>subject.x+range||t.box[2]<subject.x-range||t.box[1]>subject.z+range||t.box[3]<subject.z-range)continue;
 const m=sidewalkGeometry(t,g,allowed);const p=m.geometry.attributes.position;
 for(let i=0;i<m.top;i+=3){
  const tri=[0,1,2].map(j=>[t.ox+p.getX(i+j),t.oz+p.getZ(i+j)]);
  if(tri.some(r=>Math.abs(r[0]-subject.x)<range&&Math.abs(r[1]-subject.z)<range))walkOut.push({key:t.id,tri,first:i});
 }
 m.geometry.dispose();
}
writeFileSync(out,JSON.stringify({scope:'Actual stock road emitter and Standard sidewalk top-cap emitter under the base coast mask and regular profile. Projection is not a proposed foundation.',sourceHash:{road:hash(raw),walk:hash(s),terrain:hash(h),cover:hash(cd)},allowedWitness:{minCover,cuts},projection:{lon:ORIGIN.lon,lat:ORIGIN.lat,metresLon:METRES_PER_LON,metresLat:METRES_PER_LAT},subject,roads:roadsOut,walk:walkOut}));
console.log({roads:roadsOut.length,walk:walkOut.length,keys:[...new Set(roadsOut.map(r=>r.key))]});

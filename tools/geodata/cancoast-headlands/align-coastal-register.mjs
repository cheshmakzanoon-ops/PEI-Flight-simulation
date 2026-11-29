/** Independent geometric proximity screen. No point is a license for current shader material. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
const [root,lockPath,input,output]=process.argv.slice(2);
const url=name=>pathToFileURL(resolve(root,name));
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=readFileSync(lockPath),pin=JSON.parse(raw);
const inputBytes=readFileSync(input), candidate=JSON.parse(inputBytes);
const rows=candidate['pei-atlas-extent'];assert.ok(rows?.length>1000);
const [{project,geographic},{Terrain},{Cover}]=await Promise.all(['geo','terrain','cover'].map(n=>import(url('src/sim/'+n+'.ts'))));
const rawFile=name=>readFileSync(url('public/world/'+name)), m=name=>JSON.parse(rawFile(name+'.json'));
const ts=m('terrain'),cs=m('cover');
assert.deepEqual(ts.bounds,cs.bounds);assert.deepEqual(ts.bounds,pin.geographicBounds);
const terr=gzip(ts.file),cr=gzip(cs.file);
function gzip(name){return gunzipSync(rawFile(name));}
assert.equal(sha(terr),ts.sha256);assert.equal(sha(cr),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const T=new Terrain(ts,Int16Array.from({length:terr.length/2},(_,i)=>terr.readInt16LE(2*i))),C=new Cover(cs.width,cs.height,cr);
const cfg=pin.sampling, w=cfg.normalOffsetsGameM[1];
assert.deepEqual(cfg.normalOffsetsGameM,[-w,w]);assert.ok(w>0);
const rooms=new Map(), allPieces=[], rawCounts=new Map(), reasons={offStockCentre:0,noOpposedSides:0,notOriginalPeiMask:0,notPositivePeiLand:0,exactDuplicates:0};
const adj=cfg.continuityNoGapsLargerThanM, pkey=pts=>pts.map(q=>q.toFixed(4)).join(':');
const fmt=(q,n=3)=>Number(q.toFixed(n));
const aggregate=(cat,delta)=>{const q=rawCounts.get(cat)??{originalClippedGameM:0,qualifiedGameM:0,qualifiedPieces:0};q.originalClippedGameM+=delta;rawCounts.set(cat,q);return q;};
function qualifying(x,z,dx,dz){
 const signed=C.legacyDistance(T,x,z);if(Math.abs(signed)>cfg.maxAbsoluteStockCenterDistanceM){reasons.offStockCentre++;return;}
 const pl=C.legacyDistance(T,x+dx*w,z+dz*w),pr=C.legacyDistance(T,x-dx*w,z-dz*w);
 if(Math.sign(pl)===Math.sign(pr)||Math.min(Math.abs(pl),Math.abs(pr))<cfg.minimumAbsoluteSignedOppositeSideM){reasons.noOpposedSides++;return;}
 const s=Math.sign(pl), land=[x+s*dx*w,z+s*dz*w],wet=[x-s*dx*w,z-s*dz*w];
 if(!T.isLand(...land)||T.isLand(...wet)){reasons.notOriginalPeiMask++;return;}
 const y=T.atlasElevation(...land);
 if(!Number.isFinite(y)||y<=0){reasons.notPositivePeiLand++;return;}
 return {signed,y};
}
const unique=new Set();
for(const row of rows){
 assert.ok(Number.isInteger(row.number)&&row.number>0&&typeof row.material==='string'&&row.segment.length===2);
 const [a,b]=row.segment.map(ll=>project(...ll)),dx=b.x-a.x,dz=b.z-a.z, l=Math.hypot(dx,dz);
 assert.ok(l>0&&l<20000&&Number.isFinite(l));
 const cat=aggregate(row.material,l),k=Math.ceil(l/cfg.pieceMaximumLengthGameM);
 for(let i=0;i<k;i++){
  const [u,v]=[i/k,(i+1)/k],p=[a.x+u*dx,a.z+u*dz],q=[a.x+v*dx,a.z+v*dz],x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
  const name=[pkey(p),pkey(q)].sort().join('/');
  if(unique.has(row.material+':'+name)){reasons.exactDuplicates++;continue;}
  unique.add(row.material+':'+name);
  const pass=qualifying(x,z,dz/l,-dx/l);if(!pass)continue;
  const piece={cat:row.material,p,q,length:l/k,row:row.number,signed:pass.signed,landHeight:pass.y,id:allPieces.length};
  allPieces.push(piece);cat.qualifiedGameM+=l/k;cat.qualifiedPieces++;
 }
}
const parent=Int32Array.from({length:allPieces.length},(_,i)=>i);
const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
function joinEndpoint(group,where,newId){
 const [x,z]=where, dx=Math.floor(x/adj),dz=Math.floor(z/adj);
 for(let a=dx-1;a<=dx+1;a++)for(let b=dz-1;b<=dz+1;b++){
  for(const [ox,oz,id] of rooms.get(group+'/'+a+'/'+b)??[]){
   if(Math.hypot(x-ox,z-oz)<=adj)parent[find(id)]=find(newId);
  }
 }
 const key=group+'/'+dx+'/'+dz;const old=rooms.get(key)??[];old.push([x,z,newId]);rooms.set(key,old);
}
for(const e of allPieces){joinEndpoint(e.cat,e.p,e.id);joinEndpoint(e.cat,e.q,e.id);}
const bin=new Map();
for(const e of allPieces){const k=find(e.id);const pool=bin.get(k)??[];pool.push(e);bin.set(k,pool);}
const long=[];
for(const parts of bin.values()){
 const sum=parts.reduce((a,b)=>a+b.length,0);if(sum<cfg.minimumConnectedCandidateLengthM)continue;
 const x=parts.reduce((a,b)=>a+(b.p[0]+b.q[0])*b.length/2,0)/sum,
       z=parts.reduce((a,b)=>a+(b.p[1]+b.q[1])*b.length/2,0)/sum;
 const {lat,lon}=geographic(x,z);
 const Ys=parts.map(p=>p.landHeight).sort((p,q)=>p-q);
 long.push({class:parts[0].cat,pieces:parts.length,sourceRecords:[...new Set(parts.map(p=>p.row))].sort((a,b)=>a-b),
  clipLengthNominalM:fmt(sum),centreWgs84:[fmt(lon,7),fmt(lat,7)],
  drySideStockAltitudeM:[fmt(Ys[0]),fmt(Ys[Math.floor(Ys.length/2)]),fmt(Ys.at(-1))]});
}
long.sort((p,q)=>q.clipLengthNominalM-p.clipLengthNominalM||p.class.localeCompare(q.class)||p.sourceRecords[0]-q.sourceRecords[0]);
function summed(v){return Array.from(rawCounts).sort((a,b)=>a[0].localeCompare(b[0])).map(([className,row])=>({
 class:className,originalClippedGameM:fmt(row.originalClippedGameM),qualifiedGameM:fmt(row.qualifiedGameM),qualifiedPieces:row.qualifiedPieces,
 groupsAtLeast300M:v.filter(r=>r.class===className).length}));}
const out={scope:'Historical CanCoast provincial graphic fit enquiries, not a shoreline, current substrate ownership, water level, source imagery, or product revision. Source bbox before stock gate includes neighbours; qualified side looks only at game PEI land map. Lengths count screened source structure, not surveyed unique coast.',
 prelockSHA:sha(raw),historicalGeometrySHA:sha(inputBytes),pin,
 stock:{terrain:sha(terr),cover:sha(cr)},summary:{sourceSegments:rows.length,qualifiedPieces:allPieces.length,linkedGroupsAtLeast300M:long.length,reasons},
 classes:summed(long),longestHistoricalReaches:long.slice(0,30)};
writeFileSync(output,JSON.stringify(out,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(out.summary));

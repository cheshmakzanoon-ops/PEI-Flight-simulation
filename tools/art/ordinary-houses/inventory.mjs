/** Exact signed atlas census. Dimensional classes are development targets,
 * not actual use, address, routes, house style or surveyed building condition. */
import {readFileSync as read} from 'node:fs';
import {gunzipSync as gunzip} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
const repo=resolve(process.argv[2]),from=p=>import(url(join(repo,'src',p)).href);
const [{project},{HOME_FORMS},{FARM_PROFILES},{ROOF_TONES}]=await Promise.all(
 ['sim/geo.ts','render/home-envelopes.generated.ts','render/farm-shells.generated.ts','render/roof-tone.generated.ts'].map(from));
const p=join(repo,'public/world/buildings'),H=b=>createHash('sha256').update(b).digest('hex');
const index=read(join(p,'index.json')),m=JSON.parse(index),b=read(join(p,m.file));
if(H(b)!=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557')throw Error('foreign atlas');
const records=Object.create(null),total={rows:0,dimensionalDetachedCandidates:0,homeTable:0,farmTable:0,roofToneTable:0,noThreeListedTables:0};
const all=new Map(),seen=new Set();
for(const t of m.tiles){
 if(seen.has(t.id))throw Error('duplicate tile');seen.add(t.id);
 const wire=b.subarray(t.offset,t.offset+t.bytes);if(H(wire)!==t.sha256)throw Error('wire hash changed');
 const {features}=JSON.parse(gunzip(wire));if(features.length!==t.count)throw Error('tile count changed');
 const slots=(list)=>new Set((list[t.id]??[]).map(row=>row[0]));
 const roads=slots(ROOF_TONES),home=slots(HOME_FORMS),farm=slots(FARM_PROFILES),r={rows:features.length,
  dimensionalDetachedCandidates:0,homeTable:home.size,farmTable:farm.size,roofToneTable:roads.size,noThreeListedTables:0};
 for(let i=0;i<features.length;i++){
  const f=features[i];
  if(!home.has(i)&&!farm.has(i)&&!roads.has(i))r.noThreeListedTables++; else continue;
  if(f.footprint.length<4||f.footprint.length>8||f.holes?.length||
    f.height<3.25||f.height>10.75)continue;
  const q=f.footprint.map(x=>project(...x));let area=0, orth=0,min=Infinity,max=0,good=true;
  for(let j=0;j<q.length;j++){
   const a=q[j],n=q[(j+1)%q.length],m=q[(j+2)%q.length];
   const ax=n.x-a.x,az=n.z-a.z,bx=m.x-n.x,bz=m.z-n.z,d=Math.hypot(ax,az),e=Math.hypot(bx,bz);
   if(!d||!e){good=false;break;}
   area+=a.x*n.z-a.z*n.x;orth+=Math.abs(ax*bx+az*bz)/(d*e);min=Math.min(d,min);max=Math.max(d,max);
  }
  area=Math.abs(area)/2;
  if(good&&area>=45&&area<=235&&min>=2.2&&max<=27&&orth/q.length<.23){
   r.dimensionalDetachedCandidates++;
   if(f.height<5.4)all.set('low',1+(all.get('low')??0));
   else if(f.height<7.2)all.set('medium',1+(all.get('medium')??0));
   else all.set('taller',1+(all.get('taller')??0));
  }
 }
 for(const key in total)total[key]+=r[key];records[t.id]=r;
}
if(Object.values(records).length!==m.tiles.length)throw Error('incomplete');
console.log(JSON.stringify({scope:'Exact ordinary signed model atlas census; spatial dimensional groups only, not current site/architectural type or actual production coverage.',
 atlas:H(b),index:H(index),tileCount:m.tiles.length,total,heightBins:Object.fromEntries(all),
 knownSample:{kensington:records.q032122,souris:records.q130331},
 caveat:'Named facade, fitted roofs, partial masks, and edge cases are not excluded by these three tables. This is a coarse screening cohort, not the number of placeholder houses or a measured geography statistic.'},null,2));

import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync as unzip} from 'node:zlib';
import {parseVerifiedFacadeIndex} from './read-index.ts';

const [base,output]=process.argv.slice(2);
const root=resolve(base),path=pathToFileURL(root+'/src/').href;
const H=data=>createHash('sha256').update(data).digest('hex');
const geo=await import(path+'sim/geo.ts'),places=await import(path+'sim/places.ts');
const file=n=>new URL(n,import.meta.url);
const parent=JSON.parse(read(resolve(root,'public/world/buildings/index.json')));
const bin=read(file('cpu-capacity.pwf')),ref=JSON.parse(read(file('INDEX.json')));
const typed=parseVerifiedFacadeIndex(bin,parent,ref.sha256);
assert(typed&&typed.count===40859);
const src=read(resolve(root,'public/world/buildings',parent.file));
assert.equal(H(src),parent.sha256);
const marker=read(resolve(root,'src/sim/places.ts'));
const scopes=['Prince County','Queens County','Kings County'];
const reviewed=['TIGNISH_NEIGHBOUR_ROOF_DEPARTURE','CAPITAL_NORTH_ROOFS_DEPARTURE',
 'NEW_GLASGOW_FIELD_EDGE_DEPARTURE','NEW_GLASGOW_RIVER_CLYDE_DEPARTURE','MONTAGUE_BRIDGE_DEPARTURE'];
const byId=new Map();
for(const s of [...places.SITES,...reviewed.map(x=>places[x]).filter(Boolean)]){
 if(!scopes.includes(s.region)||s.runway||s.height<45||s.height>130)continue;
 assert(!byId.has(s.id));byId.set(s.id,s);
}
assert(byId.has('tignish-rooftops')&&byId.has('charlottetown-north-roofs')&&byId.has('georgetown-low'));
const basis=[...byId.values()].map(s=>{
 const {x,z}=geo.project(s.lon,s.lat),a=s.heading*geo.RAD,forward=[Math.sin(a),-Math.cos(a)],perp=[-forward[1],forward[0]];
 return {s,x,z,forward,perp,tiles:new Map(),first:[0,0,0],long:[0,0,0],bands:[0,0,0],near:0};
});
const where=new Map(parent.tiles.map(t=>[t.id,t]));
for(const t of typed.tiles){
 const id=where.get(t.id),encoded=src.subarray(id.offset,id.offset+id.bytes);
 assert.equal(H(encoded),t.sourceSha256);
 const raw=JSON.parse(unzip(encoded)).features;
 assert.equal(raw.length,id.count);
 const low=geo.project(id.bounds[0],id.bounds[3]),high=geo.project(id.bounds[2],id.bounds[1]);
 const audited=basis.filter(b=>low.x-1150<=b.x&&high.x+1150>=b.x&&low.z-1150<=b.z&&high.z+1150>=b.z);
 if(!audited.length)continue;
 for(const r of t.rows){
  const f=raw[r.ordinal],flat=typeof f.footprint[0][0]==='number'?f.footprint:f.footprint[0];
  assert(flat.length>=3&&flat.every(c=>c.length===2&&c.every(Number.isFinite)));
  const r0=flat.map(c=>geo.project(...c)),k=r0.length;
  // A coarse projected center for triage only. No image/ground/appearance.
  const px=r0.reduce((s,v)=>s+v.x,0)/k,pz=r0.reduce((s,v)=>s+v.z,0)/k;
  for(const b of audited){
   const x=px-b.x,z=pz-b.z,a=x*b.forward[0]+z*b.forward[1],s=x*b.perp[0]+z*b.perp[1];
   if(a<50||a>=1050||Math.abs(s)>175)continue;
   b.long[r.shape-1]++;
   if(a<780){b.first[r.shape-1]++;
    b.bands[a<295?0:a<540?1:2]++;
    b.tiles.set(t.id,1+(b.tiles.get(t.id)??0));
    if(Math.abs(s)<=85)b.near++;
   }
  }
 }
}
const cohorts=basis.map(b=>({id:b.s.id,county:b.s.region,sourceStartingHeightM:b.s.height,
 firstBandTypes:b.first,fullBandTypes:b.long,bandCounts:b.bands,firstNarrowCenter85M:b.near,
 firstCount:b.first.reduce((n,s)=>n+s,0),emittedCandidateTileCounts:[...b.tiles.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}));
const ranking=new Map();
for(const s of scopes)ranking.set(s,cohorts.filter(x=>x.county===s)
 .sort((a,b)=>b.firstCount-a.firstCount||b.firstNarrowCenter85M-a.firstNarrowCenter85M||a.id.localeCompare(b.id)));
const report={scope:'Detached static projected centroid triage along authentic starting bearings. No native visibility, approach, viable aircraft, co-owner/authored styling, or photorealism claim.',
 sourceIndex:ref.sha256,originalSites:H(marker),
 math:{halfWidthMetres:175,narrowHalfWidthMetres:85,initialAlongMetres:[50,780],firstBinsM:[50,295,540,780],longAlongMetres:[50,1050],scopeHeightM:[45,130]},
 conditionalOffLimits:['Six independently scoped authored source tiles omitted entirely in the source index, including Georgetown even though separately measured.',
  'Road, roof, ground/other survey, canopy/peer attribution, optical boundaries and actual dynamic flight camera concerns require separate evidence. Do not install from these rankings.'],
 provinces:Object.fromEntries(ranking)};
write(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(Object.fromEntries([...ranking].map(([s,list])=>[s,list.slice(0,5).map(x=>({id:x.id,cohort:x.firstCount,types:x.firstBandTypes,tiles:x.emittedCandidateTileCounts}))])));

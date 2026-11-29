/** Rank actual shipped optional survey meshes after the signed inland mask, not imagery quality. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { PlaneGeometry } from 'three';
import { geographic } from '../../src/sim/geo.ts';
import { Terrain } from '../../src/sim/terrain.ts';
import { Cover } from '../../src/sim/cover.ts';
import { facet, GROUND_LIFT } from '../../src/sim/coastal-terrain.ts';
import { ReliefSeed, PARENT_INTERVALS as N } from '../../src/sim/relief-seed.ts';
import { RELIEF_INDEX_SHA } from '../../src/sim/relief-index.generated.ts';
import { validReliefPlan } from '../../src/sim/relief-pack.ts';
import { adaptiveGround } from '../../src/render/adaptive-ground.ts';

const dir = new URL('../../public/world/', import.meta.url);
const file = name => readFileSync(new URL(name,dir));
const parse = input => JSON.parse(input);
const hash = input => createHash('sha256').update(input).digest('hex');
const t = parse(file('terrain.json')), c = parse(file('cover.json'));
const tr = gunzipSync(file(t.file)), coverWire = file(c.file), cr = gunzipSync(coverWire);
const road = parse(file('roads.json')), pbuild = parse(file('buildings/index.json'));
assert.equal(hash(tr),t.sha256);
assert.equal(hash(coverWire),c.compressedSha256);
assert.equal(hash(cr),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
assert.equal(hash(gunzipSync(file('roads.bin.gz'))),road.sha256);
assert.equal(hash(file('buildings/'+pbuild.file)),pbuild.sha256);
const seedBase = 'terrain-adaptive/v1/';
const indexBytes = file(seedBase+'index.json'); assert.equal(hash(indexBytes),RELIEF_INDEX_SHA);
const index = parse(indexBytes);
const pins = { terrain:t.sha256, cover:c.compressedSha256, road:road.sha256,
  buildings:pbuild.sha256, hedges:hash(file('woodland/hedgerows-v1/index.json')) };
assert.ok(validReliefPlan(index,pins));
assert.deepEqual(index.bounds,t.bounds);
assert.deepEqual(c.bounds,t.bounds);
const packs = index.packs.map(p=>{
  const b=file(seedBase+p.file);
  assert.equal(b.length,p.bytes);assert.equal(hash(b),p.sha256);return b;
});
const world = new Terrain(t,Int16Array.from({length:tr.length/2},(_,i)=>tr.readInt16LE(2*i)));
const cover = new Cover(c.width,c.height,cr);
const width=(world.right-world.left)/index.cols, depth=(world.bottom-world.top)/index.rows, side=N+1;
const area=width*depth/N**2;
const stock=new PlaneGeometry(width,depth,N,N);stock.rotateX(-Math.PI/2);
const P=stock.getAttribute('position'),UV=stock.getAttribute('uv');
const pretty = (value,n=4)=>+value.toFixed(n);
const num=(list,f)=>{const i=Math.floor((list.length-1)*f),r=(list.length-1)*f-i;return list[i]*(1-r)+list[Math.min(i+1,list.length-1)]*r;};
const scope={minCentreChangeM:.8,minimumConnectedParents:4};
const next=[[-1,0],[1,0],[0,-1],[0,1]];
const areaQualified=[];
const stats={testedMembers:0,unavailableInRuntimeCohort:0,signedParentCentres:0,
  terrainParentCentresActuallyEvaluated:0,dryParentCentresAtLeast0p8M:0,qualifiedGroups:0};
for(const item of index.tiles){
 const [i,j]=item.id.split('-').map(Number);
 const wire=packs[item.pack].subarray(item.offset,item.offset+item.bytes);
 assert.equal(hash(wire),item.archiveSha256);
 const bin=gunzipSync(wire,{maxOutputLength:360000});assert.equal(hash(bin),item.sha256);
 const seed=new ReliefSeed(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength),true,item.cells);
 stats.testedMembers++;stats.signedParentCentres+=item.cells;
 // Runtime excludes the fixed sidewalk conflict and separately owned site terrain.
 // This analysis does not pretend to know every live foreign owner; use N112 only.
 if(item.id==='8-13'){stats.unavailableInRuntimeCohort++;continue;}
 const x0=world.left+i*width,z0=world.top+j*depth, tx=x0+width/2,tz=z0+depth/2;
 for(let k=0;k<P.count;k++){
  const x=tx+P.getX(k), z=tz+P.getZ(k);
  P.setY(k,world.atlasElevation(x,z)+GROUND_LIFT);
  UV.setXY(k,...world.uv(x,z));
 }
 const {geometry,relief}=adaptiveGround(stock,seed,world,x0,z0,width,depth);
 const outP=geometry.getAttribute('position'), G=relief.split+1;
 const Y=new Float64Array(N*N), present=new Uint8Array(Y.length);
 assert.equal(relief.split,4);
 for(let row=0;row<N;row++)for(let col=0;col<N;col++){
  const q=row*N+col, off=relief.cellOffset[q]; if(off<0)continue;
  const n=off+2*G+2, k=row*side+col;
  // Compare at the actual new Float32 projected vertex against the same old
  // Float32 native grid's triangular facet, not stock analytical contact.
  const x=outP.getX(n),z=outP.getZ(n);
  if(!world.isLand(tx+x,tz+z)||cover.legacyDistance(world,tx+x,tz+z)<=0)continue;
  const fx=(x-P.getX(k))/(P.getX(k+1)-P.getX(k));
  const fz=(z-P.getZ(k))/(P.getZ(k+side)-P.getZ(k));
  assert.ok(fx>.49&&fx<.51&&fz>.49&&fz<.51);
  stats.terrainParentCentresActuallyEvaluated++;
  const y=outP.getY(n)-facet(fx,fz,P.getY(k),P.getY(k+1),P.getY(k+side),P.getY(k+side+1));
  if(Math.abs(y)>=scope.minCentreChangeM){Y[q]=y;present[q]=1;stats.dryParentCentresAtLeast0p8M++;}
 }
 for(let q=0;q<present.length;q++){
  if(!present[q])continue;
  const group=[q],sign=Math.sign(Y[q]); present[q]=0;
  for(let cursor=0;cursor<group.length;cursor++){
   const a=group[cursor], col=a%N,row=Math.floor(a/N);
   for(const [dx,dz] of next){
    const x=col+dx,z=row+dz;if(x<0||z<0||x>=N||z>=N)continue;
    const b=z*N+x;if(present[b]&&Math.sign(Y[b])===sign){present[b]=0;group.push(b);}
   }
  }
  if(group.length<scope.minimumConnectedParents)continue;
  const xs=group.map(q=>q%N),zs=group.map(q=>Math.floor(q/N)),d=group.map(q=>Math.abs(Y[q])).sort((a,b)=>a-b);
  const mean=v=>v.reduce((s,n)=>s+n+.5,0)/v.length;
  const {lat,lon}=geographic(x0+width*mean(xs)/N,z0+depth*mean(zs)/N);
  areaQualified.push({tile:item.id,sign,cellCount:group.length,
   estimatedFootprintHectares:pretty(group.length*area/1e4),
   centreMagnitudeM:[pretty(d[0]),pretty(num(d,.5)),pretty(num(d,.9)),pretty(d.at(-1))],
   wgs84:[pretty(lon,7),pretty(lat,7)],parentBox:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],
   localCellWords:group.sort((a,b)=>a-b),
   addedTileTriangles:geometry.index.count/3-stock.index.count/3});
 }
 geometry.dispose();
}
stock.dispose();
areaQualified.sort((a,b)=>b.cellCount-a.cellCount||b.centreMagnitudeM[2]-a.centreMagnitudeM[2]||a.tile.localeCompare(b.tile)||a.localCellWords[0]-b.localCellWords[0]);
stats.qualifiedGroups=areaQualified.length;
const longitudeBands=[{name:'west',maxLongitudeInclusive:-63.8},{name:'central',maxLongitudeInclusive:-63.15},{name:'east',maxLongitudeInclusive:null}];
const bandAt=lon=>longitudeBands.findIndex(b=>b.maxLongitudeInclusive===null||lon<=b.maxLongitudeInclusive);
const bands=longitudeBands.map((b,i)=>{
 const groups=areaQualified.filter(g=>bandAt(g.wgs84[0])===i);
 return {...b,groups:groups.length,strongest:groups.slice(0,3)};
});
const out={summary:'Geometric prospect list, not live admission, survey accuracy or a quality score. Tests actual optional N112 mesh changes at child centre only. Area is entire parent rectangles estimated from qualifying centres and is not area proved modified by >=0.8 m. Onshore obstacles, canopy occlusions and candidate visibility still require separate current native validation.',
 pins:{...pins,index:RELIEF_INDEX_SHA},scope,stats,bands,largest:areaQualified.slice(0,12)};
const text=JSON.stringify(out,null,2)+'\n';
if(process.argv[2])writeFileSync(process.argv[2],text,{flag:'wx'});else console.log(text);

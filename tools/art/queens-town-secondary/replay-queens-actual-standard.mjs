import * as T from 'three';
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {gunzipSync as inflate} from 'node:zlib';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {shellWallLane} from '../../geodata/ordinary-facade-capacity/wall-layout.ts';
const [repo,D,wire]=process.argv.slice(2).map(x=>resolve(x));
const base=url(repo+'/src/').href, bld=base+'render/buildings.ts';const H=a=>createHash('sha256').update(a).digest('hex');
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const set=(s,p,v)=>{assert.equal(s.split(p).length,2);return s.replace(p,v);};
registerHooks({load(u,c,next){const r=next(u,c);if(!r.source||!u.startsWith(base))return r;
 let s=Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'").replaceAll('import.meta.env?.BASE_URL',"'/'");
 if(u===bld){
  const open='  for(let i=0;i<features.length;i++){\n   if(qaStarts)';
  s=set(s,open,'  const qaSrcStamps:number[]=[],qaSrcRows=new Map<number,unknown>();\n  for(let i=0;i<features.length;i++){\n   qaSrcStamps.push(P.length/3);\n   if(qaStarts)');
  const rec='   if(qaStarts&&facade===0&&rings.length===1&&!fit&&!neutralSource&&!neutral&&!compoundSource&&!compound&&';
  s=set(s,rec,'   qaSrcRows.set(i,{fit:!!fit,neutralSource:!!neutralSource,neutral:!!neutral,capital:!!nearCapital,compoundSource:!!compoundSource,compound:!!compound,observed:!!observed,pale,membrane,paleFieldRoof,westOwner,fitWalls,facade,ringCount:rings.length});\n'+rec);
  s=set(s,'  return mesh;','  qaSrcStamps.push(P.length/3);mesh.userData.exactQueensSource={qaSrcStamps,qaSrcRows};\n  return mesh;');
 }
 return {...r,source:s};
}});
const J=f=>JSON.parse(read(resolve(repo,'public/world',f)));const raw=f=>read(resolve(repo,'public',f));
globalThis.fetch=async p=>new Response(raw(String(p).replace(/^\.?(\/)/,'')));
const imp=x=>import(base+x+'.ts');
const [{Buildings},{Terrain},{loadCoastalSurveys},{project,RAD},{CAPITAL_NORTH_ROOFS_DEPARTURE:s},{townWallMode,TOWN_WALL_CORE_AREAS},{tignishRoofRequested},{NEUTRAL_ROWS},{ROOF_TONES},{HOME_FORMS},{FARM_ROWS}] =await Promise.all(['render/buildings','sim/terrain','sim/coastal-terrain','sim/geo','sim/places','render/town-wall-optics','render/tignish-neighbour-roofs','render/neutral-roofs.generated','render/roof-tone.generated','render/home-envelopes.generated','render/farm-shells.generated'].map(imp));
assert.equal(T.REVISION,'187');assert.equal(s.id,'charlottetown-north-roofs');
const standard=new URLSearchParams('departure='+s.id);
assert.equal(townWallMode(standard),'core');assert(tignishRoofRequested(standard));assert(!tignishRoofRequested(new URLSearchParams(standard.toString()+'&surveyNewCoat=1')));
const a=J('buildings/index.json'),p=raw('world/buildings/'+a.file),terrain=J('terrain.json'),z=inflate(raw('world/'+terrain.file));
assert.equal(H(p),'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557');assert.equal(H(z),terrain.sha256);
const land=new Terrain(terrain,new Int16Array(z.buffer,z.byteOffset,z.byteLength/2),await loadCoastalSurveys('/world/'));
const scene=new T.Scene(),sky=new T.Texture();scene.environment=sky;
const opts={panorama:sky,gain:{value:1},mode:'core',areas:TOWN_WALL_CORE_AREAS};
const gs=new Buildings(scene,land,a.tiles,undefined,a.sha256,undefined,undefined,undefined,undefined,false,undefined,undefined,false,undefined,undefined,undefined,undefined,undefined,opts);
gs.enableCapitalSourceRoof();gs.enableTignishRoof();
const candidateWire=read(wire);assert.equal(H(candidateWire),'9023f2831c261da4dee6a4e10e34debf87d21805a4adfc172a811cdf4f080f0a');
const tor=new Map();let off=40;
for(let i=0;i<candidateWire.readUInt16LE(6);i++){
 const q=candidateWire, id=q.subarray(off,off+12).toString().replace(/\u0000+$/,'');let n=q.readUInt16LE(off+48);off+=50;
 const rows=[];for(let j=0;j<n;j++,off+=12)rows.push({i:q.readUInt16LE(off),shape:q[off+2],faces:q[off+3],start:q.readUInt32LE(off+4),end:q.readUInt32LE(off+8)});tor.set(id,rows);
}assert.equal(off,candidateWire.length);
const oldArchived={'q120010':[19,152,185,313,320,343,476],'q12000133':[42,157]};
const sample0=project(s.lon,s.lat),angle=s.heading*RAD,fw=[Math.sin(angle),-Math.cos(angle)],sd=[-fw[1],fw[0]];
const summary=[];
for(const id of ['q120010','q12000133']){
 const t=gs.tiles.find(x=>x.id===id),b=p.subarray(t.offset,t.offset+t.bytes);assert.equal(H(b),t.sha256);
 const F=JSON.parse(inflate(b)).features;assert.equal(F.length,t.count);
 const m=gs.generate(F,t,false,undefined,false,H(b));m.updateMatrixWorld(true);const g=m.geometry, n=g.getAttribute('position').count;assert.equal(g.index,null);
 const {qaSrcStamps:stamps,qaSrcRows:flags}=m.userData.exactQueensSource;assert.equal(stamps.length,F.length+1);assert.equal(stamps.at(-1),n);
 const A=new T.BufferGeometry();for(const name of ['position','normal','uv','color','topFlag','facadeStyle'])A.setAttribute(name,g.getAttribute(name));
 const ord=[],ranges=[];for(let i=0;i<F.length;i++)if(stamps[i]!==stamps[i+1]){ord.push(i);ranges.push({start:stamps[i],end:stamps[i+1]});}
 const lane=shellWallLane(A,ranges,m.position.x,m.position.z);assert(lane);
 const exact=new Map(ord.map((x,i)=>[x,lane.summary[i]])), wall=g.getAttribute('townWallFit'), fac=g.getAttribute('facadeStyle'), top=g.getAttribute('topFlag');
 if(wall)assert(wall.array instanceof Int16Array&&!wall.normalized&&wall.itemSize===3&&wall.count===n);
 const local=[];const fixedCore=opts.areas[0];let qZero=0,qPositive=0;
 for(let i=0;i<F.length;i++){
  let lo=stamps[i],hi=stamps[i+1], r=F[i].footprint??[];if(!r.length||lo===hi)continue;
  let P=null;if(wall)for(let j=lo*3;j<hi*3;j+=3){if(wall.array[j]!==0||wall.array[j+1]!==0||wall.array[j+2]!==0){P=true;break;}}
  qZero+=!P;qPositive+=!!P;
 }
 for(const row of tor.get(id)){
  const i=row.i,f=F[i],f0=flags.get(i),src=f.footprint.map(q=>project(...q)); const c={x:src.reduce((s,p)=>s+p.x,0)/src.length,z:src.reduce((s,p)=>s+p.z,0)/src.length};
  const xx=c.x-sample0.x,zz=c.z-sample0.z,d=fw[0]*xx+fw[1]*zz,b=sd[0]*xx+sd[1]*zz;
  if(d<50||d>=780||Math.abs(b)>175)continue;
  const lo=stamps[i],hi=stamps[i+1],metresFromCore=Math.hypot(c.x-fixedCore.p.x,c.z-fixedCore.p.z);assert(lo<=hi);
  const selected=exact.get(i),types=new Set(),wn=new Set();
  for(let j=lo;j<hi;j++){types.add(fac.getX(j));if(wall)wn.add(wall.getX(j)||wall.getY(j)||wall.getZ(j));}
  const ro=oldArchived[id].includes(i),reserved=!f0||f0.fit||f0.neutralSource||f0.neutral||f0.compoundSource||f0.compound||
    f0.observed||f0.pale||f0.membrane||f0.paleFieldRoof||f0.westOwner||f0.facade||f0.ringCount!==1;
  const safeSource=!ro&&!reserved&&!f0.fitWalls&&(!wall||[...wn].every(x=>x===0))&&selected?.shape===row.shape&&selected?.accepted>0;
  const faces=(selected?.faces??[]).map(z=>{const v=z.lo;assert(v>=lo&&v+6<=hi&&Array.from({length:6},(_,i)=>top.getX(v+i)===0&&fac.getX(v+i)===0).every(Boolean));
   return {at:v,to:v+6,widthM:z.w,nx:z.nx,nz:z.nz};
  });
  local.push({ordinal:i,sourceRole:row.shape,actualFullShellRange:[lo,hi],fullSixLaneCorpusSpan:[row.start,row.end],actualTownWallLaneNonzero:!!(wall&&[...wn].some(x=>x!==0)),centroidDistanceFromCoreM:metresFromCore,alongM:d,sideM:b,maxRawFacadeStyles:[...types],heldSourceExcluded:ro,alreadySourceStyledOrReserved:!!reserved,sourceDetail:f0,safeSource:safeSource&&id==='q12000133',actualOnlyPositiveFaces:faces});
 }
 const stage={tile:id,exactChunkSHA:H(b),beforeAssetDrawProgramCPUText:{vertex:H(m.material.vertexShader),fragment:H(m.material.fragmentShader),liveUniforms:Object.keys(m.material.uniforms).sort()},
  numericLaneCount:Object.keys(g.attributes).length,localWholeMeshPositions:n,fullTransform:m.matrixWorld.toArray(),attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{type:v.array.constructor.name,count:v.count,itemSize:v.itemSize,sha:H(bytes(v.array))}])),
  trueRegisteredCapitalRoof:!!m.userData.capitalRidge2020,wholeTileRowsWithTownWallWords:qPositive,wholeTileRowsWithoutTownWallWords:qZero,
  currentGeneratedNeutralRows:NEUTRAL_ROWS[id]?.map(x=>x[0])??[],currentObservedRoofToneRows:ROOF_TONES[id]?.map(x=>x[0])??[],currentDedicatedHouseRows:HOME_FORMS[id]?.map(x=>x[0])??[],currentFarmRows:FARM_ROWS?.[id]?.map(x=>x[0])??[],ordinarySourceRows:local.length,oldProtectedRows:oldArchived[id],sourceEligibleRows:local.filter(q=>q.safeSource).map(q=>q.ordinal),sourceOnlyOrdinals:local};
 summary.push(stage);
 for(const [k,v] of Object.entries(g.attributes))write(resolve(D,`${id}.${k}`),bytes(v.array),{flag:'wx'});
 write(resolve(D,`${id}.spans.json`),JSON.stringify(stamps),{flag:'wx'});
}
console.log(JSON.stringify({scope:'Reference CPU emitted Standard q owners only; no browser, art or activation',sourceBuildings:H(read(resolve(repo,'src/render/buildings.ts'))),sourceMain:H(read(resolve(repo,'src/main.ts'))),terrain:terrain.sha256,signedAtlas:a.sha256,ordinaryRoute:s.id,sourceProfile:{defaultTownMode:'core',capitalSourceRoof:true,unknownUnstrippedFlagWouldDisableCapital:true},summary},null,2));

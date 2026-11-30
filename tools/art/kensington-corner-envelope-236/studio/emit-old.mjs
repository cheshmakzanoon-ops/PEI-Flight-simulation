/** Exact original signed virtual CPU attribution against independent native position. */
import * as T from 'three';
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {gunzipSync as inflate} from 'node:zlib';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const [repo,D,old]=process.argv.slice(2).map(x=>resolve(x));
const base=url(repo+'/src/').href, bld=base+'render/buildings.ts',H=a=>createHash('sha256').update(a).digest('hex');
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),dir='q032122';
const set=(s,p,v)=>{assert.equal(s.split(p).length,2);return s.replace(p,v);};
registerHooks({load(u,c,next){const r=next(u,c);if(!r.source||!u.startsWith(base))return r;
 let s=Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'").replaceAll('import.meta.env?.BASE_URL',"'/'");
 if(u===bld){
  const open='  for(let i=0;i<features.length;i++){\n   if(qaStarts)';
  s=set(s,open,'  const qaSrcStamps:number[]=[],qaSrcRows=new Map<number,unknown>();\n  for(let i=0;i<features.length;i++){\n   qaSrcStamps.push(P.length/3);\n   if(qaStarts)');
  const rec='   if(qaStarts&&facade===0&&rings.length===1&&!fit&&!neutralSource&&!neutral&&!compoundSource&&!compound&&';
  s=set(s,rec,'   qaSrcRows.set(i,{fit:!!fit,neutralSource:!!neutralSource,neutral:!!neutral,compoundSource:!!compoundSource,compound:!!compound,observed:!!observed,pale,membrane,paleFieldRoof,westOwner,fitWalls,facade,ringCount:rings.length,synthGable});\n'+rec);
  s=set(s,'  return mesh;','  qaSrcStamps.push(P.length/3);mesh.userData.exactKensingtonSource={qaSrcStamps,qaSrcRows};\n  return mesh;');
 }
 return {...r,source:s};
}});
const J=f=>JSON.parse(read(resolve(repo,'public/world',f))),raw=f=>read(resolve(repo,'public',f));
globalThis.fetch=async p=>new Response(raw(String(p).replace(/^\.?(\/)/,'')));
const imp=x=>import(base+x+'.ts');
const [{Buildings},{Terrain},{loadCoastalSurveys},{project},{townWallMode,TOWN_WALL_CORE_AREAS},{standardPrinceSurveyRoof},{FARM_ROWS},{HOME_FORMS},{ROOF_TONES}, {decodeRoads}]=await Promise.all(
 ['render/buildings','sim/terrain','sim/coastal-terrain','sim/geo','render/town-wall-optics','app/scenery-profile','render/farm-shells.generated','render/home-envelopes.generated','render/roof-tone.generated','render/roads'].map(imp));
assert.equal(T.REVISION,'187');
const a=J('buildings/index.json'),p=raw('world/buildings/'+a.file),terrain=J('terrain.json'),z=inflate(raw('world/'+terrain.file));
assert.equal(H(p),'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557');
assert.equal(H(raw('world/buildings/index.json')),'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0');
assert.equal(H(z),terrain.sha256);
const land=new Terrain(terrain,new Int16Array(z.buffer,z.byteOffset,z.byteLength/2),await loadCoastalSurveys('/world/'));
const scene=new T.Scene(),sky=new T.Texture();scene.environment=sky;
const oldR=read(join(old,'receipt.json')),r0=JSON.parse(oldR);assert.equal(r0.status,'complete-original-only');
const q=new URLSearchParams(r0.nativeCuts['190'].layers.optionQuery),mode=townWallMode(q);
const opts=mode?{panorama:sky,gain:{value:1},mode,areas:mode==='core'?TOWN_WALL_CORE_AREAS:undefined}:undefined;
const gs=new Buildings(scene,land,a.tiles,undefined,a.sha256,undefined,undefined,undefined,undefined,false,undefined,undefined,false,undefined,undefined,undefined,undefined,undefined,opts);
if(standardPrinceSurveyRoof(q))gs.enablePrinceSurveyRoof(false);
const t=gs.tiles.find(x=>x.id===dir),b=p.subarray(t.offset,t.offset+t.bytes);assert.equal(H(b),t.sha256);
assert.equal(H(b),'f85f4770827eb4dafbef690ce3b4bb6d47d59418676a09d6188f45bd4d187daa');
const F=JSON.parse(inflate(b)).features;assert.equal(F.length,t.count);
const m=gs.generate(F,t,false,undefined,false,H(b));m.updateMatrixWorld(true);const g=m.geometry,n=g.getAttribute('position').count;
assert.equal(g.index,null);assert.equal(n,28686);
const {qaSrcStamps:stamps,qaSrcRows:flags}=m.userData.exactKensingtonSource;
assert.equal(stamps.length,F.length+1);assert.equal(stamps.at(-1),n);
const roadway=inflate(raw('world/roads.bin.gz'));assert.equal(H(roadway),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');
const decodedRoads=decodeRoads(roadway.buffer.slice(roadway.byteOffset,roadway.byteOffset+roadway.byteLength));
const nearR=decodedRoads.map((x,i)=>[x,i]).filter(([r])=>r.points.some(p=>p.x>-34150&&p.x<-33410&&p.z>6000&&p.z<6950)).map(([r,i])=>
 ({ordinal:i,flags:r.flags,points:r.points.map(p=>[p.x,p.z])}));
const capRows=F.map((f,i)=>({id:i,range:[stamps[i],stamps[i+1]],stock:f.height,flags:flags.get(i),rawPlan:f.footprint.map(p=>{const q=project(...p);return [q.x,q.z];}),
 featureSHA256:H(JSON.stringify(f)),farm:(FARM_ROWS?.[dir]??[]).some(r=>r[0]===i),home:(HOME_FORMS?.[dir]??[]).some(r=>r[0]===i),
 observed:(ROOF_TONES?.[dir]??[]).some(r=>r[0]===i),namedStation:i===149}));
for(const [k,v] of Object.entries(g.attributes))write(join(D,`old.${k}`),bytes(v.array),{flag:'wx'});
const reported=[];
for(const k of ['190','235','330']){
 const c=r0.nativeCuts[k],ao=c.cpuCoowners.find(a=>a.owner==='aeb:'+dir), r=c.cpuCoowners.find(a=>a.owner==='road:-7,1');
 const bg=c.nativeOwners.find(a=>a.owner==='aeb:'+dir),lg=c.nativeOwners.find(a=>a.owner==='road:-7,1');
 assert(ao&&r&&lg&&bg);
 const get=(p)=>{const a=c.assets.find(a=>a.file===p),b=read(join(old,a.output));assert.equal(a.sha256,H(b));return b;};
 const vp=get(ao.p),rp=get(r.p),gl=get(bg.binds.find(q=>q.key==='position').file),rr=get(lg.binds.find(q=>q.key==='position').file);
 assert(vp.equals(gl)&&rp.equals(rr));
 assert.equal(H(vp),'c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf');
 if(k==='190'){write(join(D,'native.position'),vp,{flag:'wx'});write(join(D,'native.road'),rp,{flag:'wx'});}
 const src=bytes(g.attributes.position.array),pf=src.length===vp.length;
 let diff=0,max=0;
 if(pf)for(let i=0;i<vp.length;i+=4){const a=vp.readFloatLE(i),b=src.readFloatLE(i);if(a!==b){diff++;max=Math.max(max,Math.abs(a-b));}}
 reported.push({cut:k,plan:c.camera,hud:c.hud,distance:c.flight.d,aebM:ao.M,roadM:r.M,bytesMatchNative:pf&&diff===0,
  differingFloat32Words:diff,greatestDeltaM:max,rawRGBAImage:c.image,nearOpaqueRoster:c.cpuCoowners.filter(p=>!p.instanced&&p.materialState.depthWrite&&p.materialState.colorWrite)});
}
write(join(D,'ROWS.json'),JSON.stringify({scope:'Exact CPU row/span attribution against authentic old native P',mainBuildings:H(read(resolve(repo,'src/render/buildings.ts'))),
 issuedAtlas:H(p),wire:H(b),featureCount:F.length,terr:terrain.sha256,emitted:n,sourceRoadSha:H(roadway),aebCPUAnchor:m.position.toArray(),
 oldRoute: q.toString(),oldNativeReceipt:H(oldR),townWall:mode??null,prince:standardPrinceSurveyRoof(q),
 rows:capRows,reported,oldLanes:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{width:v.itemSize,sha:H(bytes(v.array)),type:v.array.constructor.name}])),roads:nearR},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({vertexCount:n,tile:t.id,forensicRows:capRows.length,position:H(bytes(g.attributes.position.array)),native:reported.map(({cut,bytesMatchNative,differingFloat32Words,greatestDeltaM})=>({cut,bytesMatchNative,differingFloat32Words,greatestDeltaM}))}));

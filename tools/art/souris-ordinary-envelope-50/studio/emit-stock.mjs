/** Exact current source-only emission and row provenance, verifies archived native stock P/flags/E. */
import * as T from 'three';
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {gunzipSync as inflate} from 'node:zlib';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const [repo,D,front,roof,review]=process.argv.slice(2).map(x=>resolve(x));
const base=url(repo+'/src/').href,bld=base+'render/buildings.ts';
const H=a=>createHash('sha256').update(a).digest('hex'),bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),id='q130331';
const save=(n,a)=>write(join(D,n),a,{flag:'wx'});
function set(s,p,v){assert.equal(s.split(p).length,2);return s.replace(p,v);}
registerHooks({load(u,c,next){const r=next(u,c);if(!r.source||!u.startsWith(base))return r;
 let s=Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'").replaceAll('import.meta.env?.BASE_URL',"'/'");
 if(u===bld){
  const open='  for(let i=0;i<features.length;i++){\n   if(qaStarts)';
  s=set(s,open,'  const qaSrcStamps:number[]=[],qaSrcRows=new Map<number,unknown>();\n  for(let i=0;i<features.length;i++){\n   qaSrcStamps.push(P.length/3);\n   if(qaStarts)');
  const rec='   if(qaStarts&&facade===0&&rings.length===1&&!fit&&!neutralSource&&!neutral&&!compoundSource&&!compound&&';
  s=set(s,rec,'   qaSrcRows.set(i,{fit:!!fit,neutralSource:!!neutralSource,neutral:!!neutral,compoundSource:!!compoundSource,compound:!!compound,observed:!!observed,pale,membrane,paleFieldRoof,westOwner,fitWalls,facade,ringCount:rings.length,synthGable});\n'+rec);
  s=set(s,'  return mesh;','  qaSrcStamps.push(P.length/3);mesh.userData.exactSourisSource={qaSrcStamps,qaSrcRows};\n  return mesh;');
 }
 return {...r,source:s};}});
const w=f=>read(resolve(repo,'public/world',f)),j=f=>JSON.parse(w(f));
globalThis.fetch=async p=>new Response(read(resolve(repo,'public',String(p).replace(/^\.?(\/)/,''))));
const imp=x=>import(base+x+'.ts');
const [{Buildings},{Terrain},{project},{townWallMode,TOWN_WALL_CORE_AREAS},{FARM_ROWS},{HOME_FORMS},{ROOF_TONES},{NEUTRAL_ROWS},{decodeRoads},
 {matchesSurveyRoof},{SOURIS_ROOF}]=await Promise.all(
 ['render/buildings','sim/terrain','sim/geo','render/town-wall-optics','render/farm-shells.generated','render/home-envelopes.generated','render/roof-tone.generated','render/neutral-roofs.generated','render/roads','render/survey-roof','render/souris-roof.generated'].map(imp));
assert.equal(T.REVISION,'187');
const ix=w('buildings/index.json'),a=JSON.parse(ix),p=w('buildings/'+a.file),d=j('terrain.json'),z=inflate(w(d.file));
assert.equal(H(p),'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557');
assert.equal(H(ix),'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0');
assert.equal(H(z),d.sha256);assert.equal(d.sha256,'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const ground=new Terrain(d,new Int16Array(z.buffer,z.byteOffset,z.byteLength/2));
const scene=new T.Scene(),sky=new T.Texture();scene.environment=sky;
const q=new URLSearchParams('departure=souris-waterfront-pass'),mode=townWallMode(q);
assert.equal(mode,'core');const o=[scene,ground,a.tiles,undefined,a.sha256];o[18]={panorama:sky,gain:{value:1},mode,areas:TOWN_WALL_CORE_AREAS};
const b=Reflect.construct(Buildings,o);
const tile=b.tiles.find(x=>x.id===id),wire=p.subarray(tile.offset,tile.offset+tile.bytes);
assert.equal(H(wire),tile.sha256);assert.equal(H(wire),'a7ee1263f0c19b2b570f24cf1874c0e882b895d778ad63ab3939d8adcaca7d55');
const F=JSON.parse(inflate(wire)).features;assert.equal(F.length,tile.count);
const m=b.generate(F,tile,false,99,false,H(wire));m.updateMatrixWorld(true);
const g=m.geometry;assert(!g.index);const n=g.getAttribute('position').count;assert.equal(n,34251);
const {qaSrcStamps:spans,qaSrcRows:flags}=m.userData.exactSourisSource;assert.equal(spans.length,F.length+1);assert.equal(spans.at(-1),n);
assert.deepEqual(m.userData.beaconTriangles,[6957,7005]);
const pi=Uint16Array.from({length:n-48},(_,i)=>i<6957?i:i+48);
const signedReview=bytes(g.attributes.position.array);
assert(signedReview.equals(read(join(review,'q-stock-P.bin'))));
assert(bytes(pi).equals(read(join(review,'q-stock-E.bin'))));
const pH=H(signedReview),eH=H(pi),tH=H(bytes(g.attributes.topFlag.array));
assert.equal(pH,'147766e2211c88bfcfbf2ffccbbb652b2ae8031adf9a249847658ec25723cacd');
assert.equal(eH,'0c77660bb3d009ed83d18c28328a1c8535e6d43fa8ad8fe1b61c3092f771e731');
assert.equal(tH,'5ccbd1960a79bb3063f462165e58d6f1bc31f6e2c51cb422b7e17543fb5cf5bc');
const r=read(join(front,'receipt.json')),c=read(join(roof,'receipt.json')),R=JSON.parse(r),C=JSON.parse(c);
const inputs=Object.entries(R.frames).map(([key,h])=>[key,h.old,front,h.hud]);
for(const [key,h]of Object.entries(C.routes['souris-waterfront-pass'].frames))inputs.push([key,h,roof,[]]);
const frames=inputs.map(([cut,h,folder,hud])=>{
 assert(h&&h.native&&h.world.length===16);
 const png=read(join(folder,h.file??h.asset));assert.equal(H(png),h.pngSHA256);
 assert.deepEqual(h.native.args,[4,34203,5123,0]);assert.deepEqual(h.world,[1,0,0,0,0,1,0,0,0,0,1,0,71652.8143997415,0,16878.58779610625,1]);
 assert.deepEqual(h.world.map(Math.fround),m.matrixWorld.toArray().map(Math.fround));
 for(const [key,v]of [['position',pH],['index',eH],['topFlag',tH]])assert.equal(h.native.lanes.find(l=>l.name===key).sha,v);
 return {cut,d:h.d,exactNativeWorld:h.world,P:h.P,V:h.V,eye:h.eye,sourcePNG:h.pngSHA256,raster:[1080,700],hud};
});
const road=inflate(w('roads.bin.gz'));assert.equal(H(road),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');
const B=road.buffer.slice(road.byteOffset,road.byteOffset+road.byteLength);
const roads=decodeRoads(B).map((r,i)=>[r,i]).filter(([r])=>r.points.some(({x,z})=>x>=72000&&x<=73600&&z>=15380&&z<=16750)).
 map(([r,ordinal])=>({ordinal,flags:r.flags,points:r.points.map(q=>[q.x,q.z])}));
const rs=F.map((f,i)=>{
 const pos=f.footprint.map(x=>project(...x)),lo=spans[i],hi=spans[i+1];
 let wallWords=new Set();
 for(let j=lo;j<hi;j++){const v=g.attributes.townWallFit;wallWords.add(v.getX(j)||v.getY(j)||v.getZ(j));}
 return {i,range:[lo,hi],size:f.height,sourcePlan:pos.map(q=>[q.x,q.z]),flags:flags.get(i),rawSha:H(JSON.stringify(f)),
  reservedNamed:[72,99,170].includes(i),signedSurvey:matchesSurveyRoof(SOURIS_ROOF,a.sha256,id,f.footprint,f.holes),
  farm:(FARM_ROWS?.[id]??[]).some(p=>p[0]===i),home:(HOME_FORMS?.[id]??[]).some(p=>p[0]===i),
  tone:(ROOF_TONES?.[id]??[]).some(p=>p[0]===i),neutralRoster:(NEUTRAL_ROWS?.[id]??[]).some(p=>p[0]===i),
  hasOldTownWallLane:[...wallWords].some(Boolean)};
});
for(const [name,a]of Object.entries(g.attributes))save('q.'+name,bytes(a.array));
save('q.index',bytes(pi));
const meta={scope:'Current exact source q130331 geometry matches the archived actual native selected P/flags/indices; not a physical map survey',
 originalSource:H(read(resolve(repo,'src/render/buildings.ts'))),wire:H(wire),atlas:H(p),originalEyeReceipt:H(r),oldAdditionalEyeReceipt:H(c),
 terrain:H(z),road:H(road),owner:[id,m.matrixWorld.toArray()],wholeVertices:n,rows:rs,frames,roads,
 lanes:Object.fromEntries(Object.entries(g.attributes).map(([n,a])=>[n,{sha:H(bytes(a.array)),width:a.itemSize,type:a.array.constructor.name}]))};
save('ROWS.json',JSON.stringify(meta,null,2)+'\n');
console.log(JSON.stringify({P:pH,E:eH,top:tH,rows:F.length,frames:frames.length,hostNative:false}));

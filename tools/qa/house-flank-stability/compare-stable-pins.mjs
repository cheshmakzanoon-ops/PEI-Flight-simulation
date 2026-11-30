/** Scope actual measured house emitter only, with no app or shot changes. */
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write}from'node:fs';
import {gunzipSync as gz}from'node:zlib';
import{pathToFileURL as url}from'node:url';
import{registerHooks}from'node:module';
import{createHash}from'node:crypto';
const [C,variant,geometryRecipe,out,pinsPath]=process.argv.slice(2),root=url(C+'/src/').href;
const h=x=>createHash('sha256').update(x).digest('hex');
const constants={nativeNode:76762.59317717304,observedChromium:76762.59317717305,independentHigh:76762.59317717308};
assert.ok(constants[variant]);assert.ok(['old','lowTie','highTie','pinned'].includes(geometryRecipe));
const rows=[]; const pins=pinsPath?JSON.parse(read(pinsPath)):{};
globalThis.houseSelectionProbe=(front,flank,rank)=>{
 rows.push({front,flank:flank??-1,rank:rank.map(x=>[x.i,x.l])});
};
registerHooks({load(u,c,n){
 const r=n(u,c);if(!u.startsWith(root)||!r.source)return r;
 let source=Buffer.from(r.source).toString();
 if(u===root+'sim/geo.ts')source=source.replace(/export const METRES_PER_LON = .*?;/,'export const METRES_PER_LON = '+constants[variant]+';');
 if(u===root+'render/home-envelopes.ts'){
  const a=' .filter(a=>a.l>4.6).sort((a,b)=>b.l-a.l);';
  assert.equal(source.split(a).length,2);
  if(geometryRecipe==='lowTie'||geometryRecipe==='highTie')source=source.replace(a,
   ' .filter(a=>a.l>4.6).sort((a,b)=>Math.round(b.l*1e5)-Math.round(a.l*1e5)||'+(geometryRecipe==='lowTie'?'a.i-b.i':'b.i-a.i')+');');
  if(geometryRecipe==='pinned'){
   source=source.replace('const frontSide=model.front>=0?model.front:(eligible[0]?.i??-1);',
    'const frontSide=globalThis.houseStableSide?.[0]??(model.front>=0?model.front:(eligible[0]?.i??-1));');
   source=source.replace('const flank=fav.find','const defaultFlank=fav.find');
   const point=' for(let k=0;k<ring.length;k++){';
   source=source.replace(point,' const flank=globalThis.houseStableSide?.[1]??defaultFlank;\n'+point);
  }
  const y=' for(let k=0;k<ring.length;k++){';
  assert.equal(source.split(y).length,2);
  source=source.replace(y,' globalThis.houseSelectionProbe(frontSide,flank,eligible);\n'+y);
 }
 return{...r,source};
}});
const imp=p=>import(root+p),asset=p=>read(C+'/public/world/'+p),json=p=>JSON.parse(asset(p));
const [{Terrain},{readHomeEnvelope,emitHomeEnvelope},{project,METRES_PER_LON}]=await Promise.all(['sim/terrain.ts','render/home-envelopes.ts','sim/geo.ts'].map(imp));
assert.equal(METRES_PER_LON,constants[variant]);
const A=json('buildings/index.json'),pack=asset('buildings/tiles.pack');assert.equal(h(pack),A.sha256);
const S=json('terrain.json'),Z=gz(asset(S.file)),t=new Terrain(S,new Int16Array(Uint8Array.from(Z).buffer));assert.equal(h(Z),S.sha256);
const items=JSON.parse(gz(read(C+'/data/residential-architecture/native-window-houses.json.gz')));
assert.equal(items.length,928);
const chunks=new Map(),source=[];
for(const item of items){
 let q=chunks.get(item.tile);
 if(!q){
  const s=A.tiles.find(q=>q.id===item.tile),piece=pack.subarray(s.offset,s.offset+s.bytes);assert.equal(h(piece),s.sha256);
  q=JSON.parse(gz(piece)).features;chunks.set(item.tile,q);
 }
 const row=q[item.i],model=readHomeEnvelope(item.tile,item.i,row.footprint);
 assert.ok(model,item.tile+':'+item.i);
 const r=row.footprint.map(([lon,lat])=>project(lon,lat)),cx=r.reduce((s,p)=>s+p.x,0)/r.length,cz=r.reduce((s,p)=>s+p.z,0)/r.length;
 const base=t.meshElevation(cx,cz)+.05,seed=Math.abs(Math.floor(cx*97+cz*53))>>>0;
 let count=0,roofs=0,live=null;const typed=[],hue=[],allUV=[],flags=[];
 globalThis.houseStableSide=pins[item.tile+'/'+item.i];
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 emitHomeEnvelope(r,{x:cx,z:cz},base,seed,model,(x,z)=>t.meshElevation(x,z),(p,y,c,u,v,flag)=>{
  count++;if(flag===1)roofs++;typed.push(p.x,y,p.z);hue.push(c.r,c.g,c.b);allUV.push(u,v);flags.push(flag);
  if(!live)live=[];if(flag===1)live.push(Math.fround(p.x),Math.fround(y),Math.fround(p.z));
  if(flag===1)for(const [a,v]of [p.x,y,p.z].entries()){lo[a]=Math.min(lo[a],v);hi[a]=Math.max(hi[a],v);}
 });
 const choice=rows.at(-1);assert.equal(rows.length,source.length+1);
 source.push({key:item.tile+'/'+item.i,count,roofs,front:choice.front,flank:choice.flank,
 rank:choice.rank,allStreams:[typed,hue,allUV,flags].map(v=>h(Buffer.from(Float32Array.from(v).buffer))),
 roofTypedSHA:h(Buffer.from(Float32Array.from(live).buffer)),roofAABB:[lo,hi]});
}
write(out,JSON.stringify({variant,geometryRecipe,rows:source})+'\n',{flag:'wx'});
console.log(variant,geometryRecipe,source.length);

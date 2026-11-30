/** Planning lenses for typed ground-floor service structures. No new flight mount. */
import {readFileSync,writeFileSync}from'node:fs';
import {gunzipSync}from'node:zlib';
import {createHash}from'node:crypto';
import {pathToFileURL}from'node:url';
import {resolve}from'node:path';
import {registerHooks}from'node:module';
import assert from'node:assert/strict';
import * as T from'three';
const [R,registry,O]=process.argv.slice(2);
assert(R&&registry&&O,'provide checkout, row registry, output');
const H=x=>createHash('sha256').update(x).digest('hex');
const wb=f=>readFileSync(resolve(R,'public/world',f));
const j=f=>JSON.parse(wb(f));
const scope=pathToFileURL(resolve(R,'src')+'/').href;
registerHooks({load(u,c,n){const s=n(u,c);return s.source&&u.startsWith(scope)?{...s,source:Buffer.from(s.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:s;}});
const imp=p=>import(pathToFileURL(resolve(R,'src',p)));
const [{Terrain},{Cover},{SITES,CAPITAL_NORTH_ROOFS_DEPARTURE,runwayAt},{project},{Buildings},{FIXED_STEP,spawn,step,neutral}]
 = await Promise.all(['sim/terrain.ts','sim/cover.ts','sim/places.ts','sim/geo.ts','render/buildings.ts','sim/flight.ts'].map(imp));
const tm=j('terrain.json'),cm=j('cover.json'),hh=gunzipSync(wb(tm.file)),cc=gunzipSync(wb(cm.file));
assert.equal(H(hh),tm.sha256);assert.equal(H(cc),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const terrain=new Terrain(tm,new Int16Array(Uint8Array.from(hh).buffer));
const cover=new Cover(cm.width,cm.height,cc);
const surface=(x,z)=>{const land=cover.distance(terrain,x,z)>=0;return {height:terrain.contactHeight(x,z,land),land,runway:!!runwayAt(x,z)};};
const pack=wb('buildings/tiles.pack'),atlas=j('buildings/index.json');
assert.equal(H(pack),atlas.sha256);
const bytes=readFileSync(registry),rows=JSON.parse(bytes).rows;
assert(Array.isArray(rows)&&rows.length<=1500&&rows.every(q=>[q.tile,q.ordinal,q.type].every(x=>x!==undefined)&&['garage','shed'].includes(q.type)));
const TOWN_SITES=['spinnakers-low','charlottetown-north-roofs','souris-waterfront-pass'];
const S=[...SITES,CAPITAL_NORTH_ROOFS_DEPARTURE].filter(q=>TOWN_SITES.includes(q.id));
const filtered=atlas.tiles.filter(t=>S.some(q=>t.bounds[0]-.035<q.lon&&t.bounds[2]+.035>q.lon&&t.bounds[1]-.025<q.lat&&t.bounds[3]+.025>q.lat));
const sc=new T.Scene();
const env=new T.Texture();env.mapping=T.EquirectangularReflectionMapping;sc.environment=env;
const model=Reflect.construct(Buildings,[sc,terrain,filtered,{read(){throw Error('offline fixture');}},atlas.sha256]);
const owners=[];
for(const tile of model.tiles){
 const wire=pack.subarray(tile.offset,tile.offset+tile.bytes);assert.equal(H(wire),tile.sha256);
 const features=JSON.parse(gunzipSync(wire).toString()).features;assert.equal(features.length,tile.count);
 const subject=rows.filter(q=>q.tile===tile.id);
 if(!subject.length)continue;
 const blank={height:0,footprint:[]};
 const recipe=new Array(features.length).fill(blank);
 for(const q of subject){
  const f=features[q.ordinal];assert(f?.footprint.length>=3);
  const xz=f.footprint.map(a=>project(...a));
  const centre=[xz.reduce((s,a)=>s+a.x,0)/xz.length,xz.reduce((s,a)=>s+a.z,0)/xz.length];
  recipe[q.ordinal]=f;
  const one=model.generate(recipe,tile,false,undefined,false,tile.sha256);recipe[q.ordinal]=blank;
  one.updateMatrixWorld(true);const P=one.geometry.getAttribute('position'),top=one.geometry.getAttribute('topFlag'),sty=one.geometry.getAttribute('facadeStyle');
  let wall=[],roof=[];
  for(let i=0;i<P.count;i+=3){
    if(sty.getX(i)!==0||sty.getX(i+1)!==0||sty.getX(i+2)!==0)throw Error('non-stock boundary requires independent handling '+tile.id+'/'+q.ordinal);
    const trim=[i,i+1,i+2].map(j=>new T.Vector3().fromBufferAttribute(P,j).applyMatrix4(one.matrixWorld).toArray());
    (top.getX(i)<.5?wall:roof).push(trim);
  }
  assert(wall.length&&roof.length);
  owners.push({tile:tile.id,ordinal:q.ordinal,type:q.type,wire:tile.sha256,wall,roof,centre});
  one.geometry.dispose();
 }
}
const cutoff=Array.from({length:40},(_,i)=>100+25*i);
const frames=[];
for(const site of S){
 const pilot=spawn(site,surface),origin=[pilot.x,pilot.z],c=new T.PerspectiveCamera(53,1080/700,.08,350000);
 const prior=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3(),fwd=new T.Vector3();
 function target(){
  fwd.set(Math.sin(pilot.heading),0,-Math.cos(pilot.heading));
  eye.set(pilot.x,pilot.y,pilot.z).addScaledVector(fwd,-16.8);
  eye.y=Math.max(eye.y+4.2,surface(eye.x,eye.z).height+.58);
  return new T.Vector3(pilot.x,pilot.y+1.18+4.5*Math.sin(pilot.pitch),pilot.z).addScaledVector(fwd,7.8);
 }
 aim.copy(target());c.position.copy(eye);
 let want=0,min=Infinity;
 for(let i=1;i<2450&&want<cutoff.length;i++){
  step(pilot,neutral,surface,FIXED_STEP);
  if(pilot.status!=='flying')break;
  const t=target();
  c.position.lerp(eye,1-Math.exp(-FIXED_STEP*7));aim.lerp(t,1-Math.exp(-FIXED_STEP*10));
  const dist=Math.hypot(pilot.x-origin[0],pilot.z-origin[1]);
  const agl=pilot.y-surface(pilot.x,pilot.z).height;min=Math.min(agl,min);
  if(dist<cutoff[want])continue;
  c.lookAt(aim);c.updateMatrixWorld();
  const n=cutoff[want++];
  if(agl<30||min<30)continue;
  frames.push({route:site.id,threshold:n,step:i,moved:dist,agl,unchangedTrajectoryMinAGL:min,P:c.projectionMatrix.toArray(),V:c.matrixWorldInverse.toArray(),eye:c.position.toArray()});
 }
}
writeFileSync(O,JSON.stringify({scope:'Neutral CPU first crossings in built-in departures; not actual terrain or graphics events, no source changes.',
 registrySHA256:H(bytes),atlas:atlas.sha256,targetRows:owners,frames})+'\n',{flag:'wx'});
console.log({owners:owners.length,lenses:frames.length,townSites:S.map(q=>q.id)});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Terrain,type TerrainSpec} from '../src/sim/terrain.ts';
import {Cover} from '../src/sim/cover.ts';
import {project,RAD} from '../src/sim/geo.ts';
import {FIXED_STEP,neutral,spawn,step} from '../src/sim/flight.ts';
import {SITES,WOOD_ISLANDS_HARBOUR_DEPARTURE as route,runwayAt} from '../src/sim/places.ts';
import {departureBriefing} from '../src/app/departure-briefing.ts';

function mappedSurface(){
 const read=(n:string)=>readFileSync(new URL('../public/world/'+n,import.meta.url));
 const m:TerrainSpec&{file:string}=JSON.parse(read('terrain.json').toString());
 const c:{width:number;height:number;file:string}=JSON.parse(read('cover.json').toString());
 const a=gunzipSync(read(m.file)), t=new Terrain(m,new Int16Array(a.buffer,a.byteOffset,a.byteLength/2));
 const cover=new Cover(c.width,c.height,gunzipSync(read(c.file)));
 return (x:number,z:number)=>{
  const signed=cover.distance(t,x,z),land=signed>=0;
  return {height:t.contactHeight(x,z,land),land,runway:!!runwayAt(x,z),signed};
 };
}

test('Wood Islands is a new ordinary virtual offshore pass, not a runway or a new lighthouse skin',()=>{
 assert.equal(route.id,'wood-islands-harbour');
 assert.equal(route.region,'Queens County');
 assert.ok(!route.runway&&SITES.every(s=>s.id!==route.id));
 const text=departureBriefing(route,'?departure=wood-islands-harbour');
 assert.equal(text,route.note);
 assert.match(text,/Virtual sightseeing only/);
});
test('Wood Islands air start flies by the mapped headland left of center at useful clearance',()=>{
 const surface=mappedSurface(),f=spawn(route,surface),start={x:f.x,z:f.z};
 const sea=surface(f.x,f.z);
 assert.ok(!sea.land&&!sea.runway&&sea.signed<-200);
 assert.ok(sea.height<0&&sea.height>-.1);
 assert.ok(Math.abs(f.y-sea.height-63)<1e-12);
 assert.ok(Math.abs(f.heading-323*RAD)<1e-12);
 const lighthouse=project(-62-44/60-46.1/3600,45+56/60+59.5/3600);
 let minHeight=Infinity,nearest=Infinity,signedRightAtNearest=0,maxTravel=0,overLand=false;
 for(let i=0;i<16*90;i++){
  step(f,neutral,surface,FIXED_STEP);
  const land=surface(f.x,f.z);
  assert.equal(f.status,'flying');
  const d=Math.hypot(lighthouse.x-f.x,lighthouse.z-f.z);
  if(d<nearest){
   nearest=d;
   signedRightAtNearest=Math.cos(f.heading)*(lighthouse.x-f.x)+Math.sin(f.heading)*(lighthouse.z-f.z);
  }
  minHeight=Math.min(minHeight,f.y-land.height);
  maxTravel=Math.max(maxTravel,Math.hypot(f.x-start.x,f.z-start.z));
  overLand||=land.land;
 }
 assert.ok(nearest>50&&nearest<110,'closest stock headland distance: '+nearest);
 assert.ok(signedRightAtNearest<-45,'headland signed right clearance: '+signedRightAtNearest);
 assert.ok(minHeight>59&&maxTravel>760&&overLand,'mapped air-start corridor did not qualify');
});

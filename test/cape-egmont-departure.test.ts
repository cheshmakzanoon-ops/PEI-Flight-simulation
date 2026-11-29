import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {sceneryDeparture,switchSceneryURL} from '../src/app/scenery-profile.ts';
import {departureBriefing} from '../src/app/departure-briefing.ts';
import {CAPE_EGMONT_COASTAL_DEPARTURE as course,SITES,runwayAt} from '../src/sim/places.ts';
import {project,RAD} from '../src/sim/geo.ts';
import {Terrain,OCEAN_Y,type TerrainSpec} from '../src/sim/terrain.ts';
import {Cover} from '../src/sim/cover.ts';
import {FIXED_STEP,spawn,step,neutral} from '../src/sim/flight.ts';

test('Cape Egmont is one last ordinary Dispatch row, bookmarked with no option or existing ordinal changes',()=>{
 assert.deepEqual(course,{
  id:'cape-egmont-coastal-pass',name:'Cape Egmont · coastal pass',region:'Prince County',
  lon:-64.14312980659052,lat:46.402723545106895,heading:90,height:64,
  note:'Begin over the Northumberland Strait and fly east toward Cape Egmont in the original scenery. Virtual sightseeing only, not a navigation route.',
 });
 assert(!course.runway&&SITES.every(s=>s.id!==course.id));
 const ids=[...SITES,course].map(s=>s.id),expected=ids.length-1;
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(sceneryDeparture('',ids),0);
 assert.equal(sceneryDeparture('?departure=wood-invalid',ids),0);
 assert.equal(sceneryDeparture('?departure='+course.id,ids),expected);
 const u=switchSceneryURL('https://flight.invalid/?scenery=detail',false,course.id);
 assert.equal(new URL(u).search,'?departure='+course.id);
 assert.equal(sceneryDeparture(new URL(u).search,ids),expected);
 assert.equal(departureBriefing(course,new URL(u).search),course.note);
 const src=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const appended='SITES.push(CAPE_EGMONT_COASTAL_DEPARTURE)';
 assert.equal(src.split(appended).length,2);
 // The new public row follows every old conditional registration as well
 // as the base list. The same ordinary UI handles Dispatch and Atlas.
 assert(src.indexOf(appended)>src.lastIndexOf('SITES.push(NORTH_CAPE_LIGHT_SITE)'));
 assert(src.indexOf(appended)<src.indexOf('ui=new UI(terrain'));
 assert.match(src,/const directDeparture=bookmark===CAPE_EGMONT_COASTAL_DEPARTURE\.id\?\s*CAPE_EGMONT_COASTAL_DEPARTURE:SITES\.find\(q=>q\.id===bookmark\)/);
});

test('fixed simulator air start crosses original wet to dry using unassisted stock contact',()=>{
 const read=(name:string)=>readFileSync(new URL('../public/world/'+name,import.meta.url));
 const tSpec:TerrainSpec&{file:string}=JSON.parse(read('terrain.json').toString());
 const cSpec:{width:number;height:number;file:string}=JSON.parse(read('cover.json').toString());
 const bytes=gunzipSync(read(tSpec.file));
 const t=new Terrain(tSpec,new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2));
 const c=new Cover(cSpec.width,cSpec.height,gunzipSync(read(cSpec.file)));
 const surface=(x:number,z:number)=>{
  const land=c.distance(t,x,z)>=0;
  return {land,runway:!!runwayAt(x,z),height:t.contactHeight(x,z,land)};
 };
 const f=spawn(course,surface),p0=project(course.lon,course.lat);
 assert.deepEqual({x:f.x,z:f.z},p0);
 assert.deepEqual(surface(f.x,f.z),{land:false,runway:false,height:OCEAN_Y});
 assert.equal(f.y,OCEAN_Y+64);
 assert.equal(f.heading,90*RAD);
 assert.ok(c.distance(t,f.x,f.z)<-200);
 let distance=0,firstDry=0,clearance=Infinity;
 const marks=[420,535,820],observed=[];
 for(let n=0;n<1800&&observed.length<marks.length;n++){
  step(f,neutral,surface,FIXED_STEP);
  distance=Math.hypot(f.x-p0.x,f.z-p0.z);
  const here=surface(f.x,f.z);
  assert(!here.runway);
  assert.equal(f.status,'flying');
  if(here.land&&!firstDry)firstDry=distance;
  clearance=Math.min(clearance,f.y-here.height);
  if(distance>=marks[observed.length])observed.push({distance,land:here.land});
 }
 assert.deepEqual(observed.map(p=>p.land),[false,false,true]);
 assert(observed.every((p,i)=>p.distance>=marks[i]&&p.distance<marks[i]+6.5));
 assert(firstDry>610&&firstDry<623);
 assert(clearance>61);
});

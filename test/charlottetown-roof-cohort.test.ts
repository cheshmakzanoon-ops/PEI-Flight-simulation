import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {project} from '../src/sim/geo.ts';
import {CAPITAL_ROOF_COLLECTION as c} from '../src/render/charlottetown-roof-cohort.ts';
import {roofRowLocks,seatRegisteredRoof,signedRoofTile} from '../src/render/registered-roof-envelope.ts';
import {neutralRoofEdge} from '../src/render/neutral-roof.ts';

const dir=new URL('../public/world/buildings/',import.meta.url);
const index=JSON.parse(readFileSync(new URL('index.json',dir),'utf8')),t=index.tiles.find((x:{id:string})=>x.id===c.id);
const all=readFileSync(new URL(index.file,dir)),wire=all.subarray(t.offset,t.offset+t.bytes),features=JSON.parse(gunzipSync(wire).toString()).features;
const sha=(data:Buffer)=>createHash('sha256').update(data).digest('hex');

test('sealed capital cohort is for the surviving as-found parcel, not a nearby source class',()=>{
 assert.equal(sha(all),c.atlas);assert.equal(sha(wire),c.digest);assert(signedRoofTile(c,sha(all),t));
 const found=roofRowLocks(c,c.atlas,t,c.digest,features);assert.deepEqual([...found!.keys()],[343]);
 assert(!found?.has(19)&&!found?.has(152));assert(!roofRowLocks(c,'modified',t,c.digest,features));
 assert(!roofRowLocks(c,c.atlas,t,undefined,features));assert(!roofRowLocks(c,c.atlas,{...t,offset:t.offset+1},c.digest,features));
 assert(!roofRowLocks(c,c.atlas,{...t,bounds:t.bounds.toReversed()},c.digest,features));assert(!roofRowLocks(c,c.atlas,t,c.digest,features.slice(1)));
 const old=features[343];for(const replacement of [{...old,height:old.height+.01},{...old,minHeight:old.minHeight+.01},
   {...old,holes:[]},{...old,footprint:old.footprint.toReversed()},{...old,footprint:[...old.footprint.slice(1),old.footprint[0]]}]){
  const fake=features.slice();fake[343]=replacement;assert(!roofRowLocks(c,c.atlas,t,c.digest,fake));}
});

test('unrelated altered ground cannot move the registered ridge or invent new exterior features',()=>{
 const p=c.rows[0],ring=p.footprint.map(([lon,lat])=>project(lon,lat));
 const center=ring.reduce((q,a)=>({x:q.x+a.x/ring.length,z:q.z+a.z/ring.length}),{x:0,z:0});
 const at=(x:number,z:number)=>p.cornerGround[ring.findIndex(q=>q.x===x&&q.z===z)];
 const roof=seatRegisteredRoof(p,center,ring,p.groundDatum,at);assert(roof);assert.equal(roof.planes.length,2);
 const cuts=ring.flatMap((a,i)=>neutralRoofEdge(a,ring[(i+1)%ring.length],center,roof.planes).slice(1,-1));assert.equal(cuts.length,2);
 assert(Math.abs(Math.hypot(cuts[1].x-cuts[0].x,cuts[1].z-cuts[0].z)-37.787656)<.001); // local game frame (37.935 m in the native survey CRS)
 for(const x of [NaN,Infinity,p.groundDatum+.46])assert(!seatRegisteredRoof(p,center,ring,x,at));
 assert(!seatRegisteredRoof(p,{...center,x:center.x+.02},ring,p.groundDatum,at));assert(!seatRegisteredRoof(p,center,ring.slice(1),p.groundDatum,at));
 assert(!seatRegisteredRoof(p,center,ring,p.groundDatum,()=>NaN));
 assert(!seatRegisteredRoof(p,center,ring,p.groundDatum,(x,z)=>at(x,z)+(x===ring[9].x&&z===ring[9].z?.51:0)));
 const invalid=ring.slice();invalid[2]={x:NaN,z:0};assert(!seatRegisteredRoof(p,center,invalid,p.groundDatum,at));
});

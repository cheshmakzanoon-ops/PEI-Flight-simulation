import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {standardKingsFieldShoulder} from '../src/app/scenery-profile.ts';
import {safeFieldDismiss,fieldClearance,approachReady,inFieldBox} from '../src/render/kings-field-shoulder/airframe.ts';
import {fieldHeight} from '../src/render/kings-field-shoulder/height.ts';
import {loadKingsFieldPacket} from '../src/render/kings-field-shoulder/packet.ts';
import {readFieldWire} from '../src/render/kings-field-shoulder/wire.ts';
import {PINS} from '../src/render/kings-field-shoulder/pins.ts';
const src=new URL('../tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz',import.meta.url);
const slab=(b:Uint8Array)=>b.slice().buffer as ArrayBuffer;
const flight=(x:number,y:number,z:number,speed=52,status='flying')=>({x,y,z,speed,status});
const check=(s:string)=>standardKingsFieldShoulder(new URLSearchParams(s));
test('only the original Standard search may stage, not source-stripped comparisons',()=>{
 for(const q of ['', 'departure=kings-fields','departure=kings-fields&scenery=standard&diagnostics','departure=other'])assert.equal(check(q),true,q);
 for(const q of ['stockKingsFieldShoulder','departure=kings-fields&woodIslandsDryGrade=1','eastPointRimPreview','railShingle','scenery=detail','diagnostics&diagnostics','departure=kings-fields&departure=kings-fields','scenery=standard&scenery','unknown=0'])assert.equal(check(q),false,q);
});
test('the actual swept path, not just its ending centre, bounds low stock retirement',()=>{
 const a=flight(64100,21,17468),b=flight(64500,21,17468);
 assert.equal(safeFieldDismiss(a),true);assert.equal(safeFieldDismiss(b),true);assert.equal(safeFieldDismiss(a,b),false);
 assert.equal(safeFieldDismiss(flight(64391,19,17481)),false);
 assert.equal(safeFieldDismiss(flight(64391,88,17481)),true);
 assert.equal(safeFieldDismiss(flight(64391,88,17481,52,'stopped')),false);
 for(const v of [NaN,Infinity,-1,161])assert.equal(safeFieldDismiss(flight(64100,88,17468,v)),false);
 assert.equal(approachReady(flight(64100,55,17468),21),false);assert.equal(approachReady(flight(64100,56,17468),21),true);
 assert.equal(inFieldBox(64391,17481),true);assert.equal(inFieldBox(0,0),false);
});
test('near roots and their signed shape reserve veto; stale revisions are not grants',()=>{
 const check=fieldClearance(),stems=new Float32Array([64391,0,17580]),shapes=new Float32Array([12,10,0,0]);
 const r={stems,shapes,total:1,original:1,revision:1};assert.equal(check(r),true);
 stems[2]=17481;assert.equal(check({...r,revision:2}),false);assert.equal(check({...r,total:0,revision:3}),false);
 stems[2]=17515;assert.equal(check({...r,revision:4}),false);shapes[0]=1;shapes[1]=1;assert.equal(check({...r,revision:5}),true);
 shapes[0]=NaN;assert.equal(check({...r,revision:6}),false);
});
test('signed compressed source, expanded and cancellation gates; caller mutation cannot affect acknowledged receiver',async()=>{
 const zip=new Uint8Array(await readFile(src)),raw=new Uint8Array(gunzipSync(zip)),stop=new AbortController();
 const fetchBytes=(u:Uint8Array,status=200)=>async()=>new Response(u.slice(),{status});
 const v=await loadKingsFieldPacket(stop.signal,'https://example.invalid/fixture',fetchBytes(zip));assert.ok(v);assert.equal(raw.byteLength,PINS.length);
 assert.equal(await loadKingsFieldPacket(stop.signal,'x',fetchBytes(zip.subarray(1))),undefined);
 assert.equal(await loadKingsFieldPacket(stop.signal,'x',fetchBytes(zip,206)),undefined);
 const more=new Uint8Array(zip.length+1);more.set(zip);assert.equal(await loadKingsFieldPacket(stop.signal,'x',fetchBytes(more)),undefined);
 stop.abort();assert.equal(await loadKingsFieldPacket(stop.signal,'x',fetchBytes(zip)),undefined);
 raw[100]^=1;assert.equal(await readFieldWire(slab(raw)),undefined);
 // Use the first admitted triangle in each source parent to define mock stock heights.
 // The rendered geometry itself is fully pinned separately; here exercise only physical query semantics.
 const old=PINS.rows.map(([i,j])=>[64194.432+(i-60)*54.402045-PINS.stockOrigin[0],17296.737+(j-37)*52.332277-PINS.stockOrigin[2],64194.432+(i-59)*54.402045-PINS.stockOrigin[0],17296.737+(j-36)*52.332277-PINS.stockOrigin[2],14,14,14,14] as const);
 const end=PINS.rows.map((_,i)=>v.rows[4*i+2]+v.rows[4*i+3]);const h=fieldHeight({p:v.p,faces:v.faces,weight:v.weight,old,end});assert.ok(h);assert.equal(h.maximumBin,32);
 const samples=new Map<string,[number,number]>();
 for(let i=0;i<v.faces.length;i+=3){const ps=[v.faces[i],v.faces[i+1],v.faces[i+2]],x=ps.reduce((n,j)=>n+v.p[j*3],0)/3,z=ps.reduce((n,j)=>n+v.p[j*3+2],0)/3,a=h.sample(x,z)!;
  const tag=a.weight===0?'rim':a.weight===1?'inside':'taper';if(!samples.has(tag))samples.set(tag,[x,z]);}
 assert.deepEqual(new Set(samples.keys()),new Set(['inside','rim','taper']));
 const steady=[...samples.values()].map(([x,z])=>h.sample(x,z));v.p.fill(NaN);v.faces.fill(0);v.weight.fill(0);end.fill(0);
 assert.deepEqual([...samples.values()].map(([x,z])=>h.sample(x,z)),steady);
 for(const [role,[x,z]] of samples){const a=h.sample(x,z)!;assert.equal(h.contact(x,z,13,false,false),13);assert.equal(h.contact(x,z,13,true,true),13);
  if(role==='rim')assert.equal(h.contact(x,z,13,true,false),13);else if(role==='inside')assert.equal(h.contact(x,z,13,true,false),a.y);else assert.ok(Math.abs(h.contact(x,z,13,true,false)-(a.y-(1-a.weight)))<1e-10);}
 assert.equal(h.contact(0,0,13,true,false),13);
});
test('the ordinary moving holder, low/high outcomes and actual fresh Dispatch paths are separate',async()=>{
 const dir=new URL('../tools/art/kings-field-shoulder/standard/',import.meta.url);
 const j=async(n:string)=>JSON.parse(await readFile(new URL(n+'.json',dir),'utf8'));
 for(const [name,t] of [['moving-low',4],['moving-high',7]] as const){
  const r=await j(name),s=await j(name+'-score');
  assert.equal(r.passed,true);assert.deepEqual(r.errors,[]);assert.ok(Math.abs(s.normalFlightSeconds-t)<.2);
  assert.equal(s.outsideActualWorldFaces,0);assert.equal(s.alphaChanges,0);assert.equal(s.addedTriangles,5542);assert.ok(s.over2>=500&&s.maxChannel<=7);
  assert.equal(r.actual.state.measured,true);assert.equal(r.actual.oldImg.queueSHA,r.actual.newImg.queueSHA);assert.equal(r.actual.size[0],1080);
  assert.equal(r.actual.actual.rgba,r.actual.newImg.image.rgba);assert.ok(s.largestThreeGearErrorMetres<1e-9);
 }
 const pre=await j('pre-low'),low=await j('moving-low'),high=await j('moving-high'),ui=await j('dispatch-custody');
 assert.equal(pre.passed,true);assert.deepEqual(pre.previousCanvas,pre.heldCanvas);assert.equal(pre.drawsBefore,pre.end.state.drawCount);assert.deepEqual(pre.end.flight,pre.end.before);
 assert.equal(low.heldCanvas.before,low.heldCanvas.after);assert.equal(low.heldCanvas.drawsBefore,low.heldCanvas.drawsAfter);assert.equal(low.faultEnd.post.notice,'Terrain contact');assert.deepEqual(low.faultEnd.flight,low.faultEnd.before);
 assert.equal(high.stockAfterExactSourceReappeared.cohort,false);assert.equal(high.stockAfterExactSourceReappeared.status,'flying');
 assert.equal(ui.passed,true);assert.equal(ui.requestNames.length,6);assert.equal(ui.events.some((r:{name:string;state:{cohort:boolean}})=>r.name.includes('synthetic Begin')&&!r.state.cohort),true);
 for(const v of ['veto-explicit','veto-stripped','veto-other']){const r=await j(v);assert.equal(r.passed,true);assert.deepEqual(r.requestNames,[]);}
 const cap=await j('height-cap');assert.equal(cap.parentUpperMetres.length,9);assert.ok(Math.max(...cap.parentUpperMetres)<cap.gameDismissLimit);
});

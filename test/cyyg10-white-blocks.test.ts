import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RUNWAYS} from '../src/sim/places.ts';
import {spawn} from '../src/sim/flight.ts';
import {CYYG10_GROUND_SITE,CYYG10_WHITE_BLOCKS,CYYG10_GENERIC_BLOCKS,CYYG10_BLOCK_HALO,cyyg10PaintSwatches,cyyg10BlocksIntersect,cyyg10BlocksRequested,cyyg10Registration} from '../src/render/cyyg10-white-blocks.ts';
import {runwayAtlas} from '../src/render/runway-paint.ts';
test('2020 crosswind artwork accepts only an unchanged strip and unambiguous ordinary Standard query',()=>{
 for(const q of ['','departure=cyyg','departure=cyyg10-crosswind-roll&diagnostics','scenery=standard'])assert.ok(cyyg10BlocksRequested(new URLSearchParams(q)),q);
 for(const q of ['qa','scenery=atlas','scenery=historic','scenery=standard&scenery=','departure=cyyg&departure=cysu','diagnostics&diagnostics','departure=bridge','runway03PavementReview','paint-alternative'])assert.equal(cyyg10BlocksRequested(new URLSearchParams(q)),false,q);
 assert.ok(cyyg10Registration(RUNWAYS));for(const part of [{length:2133.8},{width:46},{ends:['28','10']},{airport:'CYSU'},{p:{...RUNWAYS[1].p,x:RUNWAYS[1].p.x+.001}},{q:{...RUNWAYS[1].q,z:NaN}},{dx:RUNWAYS[1].dx+.001}]){
 const rows=RUNWAYS.map((r,i)=>i===1?{...r,...part}:r);assert.equal(cyyg10Registration(rows),false);}
 assert.equal(cyyg10Registration(RUNWAYS.slice(0,2)),false);
});
test('the observation starts using existing crosswind ground-roll rules, with no new surface or flight mode',()=>{
 const r=RUNWAYS[1];const sample=()=>({height:10,land:true,surface:'runway' as const});const f=spawn(CYYG10_GROUND_SITE,sample);
 assert.equal(f.status,'rolling');assert.equal(f.speed,0);assert.equal(f.heading,r.heading);assert.equal(f.x,r.p.x+r.dx*18);assert.equal(f.z,r.p.z+r.dz*18);
});
test('the known old ink/asphalt must exist in the unmodified atlas, with no permissive canvas fallback',()=>{
 const sw=(x:number,y:number)=>y===235&&x===159?[214,215,201,255]:y===235&&x===188?[65,69,70,255]:[];
 assert.ok(cyyg10PaintSwatches(sw,RUNWAYS,384,2048));for(const bad of [()=>[],()=>[65,69,70,255],()=>[214,215,201,255],()=>[1,2,3,4],()=>{throw Error('unreadable')}])assert.equal(cyyg10PaintSwatches(bad,RUNWAYS,384,2048),false);
 assert.equal(cyyg10PaintSwatches(sw,RUNWAYS,128,2048),false);assert.equal(cyyg10PaintSwatches(sw,RUNWAYS.slice(1),384,2048),false);
});
test('the original Canvas commands are still stock on all six ends, including both existing 225m rectangles',()=>{
 const calls:unknown[][]=[],ctx:any={save(){},restore(){},translate(){},scale(){},rotate(){},fillStyle:'',fillText:(s:string)=>calls.push(['text',s]),fillRect:(...a:number[])=>calls.push(['rect',...a]),getImageData:(x:number,y:number)=>({data:new Uint8Array(y===235&&x===159?[214,215,201,255]:[65,69,70,255])})};
 const c={width:0,height:0,getContext:()=>ctx},saved=Object.getOwnPropertyDescriptor(globalThis,'document');Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>c}});
 try{const x=runwayAtlas();assert.equal(x.map.image,c);assert.equal(x.map.anisotropy,4);assert.deepEqual([c.width,c.height],[384,2048]);assert.ok(x.cyyg10SwatchesReady());assert.equal(calls.filter(k=>k[0]==='text').length,6);
 for(const r of RUNWAYS)for(const col of[27,94])assert.equal(calls.filter(c=>c[0]==='rect'&&c[1]===col&&Math.abs(Number(c[2])-225*2048/r.length)<1e-8&&c[3]===8&&Math.abs(Number(c[4])-36*2048/r.length)<1e-8).length,2);
 for(const b of CYYG10_WHITE_BLOCKS)assert.equal(calls.some(c=>c[0]==='rect'&&Math.abs(Number(c[2])-b.begin*2048/RUNWAYS[1].length)<1e-8&&Math.abs(Number(c[4])-(b.end-b.begin)*2048/RUNWAYS[1].length)<1e-8),false);x.map.dispose();
 }finally{if(saved)Object.defineProperty(globalThis,'document',saved);else Reflect.deleteProperty(globalThis,'document');}
});
test('tile admission covers each limited rotated rectangle, no neighbouring airport or reciprocal end',()=>{
 const r=RUNWAYS[1],p=(s:number,w:number)=>({x:r.p.x+r.dx*s-r.dz*w,z:r.p.z+r.dz*s+r.dx*w});
 for(const b of [...CYYG10_GENERIC_BLOCKS,...CYYG10_WHITE_BLOCKS])for(const s of[b.begin-CYYG10_BLOCK_HALO.along,b.end+CYYG10_BLOCK_HALO.along])for(const w of [b.left-CYYG10_BLOCK_HALO.across,b.right+CYYG10_BLOCK_HALO.across]){const c=p(s,w);assert.ok(cyyg10BlocksIntersect(RUNWAYS,c.x-1e-6,c.z-1e-6,c.x+1e-6,c.z+1e-6));}
 for(const c of[p(1500,0),p(r.length-300,0),RUNWAYS[0].p,RUNWAYS[2].p])assert.equal(cyyg10BlocksIntersect(RUNWAYS,c.x-1,c.z-1,c.x+1,c.z+1),false);
 assert.equal(cyyg10BlocksIntersect(RUNWAYS,0,NaN,1,1),false);
});

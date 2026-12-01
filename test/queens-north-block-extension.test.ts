import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {readNorthStreetPack} from '../src/render/queens-north-street/streetpack-intake.ts';
import {NORTH_STREET as N} from '../src/render/queens-north-street/signed-plan.generated.ts';
import {EXTENT_406 as E} from '../src/render/queens-north-street/block-extension/extent.generated.ts';
import {read406} from '../src/render/queens-north-street/block-extension/intake.ts';
import {chooseResidentVariant} from '../src/render/queens-north-street/block-extension/variant.ts';
import {combinedArt,newFramesComplete} from '../src/render/queens-north-street/block-extension/shape.ts';

const h=x=>createHash('sha256').update(new Uint8Array(x.buffer,x.byteOffset,x.byteLength)).digest('hex');
test('the framed building is an authenticated extension, not a replacement for the primary art',async()=>{
 const c=new AbortController(),source=new URL('https://world.invalid/registered.ns4pack'),f='src/render/queens-north-street/';
 const fallback=(data,status)=>{const r=new Response(data,{status});Object.defineProperty(r,'url',{value:source.href});return r;};
 const a=await readNorthStreetPack(source,N.pack,c.signal,source.origin,async()=>fallback(readFileSync(f+'weatherboard.streetpack'),200));
 const b=await read406(source,c.signal,source.origin,async()=>fallback(readFileSync(f+'block-extension/masonry-frames.ns4pack'),200));
 assert(a&&b);assert(newFramesComplete(b));const united=combinedArt(a,b);assert(united);
 assert.equal(united.position.count,2166);assert.equal(E.additionalRows,1536);
 for(const [k,p]of Object.entries(E.combined)){
  assert.equal(h(united[k].array),p.sha);assert.equal(h(united[k].array.subarray(0,p.size*630)),h(a[k].array));
 }
 assert.equal(await read406(source,c.signal,source.origin,async()=>fallback(null,404)),undefined);
 b.position.setY(0,b.position.getY(0)+.2);
 assert(!newFramesComplete(b));assert(!combinedArt(a,b));
});
const turn=()=>new Promise(r=>setImmediate(r));
const l=(id)=>{
 let alive=true,n=0,p=0,result='authored';
 return {id,ready:()=>alive,paint(b){p++;b();return result;},dispose(){alive=false;n++;},get disposals(){return n;},get paints(){return p;},
  hold(){result='stock';}};
};
test('a pending or missing block never controls a real departure or re-arms mid-flight',async()=>{
 let dispatch=true,closed=0,finish,calls=0;
 const base=l('base'),ext=l('ext'),c=chooseResidentVariant(base,new Promise(r=>{finish=r;}),()=>closed++,()=>dispatch,()=>true);
 assert(c.ready());c.paint(()=>calls++);assert.equal(calls,1);
 dispatch=false;c.paint(()=>calls++);assert.equal(closed,1);finish(ext);await turn();
 assert.equal(ext.disposals,1);c.paint(()=>calls++);assert.equal(calls,3);assert.equal(base.paints,3);assert.equal(ext.paints,0);
 c.dispose();assert.equal(base.disposals,1);assert.equal(closed,1);
});
test('a ready combined candidate borrows one frame only and can fall back without a world replay',async()=>{
 let dispatch=true,calls=0,cl=0;const a=l('old houses'),b=l('combined');
 const seat=chooseResidentVariant(a,Promise.resolve(b),()=>cl++,()=>dispatch,()=>true);
 await turn();dispatch=false;assert.equal(seat.paint(()=>calls++),'authored');
 assert.equal(a.paints,0);assert.equal(b.paints,1);
 b.hold();assert.equal(seat.paint(()=>calls++),'not-visible');assert.equal(calls,2);assert.equal(cl,1);
 assert.equal(seat.paint(()=>calls++),'authored');assert.equal(a.paints,1);assert.equal(calls,3);
 seat.dispose();
});

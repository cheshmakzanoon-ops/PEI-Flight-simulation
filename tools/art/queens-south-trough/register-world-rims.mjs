/** Literal existing World.update outer stitching at each legally selected neighboring LOD. */
import {readFileSync as R} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [C]=process.argv.slice(2),href=x=>pathToFileURL(resolve(C,x)),fp=x=>R(join(C,x));
const {Terrain}=await import(href('src/sim/terrain.ts')),{WORLD_COLS,WORLD_ROWS,GROUND_LIFT}=await import(href('src/sim/coastal-terrain.ts'));
const spec=JSON.parse(fp('public/world/terrain.json')),s=gunzipSync(fp('public/world/'+spec.file));
assert.equal(createHash('sha256').update(s).digest('hex'),spec.sha256);
const t=new Terrain(spec,Int16Array.from({length:s.length/2},(_,i)=>s.readInt16LE(i*2)));
const w=(t.right-t.left)/WORLD_COLS,d=(t.bottom-t.top)/WORLD_ROWS,x0=t.left+15*w,z0=t.top+16*d;
const registered=Array.from({length:4},(_,side)=>Object.fromEntries([8,56,112].map(L=>{
 let a=0,b=0,ratio=112/L;const h=u=>t.atlasElevation(x0+w*(side%2===0?u:side===1?1:0),z0+d*(side%2===1?u:side===2?1:0))+GROUND_LIFT;
 const v=Array.from({length:113},(_,k)=>{if(k%ratio===0){a=h(k/112);b=h(Math.min(1,(k+ratio)/112));}
  return Math.fround(a+(b-a)*(k%ratio)/ratio);});
 return [L,v];
})));
console.log(JSON.stringify({scope:'Only published q15-16 neighboring stock world stitch candidates 8/56/112. No new source or actual stream observation.',terrain:spec.sha256,registered}));

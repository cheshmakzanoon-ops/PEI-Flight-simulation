/** Exact stock World patch and all 3^4 regular rim families. Offline forensic only. */
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
const [repo,fixture]=process.argv.slice(2), uri=pathToFileURL(repo+'/src/').href;
registerHooks({load(u,c,n){
 const r=n(u,c);if(!u.startsWith(uri)||!r.source)return r;
 let s=Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'");
 if(u===uri+'sim/geo.ts'){assert(s.split('Math.cos(phi) / Math.sqrt(t)').length===2);
 s=s.replace('Math.cos(phi) / Math.sqrt(t)','0.688354575693754 / Math.sqrt(t)');}
 return {...r,source:s};
}});
const require=createRequire(join(repo,'package.json')),T=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
const get=n=>import(pathToFileURL(repo+'/src/'+n).href);
const [{Terrain},{World},{WORLD_COLS,WORLD_ROWS}]=await Promise.all(['sim/terrain.ts','render/world.ts','sim/coastal-terrain.ts'].map(get));
const f=p=>read(join(repo,'public/world',p)), j=p=>JSON.parse(f(p)),H=x=>createHash('sha256').update(x).digest('hex');
const spec=j('terrain.json'),bin=gunzipSync(f(spec.file));
assert.equal(H(bin),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const terrain=new Terrain(spec,new Int16Array(bin.buffer,bin.byteOffset,bin.byteLength/2));
const world=Object.assign(Object.create(World.prototype),{terrain,grades:new Map(),mat:new T.MeshBasicMaterial()});
const n=112,w=(terrain.right-terrain.left)/WORLD_COLS,d=(terrain.bottom-terrain.top)/WORLD_ROWS,x0=terrain.left+14*w,z0=terrain.top+16*d;
const mesh=world.patch(x0,z0,w,d,n);mesh.updateMatrixWorld(true);
const a=mesh.geometry.getAttribute('position').array, expected=H(read(fixture));
const results=[];
for(const N of [8,56,112])for(const E of [8,56,112])for(const S of [8,56,112])for(const W of [8,56,112]){
 const copy=a.slice(),levels=[N,E,S,W];
 for(let side=0;side<4;side++){
   const k=levels[side], ratio=n/k;let A=0,B=0;
   const height=u=>terrain.atlasElevation(x0+w*(side%2===0?u:side===1?1:0),z0+d*(side%2===1?u:side===2?1:0))+.12;
   for(let j=0;j<=n;j++){
    if(j%ratio===0){A=height(j/n);B=height(Math.min(1,(j+ratio)/n));}
    const i=side===0?j:side===1?j*(n+1)+n:side===2?n*(n+1)+j:j*(n+1);
    copy[3*i+1]=A+(B-A)*(j%ratio)/ratio;
   }
 }
 if(H(copy)===expected)results.push(levels);
}
const order=['north','east','south','west'];
assert(results.length>0,'Not a known original native ordinary rim');
console.log(JSON.stringify({scope:'Independent original regular rim replay, no scene or optic. Fixed source numerics reconcile complete active stock plane. Does not authorize a new profile.',actualNativePosition:expected,sourceTerrain:H(bin),literalCPUOrigin:mesh.position.toArray(),order,seams:results,unsewn:H(a)},null,2));

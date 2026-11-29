/** Local CPU rehearsal of the actual Roads factory, never the player boot. */
import assert from 'node:assert/strict';
import {readFileSync as file,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as Three from 'three';
const [repo,out]=process.argv.slice(2),src=pathToFileURL(repo+'/src/').href;
registerHooks({load(url,c,next){const r=next(url,c);if(url.startsWith(src)&&r.source!==null&&r.source!==undefined)return {...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")};return r;}});
const local=(p)=>import(pathToFileURL(repo+'/src/'+p).href), world=(p)=>file(repo+'/public/world/'+p), hash=(b)=>createHash('sha256').update(b).digest('hex');
const [{Roads},{Terrain},{Cover},{loadMontagueFoundation,supportedMontagueFoundation},{MONTAGUE_FOUNDATION:q}]=await Promise.all([
 local('render/roads.ts'),local('sim/terrain.ts'),local('sim/cover.ts'),local('sim/montague-foundation.ts'),local('sim/montague-foundation.generated.ts')]);
const fetches=[];
globalThis.fetch=async (input,opts={})=>{
 const u=new URL(String(input),'http://localhost/'),p=u.pathname;assert(u.hostname==='localhost'&&p.startsWith('/world/')&&!p.includes('..'));
 fetches.push([p,[...new Headers(opts.headers)]]);
 try{return new Response(file(resolve(repo,'public'+p)));}catch(e){if(e.code==='ENOENT')return new Response(null,{status:404});throw e;}
};
const t=JSON.parse(world('terrain.json')),c=JSON.parse(world('cover.json'));
const packed=world(q.asset),h=gunzipSync(world(t.file)),lc=gunzipSync(world(c.file));
assert.equal(hash(packed),'1fc0731870b4695526d6f82d4ee98da83c7e49f73bfb477f6fc11174a8bdacea');
assert(supportedMontagueFoundation(hash(world(c.file)),hash(h),hash(lc)));
const found=await loadMontagueFoundation('/world/');assert(found);
const roads=await Roads.prepareMontague();assert(roads?.montagueVerified);assert.equal(roads.roads.length,19465);
assert.equal(roads.digest,'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');
const tg=new Int16Array(h.buffer,h.byteOffset,h.byteLength/2);
const make=(on)=>({t:new Terrain(t,tg,on?[found.ground]:[]),c:new Cover(c.width,c.height,lc,undefined,hash(world(c.file)),undefined,on?found.water:undefined,hash(lc))});
const stock=make(false),measure=make(true),name='Montague Bridge (opt-in feasibility)';
const assemble=async(ctx,preview,scene)=>{
 const r=await Roads.create(scene,ctx.t,undefined,undefined,undefined,preview?{cover:ctx.c}:undefined,roads);
 r.update(42636.96066000539,36949.86778030008);
 return r;
};
const mounts=(scene)=>scene.getObjectByName(name)?.children??[];
const fixed=new Three.Scene(),r=await assemble(measure,true,fixed);
const parts=mounts(fixed);assert.equal(parts.length,8);assert.equal(r.sourceGeometrySha256,roads.digest);assert(r.bridgePreviewActive);
assert.deepEqual(r.previewOwners,['8,7']);assert(r.visible.has('8,7'));
const complete=parts.map(m=>{const g=m.geometry,p=g.getAttribute('position');assert(m.isMesh&&p.array instanceof Float32Array&&p.count>0);
 return {name:m.name,vertices:p.count,indices:g.index?.count??null};});
const vanilla=new Three.Scene(),r0=await assemble(stock,false,vanilla);
assert.equal(mounts(vanilla).length,0);assert(!r0.bridgePreviewActive);assert(r0.visible.has('8,7'));
const fault=make(true),offscreen=new Three.Scene();
fault.t.meshElevation=()=>{throw Error('prospective road seat fault after signed terrain exists');};
await assert.rejects(assemble(fault,true,offscreen),/prospective road seat fault/);
assert(fault.c.montague&&offscreen.children.length===0);
const purelyDetached=async(candidate,scene)=>{
 try{
  const rd=await assemble(candidate,true,scene),m=mounts(scene);assert(rd.bridgePreviewActive&&m.length===8&&rd.visible.has('8,7'));
  return {mode:'complete-detached',terrain:candidate.t,cover:candidate.c,scene};
 }catch{
  const fallback=new Three.Scene(),old=make(false);
  await assemble(old,false,fallback);assert(!old.c.montague&&!mounts(fallback).length);
  return {mode:'stock-detached',terrain:old.t,cover:old.c,scene:fallback};
 }
};
assert.equal((await purelyDetached(make(true),new Three.Scene())).mode,'complete-detached');
const recovery=await purelyDetached(fault,new Three.Scene());assert.equal(recovery.mode,'stock-detached');assert(!recovery.terrain.coastalSurveys.includes(q.ground.id));
const result={scope:'CPU-only actual original code, detached; no product adoption, real pixel or collision statement.',originalWireHash:roads.digest,sourceRows:roads.roads.length,
 bothOriginalOwners:'8,7',cohortMeshParts:complete,measuredWorldCanExistWithoutRoadAssembly:true,
 faultAfterOptionalTerrainFallsBackInDetachedRehearsal:true,fetches:fetches.map(p=>p[0])};
writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));

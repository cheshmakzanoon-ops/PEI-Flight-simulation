/** Local exact project scene-geometry emitter. No renderer, remote or fake camera. */
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync as read,writeFileSync as write,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const [repoArg,rawArg,outArg]=process.argv.slice(2),repo=resolve(repoArg),out=resolve(outArg),raw=resolve(rawArg);
const h=a=>createHash('sha256').update(a).digest('hex'), M=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const w=s=>read(repo+'/public/world/'+s),src=pathToFileURL(realpathSync(repo+'/src')+'/').href;
const c=read(raw+'/receipt.json');assert.equal(h(c),'2b7fc776171cf11f1be9456dd08c80947e26ca48f5d3bafe750a95659dd57e4f');
const j=JSON.parse(c);assert(j.pass&&j.begin.sawTrusted&&j.frames.length===3);
assert.equal(h(read(repo+'/src/render/world.ts')),'cb3e45fedddd45a71d28c127cb9de0418f5a056c687d5950eacc91f608b46371');
registerHooks({
 resolve(i,x,next){return i==='three'||i.startsWith('three/')?next(i,{...x,parentURL:pathToFileURL(repo+'/package.json').href}):next(i,x);},
 load(u,x,next){const a=next(u,x);if(!u.startsWith(src)||!a.source)return a;
  const shaderExports=u===src+'render/world.ts'?'\nexport const egmontOriginalRoleSources=[screenSkyV,skyFrag,vertex,cliffFrag(false)];':'';
  return {...a,source:Buffer.from(a.source).toString()
  .replace('export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);','export const METRES_PER_LON = 76762.59317717305;')
  .replaceAll('import.meta.env.BASE_URL',"'/offline-preflight/'")+shaderExports};}
});
const imp=s=>import(pathToFileURL(repo+'/src/'+s).href);
const [T,{Terrain,OCEAN_Y},{World,egmontOriginalRoleSources:shaders},{loadCoastalSurveys,WORLD_COLS,WORLD_ROWS},{loadHarbourCover},{Cover},p,{coastSegments}]=
 await Promise.all([import('three'),imp('sim/terrain.ts'),imp('render/world.ts'),imp('sim/coastal-terrain.ts'),imp('sim/harbour-cover.ts'),
 imp('sim/cover.ts'),imp('app/scenery-profile.ts'),imp('sim/shoreline.ts')]);
assert.equal(T.REVISION,'187');
const ts=JSON.parse(w('terrain.json')),b=gunzipSync(w(ts.file)),cs=JSON.parse(w('cover.json')),cw=w(cs.file),cb=gunzipSync(cw);
assert.equal(h(b),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(h(cw),'46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863');
assert.equal(h(cb),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const s=new T.Scene(),local=async url=>new Response(read(repo+'/public'+new URL(url).pathname)),base='http://isolated.invalid/world/';
const [surveys,harbour]=await Promise.all([loadCoastalSurveys(base,local),loadHarbourCover(base,local)]);
assert.equal(surveys.length,2);assert.ok(harbour);
const data=new Int16Array(b.buffer,b.byteOffset,b.length/2),terrain=new Terrain(ts,data,surveys);
const cover=new Cover(cs.width,cs.height,new Uint8Array(cb.buffer,cb.byteOffset,cb.length),harbour,cs.compressedSha256,undefined,undefined,h(cb));
const tw=(terrain.right-terrain.left)/WORLD_COLS,td=(terrain.bottom-terrain.top)/WORLD_ROWS,i=4,k=13,side=112;
const tile={i,j:k,lod:side,x0:terrain.left+i*tw,z0:terrain.top+k*td,w:tw,d:td};
const opts=new URLSearchParams('departure=cape-egmont-coastal-pass'),settings=p.sceneryOptions('?'+opts.toString());
const standardOpen=p.standardOpenCoastRequested(settings),orby=p.orbyClosureRequested(settings);
assert(standardOpen&&orby);
const m0=new T.ShaderMaterial({side:T.DoubleSide}),emitter=Object.assign(Object.create(World.prototype),{terrain,cover,scene:s,
 shoreFaces:[],pondMeshes:[],byId:new Map([['4-12',{lod:112}],['5-13',{lod:56}],['4-14',{lod:112}],['3-13',{lod:112}]]),
 reliefActive:new Set(),grades:new Map(),mat:m0});
const ground=emitter.patch(tile.x0,tile.z0,tw,td,side);
const seam=emitter.rebuildPreviewRim(tile,ground),g=ground.geometry;ground.updateMatrixWorld(true);
const packed=(g,label)=>Object.fromEntries([...Object.entries(g.attributes),...(g.index?[['index',g.index]]:[])].map(([n,a])=>{
 const bytes=M(a.array),path=label+'-'+n+'.bin';write(out+'/'+path,bytes);
 return [n,{sha:h(bytes),type:a.array.constructor.name,shape:[a.count,a.itemSize],path,normalized:a.normalized}];
}));
const gt=packed(g,'ground'),origin=ground.position.toArray(),land={P:gt.position.sha,N:gt.normal.sha,UV:gt.uv.sha,E:gt.index.sha,world:origin,seams:seam};
const xyz=g.attributes.position.array,core=new Float32Array(111*111*3);
for(let z=1;z<112;z++)for(let x=1;x<112;x++){const k=(z*113+x)*3;core.set(xyz.subarray(k,k+3),((z-1)*111+x-1)*3);}
const coreP=h(M(core));
for(const f of j.frames)assert.deepEqual({P:f.landSeal.fullP,N:f.landSeal.N,UV:f.landSeal.UV,E:f.landSeal.E,world:f.landSeal.world,seams:f.landSeal.seams},land);
assert(j.frames.every(f=>f.landSeal.match&&f.landSeal.coreP===coreP));
emitter.addShoreFaces(m0,m0.clone(),true,undefined,false,undefined,orby,standardOpen,[m0.clone(),m0.clone()]);
const bounds=[tile.x0,tile.z0,tile.x0+tw,tile.z0+td];
const banks=emitter.shoreFaces.flatMap((m,order)=>{
 const v=m.geometry.attributes.position.array;let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity,l=Infinity,u=-Infinity;
 for(let i=0;i<v.length;i+=3){a=Math.min(a,v[i]);b=Math.min(b,v[i+2]);c=Math.max(c,v[i]);d=Math.max(d,v[i+2]);l=Math.min(l,v[i+1]);u=Math.max(u,v[i+1]);}
 if(a>bounds[2]||b>bounds[3]||c<bounds[0]||d<bounds[1])return [];
 m.updateMatrixWorld(true);assert.deepEqual(m.matrixWorld.elements,new T.Matrix4().elements);
 return [{order,bbox:[a,b,l,c,d,u],types:packed(m.geometry,'shore'+order),vertices:v.length/3}];
});
assert(banks.length>=1);
const originalSegments=coastSegments(cover,terrain).filter(v=>[v.ax,v.bx].some(x=>x>=bounds[0]&&x<=bounds[2])&&[v.az,v.bz].some(z=>z>=bounds[1]&&z<=bounds[3]));
const ocean=new T.Mesh(new T.PlaneGeometry(650000,650000,160,160),new T.ShaderMaterial());ocean.position.y=OCEAN_Y;
ocean.rotation.x=-Math.PI/2;ocean.updateMatrixWorld(true);
const og=ocean.geometry,plane={P:h(M(og.attributes.position.array)),E:h(M(og.index.array)),triangles:og.index.count/3,
 world:ocean.matrixWorld.elements,halfSize:325000,originY:OCEAN_Y};
let min=Infinity;
for(const v of data)if(v!==-32768&&v<min)min=v;
assert(min>=-100);
const {labAerialFragment}=await imp('render/aerial-perspective-lab.ts');
const patched=shaders.map((s,i)=>i%2===1?labAerialFragment(s)?.fragment:s);
assert(patched.every(v=>typeof v==='string'));
const shaderProfiles={original:shaders.map(h),standardAerial:patched.map(h)};
const a={shaderProfiles,scope:'Q655 exact stock CPU geometry against Course B native hashes. Curtain and ocean reconstruction not live observed native byte/owner logs.',
 Q:'f8249a3e3b00f672dbb62e57affeee57a63b8618',native:h(c),engine:T.REVISION,bounds:[terrain.left,terrain.top,terrain.right,terrain.bottom],
 tile:{...tile,bounds},cover:{W:cs.width,H:cs.height,decoded:h(cb),wire:h(cw)},ground:{...land,coreP,typed:gt},
 minimumValidProvinceAtlasSample:min,banks,retainedLocalStockContours:originalSegments,
 coastFlags:{orby,standardOpen},plane};
write(out+'/GEOMETRY.json',JSON.stringify(a,null,2)+'\n');
console.log(JSON.stringify({ground:land,banks:banks.map(x=>[x.order,x.vertices,x.types.position.sha]),originalSegments:originalSegments.length,minimumValidProvinceAtlasSample:min,plane}));

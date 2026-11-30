import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
const [root,plan,output,arm='0',engine='literal']=process.argv.slice(2), delta=Number(arm), uri=pathToFileURL(root+'/src/').href;
assert([-1,0,1].includes(delta)&&['literal','direct'].includes(engine));
registerHooks({load(u,c,n){
 const r=n(u,c);
 if(!u.startsWith(uri)||!r.source)return r;
 let source=Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'");
 if(u===uri+'sim/geo.ts'&&delta){
  const a='export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);';
  assert(source.includes(a));
  source=source.replace(a,'const q64 = new DataView(new ArrayBuffer(8));q64.setFloat64(0,a * RAD * Math.cos(phi) / Math.sqrt(t),true);q64.setBigUint64(0,q64.getBigUint64(0,true)+BigInt('+delta+'),true);export const METRES_PER_LON=q64.getFloat64(0,true);');
 }
 if(u===uri+'render/buildings.ts'){
   const a='  for(let i=0;i<features.length;i++){';
   const b='  let facade=0,measuredDowntownRoofs';
   const c='  if(usedDalton)mesh.userData.daltonMainHip=true;';
   assert([a,b,c].every(k=>source.split(k).length===2));
   source=source.replace(b,' const auditOwnerSpans:number[]=[];\n'+b)
   .replace(a,a+'auditOwnerSpans.push(P.length/3);')
   .replace(c,'  mesh.userData.auditOwnerSpans=auditOwnerSpans;\n'+c);
 }
 if(u===uri+'render/buildings.ts'&&engine==='direct'){
  // Only alternate canonical equivalent square-root for ordinary two-vectors.
  source=source.replaceAll('Math.hypot(', 'hyp2(');
  source='function hyp2(...args:number[]){return Math.sqrt(args.reduce((p,q)=>p+q*q,0))}\n'+source;
 }
 return {...r,source};
}});
const require=createRequire(join(root,'package.json')), T=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
assert.equal(T.REVISION,'187');
const get=(n)=>import(pathToFileURL(root+'/src/'+n).href);
const [{Terrain},geo,{Buildings}]=await Promise.all(['sim/terrain.ts','sim/geo.ts','render/buildings.ts'].map(get));
const H=q=>createHash('sha256').update(q).digest('hex'),file=f=>read(join(root,'public',f)),j=f=>JSON.parse(file(f));
const ti=j('world/terrain.json'),he=gunzipSync(file('world/'+ti.file));
assert.equal(H(he),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const t=new Terrain(ti,new Int16Array(he.buffer,he.byteOffset,he.byteLength/2));
const b=file('world/buildings/index.json'),a=JSON.parse(b),all=file('world/buildings/tiles.pack');
assert.equal(H(b),'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0');assert.equal(a.sha256,H(all));
const q=a.tiles.find(x=>x.id==='q02321'),wire=all.subarray(q.offset,q.offset+q.bytes);assert.equal(H(wire),q.sha256);
const rows=JSON.parse(gunzipSync(wire)).features;
const scene=new T.Scene(), sky=new T.Texture();sky.mapping=T.EquirectangularReflectionMapping;scene.environment=sky;
const B=Reflect.construct(Buildings,[scene,t,[q],{read(){throw Error('local only')}},a.sha256]);
const m=B.generate(rows,B.tiles[0]);m.updateMatrixWorld(true);const g=m.geometry;
const s=JSON.parse(read(plan)).site;
const seed=geo.project(s.lon,s.lat), V=g.getAttribute('uv');
write(output+'.uv',V.array);
console.log(JSON.stringify({delta,engine,scale:[geo.METRES_PER_LON,geo.METRES_PER_LAT], matrix:m.matrixWorld.toArray(), terrainBounds:[t.left,t.right,t.top,t.bottom],spawn:[seed.x,t.contactHeight(seed.x,seed.z,true)+s.height,seed.z], n:V.count, ownerStarts:m.userData.auditOwnerSpans,
 lanes:Object.fromEntries(Object.entries(g.attributes).map(([k,z])=>[k,H(z.array)]))}));

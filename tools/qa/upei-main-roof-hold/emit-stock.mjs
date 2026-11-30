import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync} from 'node:fs';
import {gunzipSync as unzip} from 'node:zlib';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {registerHooks} from 'node:module';
import * as T from 'three';
const [repoPath,out]=process.argv.slice(2);
const repo=resolve(repoPath),root=url(repo+'/src/').href;
registerHooks({load(u,c,n){const r=n(u,c);return u.startsWith(root)&&r.source?{...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:r;}});
const imp=p=>import(url(resolve(repo,p)).href),asset=p=>read(resolve(repo,'public/world',p)),J=p=>JSON.parse(asset(p));
const H=x=>createHash('sha256').update(x).digest('hex');
const [{Terrain},{Buildings},{project,geographic},{readRoofTone},{ROOF_TONES,TONE_ATLAS_SHA}]=await Promise.all(
 ['src/sim/terrain.ts','src/render/buildings.ts','src/sim/geo.ts','src/render/roof-tone.ts','src/render/roof-tone.generated.ts'].map(imp));
const atlas=J('buildings/index.json'),pack=asset('buildings/tiles.pack');
assert.equal(H(pack),atlas.sha256);assert.equal(H(pack),TONE_ATLAS_SHA);
const tm=J('terrain.json'),raw=unzip(asset(tm.file));
assert.equal(H(raw),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const terrain=new Terrain(tm,new Int16Array(Uint8Array.from(raw).buffer));
const origin=[4722.036062017916,27035.379604540376],reach=700;
const selected=atlas.tiles.filter(t=>{
 const el=project(t.bounds[0],t.bounds[3]),br=project(t.bounds[2],t.bounds[1]);
 return Math.max(0,el.x-origin[0],origin[0]-br.x,el.z-origin[1],origin[1]-br.z)<=reach;
});
const s=new T.Scene(),environment=new T.Texture();environment.mapping=T.EquirectangularReflectionMapping;s.environment=environment;
const owner=Reflect.construct(Buildings,[s,terrain,selected,{read(){throw Error('no network');}},atlas.sha256]);
const keep=[],stock={};
for(const t of owner.tiles){
 const w=pack.subarray(t.offset,t.offset+t.bytes);assert.equal(H(w),t.sha256);
 const rows=JSON.parse(unzip(w)).features;assert.equal(rows.length,t.count);
 const full=owner.generate(rows,t,false,undefined,false,t.sha256);full.updateMatrixWorld(true);
 const expectedAttrs=full.geometry.attributes;
 const sh=Object.fromEntries(Object.entries(expectedAttrs).map(([k,a])=>[k,H(a.array)]));
 if(t.id==='q1200031'){
  assert.equal(sh.position,'0174c33071d0d0199fe73faf5c79826e2586945585d0f2c57a2ea854f3b637ec');
  assert.equal(expectedAttrs.position.count,24762);
 }
 const B=t=>Object.values(t).map(p=>p);
 const no={footprint:[],height:0},f=new Array(rows.length).fill(no);
 const shift=new T.Vector3().setFromMatrixPosition(full.matrixWorld);let vertexStart=0;
 for(const [i,q] of rows.entries()){
  f[i]=q;
  const single=owner.generate(f,t,false,undefined,false,t.sha256),attrs=single.geometry.attributes,n=attrs.position.count;
  assert.equal(single.geometry.index,null);
  for(const [key,attrib] of Object.entries(attrs))assert.equal(
   H(attrib.array),H(expectedAttrs[key].array.subarray(vertexStart*attrib.itemSize,(vertexStart+n)*attrib.itemSize)),`${t.id}/${i} ${key}`);
  const first=vertexStart;vertexStart+=n;f[i]=no;
  const feet=q.footprint.map(([lon,lat])=>project(lon,lat));
  const x=feet.reduce((v,x)=>v+x.x,0)/feet.length,z=feet.reduce((v,x)=>v+x.z,0)/feet.length;
  if(!n||Math.hypot(x-origin[0],z-origin[1])>reach+220){single.geometry.dispose();continue;}
  const p=attrs.position,r=attrs.topFlag,colors=attrs.color,uv=attrs.uv;
  const q0={tile:t.id,row:i,first,stop:vertexStart,world:[x,z],coordinate:geographic(x,z),footprint:q.footprint,
   stockHeight:q.height,stockMinimum:q.minHeight,roofTone:readRoofTone(atlas.sha256,t.id,i,q.footprint)??null,fa:attrs.facadeStyle.getX(0),triangles:[]};
  for(let j=0;j<n;j+=3){
   assert(r.getX(j)===r.getX(j+1)&&r.getX(j+1)===r.getX(j+2));
   q0.triangles.push({index:first+j,role:r.getX(j),color:[colors.getX(j),colors.getY(j),colors.getZ(j)],
    uv:[j,j+1,j+2].map(k=>[uv.getX(k),uv.getY(k)]),p:[j,j+1,j+2].map(k=>new T.Vector3().fromBufferAttribute(p,k).add(shift).toArray())});
  }
  single.geometry.dispose();keep.push(q0);
 }
 assert.equal(vertexStart,expectedAttrs.position.count);
 stock[t.id]={attrs:sh,wire:t.sha256,verts:vertexStart,model:full.matrixWorld.toArray(),side:full.material.side};
 full.geometry.dispose();
}
const result={scope:'Exact whole original regular model CPU Three emitter with all six byte streams split by old row; no native per-pixel visibility claim.',
 atlas:atlas.sha256,stock,roofToneRowsQ1200031:ROOF_TONES.q1200031?.map(r=>r[0]),rows:keep};
writeFileSync(resolve(out),JSON.stringify(result)+'\n',{flag:'wx'});
console.log(JSON.stringify({tiles:Object.keys(stock),roofs:result.roofToneRowsQ1200031,nearRows:keep.length},null,2));

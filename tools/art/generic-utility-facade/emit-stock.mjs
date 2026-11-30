import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import * as T from 'three';
const [repoArg,out]=process.argv.slice(2),repo=resolve(repoArg);
const lock=JSON.parse(read(new URL('./STUDIO-LOCK.json',import.meta.url)));
const receipt=read(new URL('./AUTHOR-STOCK-SEATS.json',import.meta.url));
const H=b=>createHash('sha256').update(b).digest('hex');
assert.equal(H(receipt),'9d08681f79cfaa6f4c3fe920f1702a2aa57a2a54045217cb1d922ff348b75653');
const documented=JSON.parse(receipt).rows.find(r=>r.owner===lock.sourceOwner);
assert.equal(documented.type,'generic');assert.equal(documented.spatial,'author');
const base=url(repo+'/src/').href;
registerHooks({load(u,c,n){const r=n(u,c);return u.startsWith(base)&&r.source?{...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:r;}});
const imp=p=>import(url(resolve(repo,'src',p)).href),a=p=>read(resolve(repo,'public/world',p));
const [{Terrain},{Buildings}]=await Promise.all([imp('sim/terrain.ts'),imp('render/buildings.ts')]);
const ib=a('buildings/index.json'),b=a('buildings/tiles.pack'),atlas=JSON.parse(ib);
assert.equal(H(ib),'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0');assert.equal(H(b),lock.atlas);
const tm=JSON.parse(a('terrain.json')),ground=gunzipSync(a(tm.file));
assert.equal(H(ground),lock.terrain);
const terrain=new Terrain(tm,new Int16Array(Uint8Array.from(ground).buffer)),[tile,ordinal]=lock.sourceOwner.split(':');
const q=atlas.tiles.find(p=>p.id===tile);assert(q);
const w=b.subarray(q.offset,q.offset+q.bytes);
assert.equal(H(w),q.sha256);assert.equal(H(w),JSON.parse(receipt).bundle[tile].wire);
const decoded=JSON.parse(gunzipSync(w)),features=decoded.features,H0=features[+ordinal].height;
assert.equal(H0,3.66);assert.equal(features.length,q.count);
const scene=new T.Scene(),env=new T.Texture();env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;
const B=Reflect.construct(Buildings,[scene,terrain,[q],{read(){throw Error('unexpected transport');}},lock.atlas]);
const stock=B.generate(features,B.tiles[0],false,undefined,false,q.sha256);stock.updateMatrixWorld(true);
assert(stock.material===B.mat);assert.equal(stock.geometry.index,null);assert.equal(stock.geometry.groups.length,0);
const doc=JSON.parse(receipt).bundle[q.id];assert.deepEqual(stock.matrixWorld.toArray(),doc.matrix);
const geo={};
for(const [key,x] of Object.entries(stock.geometry.attributes)){
 assert.equal(H(x.array),doc.attributes[key]);
 const body=x.array.subarray(documented.start*x.itemSize,documented.end*x.itemSize);
 assert.equal(H(body),documented.pins[key]);
 const words=body instanceof Float32Array?[...new Uint32Array(body.buffer,body.byteOffset,body.length)]:[...body];
 geo[key]={itemSize:x.itemSize,kind:body.constructor.name,hash:H(body),words};
}
assert.equal(geo.position.hash,lock.sourceStockPositionSHA256);
assert(geo.facadeStyle.words.every(v=>v===0));
assert.deepEqual(Object.keys(geo).sort(),['color','facadeStyle','normal','position','topFlag','uv']);
const shader={vertex:stock.material.vertexShader,fragment:stock.material.fragmentShader,
 vertexHash:H(stock.material.vertexShader),fragmentHash:H(stock.material.fragmentShader),side:stock.material.side,
 opaque:!stock.material.transparent&&stock.material.opacity===1,depthWrite:stock.material.depthWrite,depthTest:stock.material.depthTest};
assert(shader.opaque&&shader.depthWrite&&shader.depthTest&&shader.side===T.DoubleSide&&Object.keys(stock.material.uniforms).length===0);
const model=doc.matrix, center=[0,0,0], lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
const p=new Float32Array(Uint32Array.from(geo.position.words).buffer);
for(let i=0;i<p.length;i++) {const k=i%3,v=p[i];lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);}
for(let i=0;i<3;i++)center[i]=(lo[i]+hi[i])/2;
const studyFloor=lo[1]+.47;
const payload={purpose:lock.scope,atlas:lock.atlas,sourceHeight:H0,shader,geo,model,
 center:[center[0]+model[12],studyFloor,center[2]+model[14]],
 bounds:{lo,hi},studyFloor,views:lock.views,raster:lock.raster,triangles:documented.triangles};
write(resolve(out),JSON.stringify(payload)+'\n',{flag:'wx'});
console.log(JSON.stringify({model:stock.uuid,geo:geo.position.hash,center:payload.center,shader:shader.fragmentHash,faces:payload.triangles}));

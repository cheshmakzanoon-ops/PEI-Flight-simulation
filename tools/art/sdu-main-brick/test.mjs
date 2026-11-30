import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {gunzipSync as unzip} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {SDU_BRICK as S,armState,brickReference,buildBrickPacket,diffuseBrick,exactSduModelUniform,roleUsesBacking,spliceBrickSource,stockGeometryShape} from './sdu-brick.ts';
const H=b=>createHash('sha256').update(b).digest('hex');
const repo=resolve(process.env.PEI_REPO??'.'),scope=url(repo+'/src/').href;
registerHooks({load(u,c,n){const r=n(u,c);return u.startsWith(scope)&&r.source?{...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:r;}});
const imp=x=>import(url(resolve(repo,x)).href), asset=x=>read(resolve(repo,'public/world',x));
const [{Buildings},{Terrain}]=await Promise.all([imp('src/render/buildings.ts'),imp('src/sim/terrain.ts')]);
const index=JSON.parse(asset('buildings/index.json')),bytes=asset('buildings/tiles.pack'),tile=index.tiles.find(r=>r.id===S.tile);
assert.equal(H(bytes),S.atlas);const part=bytes.subarray(tile.offset,tile.offset+tile.bytes);
assert(H(part)===S.wire&&tile.offset===S.offset&&tile.bytes===S.wireBytes&&tile.count===S.rows);
const features=JSON.parse(unzip(part)).features;
const tm=JSON.parse(asset('terrain.json')),terrainBytes=unzip(asset(tm.file));
assert.equal(H(terrainBytes),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const atlasArgs={atlas:S.atlas,tile:S.tile,ordinal:S.row,rowCount:features.length,packed:part};
const t=new Terrain(tm,new Int16Array(Uint8Array.from(terrainBytes).buffer));
const soil=(native=true)=>{
 const sc=new T.Scene(), sky=new T.Texture();sky.mapping=T.EquirectangularReflectionMapping;sc.environment=sky;
 const b=Reflect.construct(Buildings,[sc,t,[tile],{read(){throw Error('network refused');}},index.sha256]);
 const m=b.generate(features,b.tiles[0],false,undefined,false,tile.sha256);
 sc.add(m);m.updateMatrixWorld(true);
 // Our Node source re-emission is not a browser attestation. Confirm the
 // actual generator first; emulate only the exact authorized native pointer
 // transform in this detached test, without editing the typed geometry.
 assert.equal(m.position.x,5320.069901440738);
 if(native){m.position.x=S.transform[12];m.updateMatrixWorld(true);}

 return {sc,m,b};
};
test('exact source match, walls typed role bound and original whole game owner is never mutated',async()=>{
 const {sc,m}=soil(), material=m.material,geometry=m.geometry,childCount=sc.children.length;
 const slot=await buildBrickPacket(m,atlasArgs);assert(slot);
 const armed=slot.variant;
 assert.equal(sc.children.length,childCount);assert.equal(m.material,material);assert.equal(m.geometry,geometry);
 assert.equal(armed.opacity,material.opacity);assert.equal(armed.side,material.side);
 assert.equal(armed.depthWrite,material.depthWrite);assert.equal(armed.transparent,material.transparent);
 assert.equal(armed.depthFunc,material.depthFunc);assert.equal(armed.polygonOffset,material.polygonOffset);
 assert.equal(armed.colorWrite,material.colorWrite);assert.equal(armed.onBeforeCompile,material.onBeforeCompile);
 assert.deepEqual(Object.keys(armed.uniforms).sort(),[...Object.keys(material.uniforms),'sduBrickGain','sduBrickMarker'].sort());
 for(const [k,u] of Object.entries(material.uniforms))assert.equal(armed.uniforms[k],u);
 assert.deepEqual([...m.matrixWorld.elements],S.transform);
 const attrs=geometry.attributes;
 for(const k of Object.keys(attrs))assert.equal(H(attrs[k].array),S.lanes[k]);
 for(let v=S.wholeWall[0];v<S.roof[1];v++){
  assert.equal(attrs.topFlag.getX(v),Number(v>=S.roof[0]));
  assert.equal(attrs.facadeStyle.getX(v),0);
 }
 assert.deepEqual([armed.uniforms.sduBrickGain.value,armed.uniforms.sduBrickMarker.value],[0,0]);
 for(const mode of ['neutral','brick','substrateA','substrateB']){
  assert(slot.arm(mode));assert.deepEqual([armed.uniforms.sduBrickGain.value,armed.uniforms.sduBrickMarker.value],armState(mode));
 }
 slot.close();slot.close();assert(!slot.still()&&!slot.arm('brick'));assert.equal(m.material,material);
});
test('source splice leaves old lines, windows, depth, alpha and roof intact; both marks only at same eligible backing',()=>{
 const {m}=soil(),v=m.material.vertexShader,f=m.material.fragmentShader,s=spliceBrickSource(v,f);
 assert(s);assert.equal(H(v),S.vertex);assert.equal(H(f),S.fragment);
 assert.match(s.vertex,/gl_VertexID>=8664&&gl_VertexID<8676/);
 for(const text of f.trim().split('\n').filter(x=>x.trim()))assert(s.fragment.includes(text),text);
 assert.match(s.fragment,/roof==0\.&&facade==0\.&&glass==0\.&&reveal==0\.&&sill==0\.&&mullion==0\./);
 const cs=s.fragment.indexOf('#include <colorspace_fragment>');
 const body=s.fragment.slice(cs);
 assert.equal((body.match(/gl_FragColor\.rgb=/g)||[]).length,2);
 assert(body.includes('sduEligible&&sduBrickMarker==1')&&body.includes('sduEligible&&sduBrickMarker==2'));
 for(const t of ['gl_FragDepth','gl_FragColor.a=','texture(','discard'])assert.equal(s.fragment.split(t).length,f.split(t).length);
 assert(!spliceBrickSource(v,f.replace('float glass=band(grid.x,.17,.79)','float fakeGlass=band(grid.x,.17,.79)')));
 assert(!spliceBrickSource(v+'void main(){vec4 p=modelMatrix',f));
 assert.throws(()=>armState('other'));
});
test('illustrative muted red on actual diffusor, luminance retained; any trim or foreign role stays neutral',()=>{
 const c=[.27049779891967773,.2158605009317398,.17144110798835754], masks=[0,0,0,0], which=8664;
 assert(new T.Color(0xaa685b).toArray().every((v,i)=>Math.abs(v-brickReference[i])<3e-10));
 assert(roleUsesBacking(which,c,masks,0,0));
 const x=diffuseBrick(c,1,true);
 const l=q=>q[0]*.2126+q[1]*.7152+q[2]*.0722;
 const enc=x=>(1.055*x**(1/2.4)-.055)*255;
 assert(Math.abs(l(x)-l(c))<5e-16);
 const delta=x.map((v,i)=>enc(v)-enc(c[i]));
 assert(delta[0]>=22&&delta[0]<=32);assert(delta[1]<=-7&&delta[1]>=-13);assert(delta[2]<=-8&&delta[2]>=-16);
 assert.equal(diffuseBrick(c,0,true),c);assert.equal(diffuseBrick(c,1,false),c);
 for(let i=0;i<4;i++){
  const q=masks.slice();q[i]=1e-9;assert(!roleUsesBacking(which,c,q,0,0));
 }
 for(const v of [8603,8604,8610,8663,8676,8706,Infinity])assert(!roleUsesBacking(v,c,masks,0,0));
 assert(!roleUsesBacking(which,c,masks,1,0));assert(!roleUsesBacking(which,c,masks,0,1));
});
test('foreign source, wrong role, replaced buffer or unversioned bytes refuse before and/or retire on delegate check',async()=>{
 let a=soil();assert(!await buildBrickPacket(a.m,{...atlasArgs,ordinal:112}));
 assert(!await buildBrickPacket(a.m,{...atlasArgs,packed:Uint8Array.from(part,()=>0)}));
 let q=a.m.geometry.attributes.color;q.array[0]+=.1;assert(!await buildBrickPacket(a.m,atlasArgs));
 a=soil();a.m.material.depthWrite=false;assert(!await buildBrickPacket(a.m,atlasArgs));
 a=soil();a.m.geometry.attributes.normal.needsUpdate=true;assert(!stockGeometryShape(a.m.geometry));
 a=soil();a.m.position.y=1;assert(!await buildBrickPacket(a.m,atlasArgs));a=soil();
 const ready=await buildBrickPacket(a.m,atlasArgs);assert(ready?.still());
 a.m.geometry.attributes.color.array=a.m.geometry.attributes.color.array.slice();
 assert(!ready.still()&&!ready.arm('brick'));
});

test('only two exact old independently signed browser model tuples agree with live admission; Node is refused, no near-equality rule',async()=>{
 const file=process.env.PEI_PRIOR_NATIVE;
 assert(file,'PEI_PRIOR_NATIVE must be the exact prior independent receipt.json');
 const raw=read(file);assert.equal(H(raw),'378c0c213c1fd3ddb750d151857e3ac2ea07b3a6aaa97da1db0520a49bced9a3');
 const past=JSON.parse(raw);assert(past.pass&&past.observed.length===2);
 for(const q of past.observed)assert.deepEqual(q.raw.owner.matrix,S.transform);
 const cpu=soil(false).m,actual=soil().m;
 assert.notEqual(cpu.matrixWorld.elements[12],actual.matrixWorld.elements[12]);
 assert.notEqual(cpu.position.x,S.transform[12]);
 assert(!await buildBrickPacket(cpu,atlasArgs));
 const upload=new Float32Array(actual.matrixWorld.elements);
 assert.deepEqual(upload,new Float32Array(cpu.matrixWorld.elements));
 assert(exactSduModelUniform(upload));assert(!exactSduModelUniform(actual.matrixWorld.elements));
 const corrupt=upload.slice();corrupt[12]+=.01;assert(!exactSduModelUniform(corrupt));
 actual.position.x=5320.069901440740;
 actual.updateMatrixWorld(true);
 assert(exactSduModelUniform(new Float32Array(actual.matrixWorld.elements)));
 assert(!await buildBrickPacket(actual,atlasArgs));
});

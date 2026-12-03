/** Verify emitted stock owner bytes of the frozen 2D groups only. */
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync as unzip} from 'node:zlib';
const N=resolve(process.argv[2]),P=read(new URL('./PRELOCK.json',import.meta.url)),sealed=JSON.parse(P),s=read(process.argv[3]),R=JSON.parse(s);
const H=b=>createHash('sha256').update(b).digest('hex');
assert.equal(H(P),'b06a246720c8c02efd856f7ccbbd66e90e7710f1198a05384acfb633beaf4416');
assert.equal(R.frozenProtocol,H(P));assert.equal(R.publishedMain,sealed.publishedMain);
const file=n=>read(join(N,n)),json=n=>JSON.parse(file(n)),use=n=>import(pathToFileURL(join(N,n)).href);
const unit=pathToFileURL(join(N,'src/render/buildings.ts')).href;
assert.equal(H(file('src/render/buildings.ts')),sealed.input.buildingsTS);
const capture=Symbol.for('residential-static-exact-layout');
registerHooks({load(url,context,next){
 const y=next(url,context);
 if(url!==unit)return y;
 const n='  const qaEligible=new Set<number>();', a='   if(qaStarts)qaStarts.push(P.length/3);',b='  return mesh;'+String.fromCharCode(10)+' }'+String.fromCharCode(10)+'}';
 let o=Buffer.from(y.source).toString();
 for(const k of [n,a,b]) assert(o.includes(k)&&o.indexOf(k)===o.lastIndexOf(k));
 return {...y,source:o.replace(n,n+'const scoutOldStarts=[];')
   .replace(a,'   scoutOldStarts.push(P.length/3);'+String.fromCharCode(10)+a)
   .replace(b,'  globalThis[Symbol.for("residential-static-exact-layout")]=[...scoutOldStarts,P.length/3];'+String.fromCharCode(10)+b)};
}});
const [T,G,{Terrain},{Buildings}]=await Promise.all([use('node_modules/three/build/three.module.js'),use('src/sim/geo.ts'),use('src/sim/terrain.ts'),use('src/render/buildings.ts')]);
const idxFile=file('public/world/buildings/index.json'),A=JSON.parse(idxFile),p=file('public/world/buildings/'+A.file);
assert.equal(H(idxFile),sealed.input.atlasIndex);assert.equal(H(p),sealed.input.atlasPack);
const tv=file('public/world/terrain.json'),t=JSON.parse(tv),tz=unzip(file('public/world/'+t.file));
assert.equal(H(tv),sealed.input.terrainManifest);assert.equal(H(tz),t.sha256);
const t0=new Terrain(t,new Int16Array(tz.buffer,tz.byteOffset,tz.length/2));
const arr=q=>Buffer.from(q.buffer,q.byteOffset,q.byteLength);
const pin=(atts,a,b)=>Object.fromEntries(Object.entries(atts).map(([k,x])=>[k,H(arr(x.array.subarray(a*x.itemSize,b*x.itemSize)))]));
const byTile={};
for(const g of R.groups)for(const u of g.members){
 const [tile,i]=u.id.split('/');
 (byTile[tile]??=[]).push({u,i:Number(i)});
}
const reports={};
for(const [id,group]of Object.entries(byTile)){
 const q=A.tiles.find(x=>x.id===id),w=p.subarray(q.offset,q.offset+q.bytes),wsha=H(w);
 assert.equal(wsha,q.sha256);const r=JSON.parse(unzip(w)).features;assert.equal(r.length,q.count);
 const scene=new T.Scene(); scene.environment=new T.Texture();scene.environment.mapping=T.EquirectangularReflectionMapping;
 const bb=new Buildings(scene,t0,[q],{read(){throw Error('network disabled');}},A.sha256);
 const m=bb.generate(r,bb.tiles[0],false,undefined,false,wsha); const g=m.geometry,t=g.attributes;
 m.updateMatrixWorld();
 const N=t.position.count,start=globalThis[capture];assert(g.index===null&&start?.length===q.count+1&&start[0]===0&&start.at(-1)===N);
 assert.deepEqual(Object.keys(t).sort(),['color','facadeStyle','normal','position','topFlag','uv']);
 assert(m.material===bb.mat);
 let owners=[];
 for(const {u,i}of group){
  const f=r[i],[a,b]=start.slice(i,i+2); assert(b>a&&a%3===0&&b%3===0);
  assert.deepEqual(f.footprint,u.wgs84ExactStockFootprint);
  assert.equal(H(JSON.stringify(f)),u.originalRecordCompactSHA256);
  assert.equal(wsha,u.signedQ.sha256);
  const roofRows=[],roofY=[],wallRows=[];
  const [p0,p1]=[f.footprint[u.roadwardOldOutlineEdge],f.footprint[(u.roadwardOldOutlineEdge+1)%f.footprint.length]].map(x=>G.project(...x));
  const dx=p1.x-p0.x,dz=p1.z-p0.z,l=Math.hypot(dx,dz);
  for(let k=a;k<b;k+=3){
   const role=t.topFlag.getX(k);
   for(let j=k;j<k+3;j++){assert.equal(t.topFlag.getX(j),role);assert.equal(t.facadeStyle.getX(j),0);}
   if(role===1){roofRows.push([k,k+3]);for(let j=k;j<k+3;j++)roofY.push(t.position.getY(j));}
   else{
    assert.equal(role,0);
    const ext=[k,k+1,k+2].map(j=>{
     const x=t.position.getX(j)+m.position.x-p0.x,z=t.position.getZ(j)+m.position.z-p0.z;
     return [Math.abs(x*dz-z*dx)/l,(x*dx+z*dz)/l];
    });
    if(ext.every(([f,p])=>f<.001&&p>=-.001&&p<=l+.001)&&Math.max(...ext.map(j=>j[1]))-Math.min(...ext.map(j=>j[1]))>1)
     wallRows.push([k,k+3]);
   }
  }
  assert(wallRows.length===2&&wallRows[0][1]===wallRows[1][0]&&roofRows.length>0,u.id);
  owners.push({id:u.id,oldSpan:[a,b],rawSixLaneOwnerSHA256:pin(t,a,b),roadwardOldWallSpan:[wallRows[0][0],wallRows[1][1]],
   rawSixLaneRoadwardEaveToFootWallSHA256:pin(t,wallRows[0][0],wallRows[1][1]),roofTriangleCount:roofRows.length,
   roleStyle:0,roofOldSyntheticWorldYRange:[Math.min(...roofY),Math.max(...roofY)],nonindexedOldAttrs:true});
 }
 reports[id]={wire:q.sha256,typedOldVertexCount:N,oldWorldTransform:m.matrixWorld.elements,oldWholeTypedSHA256:pin(t,0,N),owners};
 g.dispose();
}
console.log(JSON.stringify({mode:'exact existing stock compute only; no rendered view or stock load state',geometryProtocol:H(P),geometryShortlistSHA:H(s),
 oldPublishedRuntimeHashAssociation:R.publishedMain,oldBankReceipts:reports},null,2));

/** CPU-only exact original material and wall role custody, not a renderer hook. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
const [old,output]=process.argv.slice(2).map(x=>resolve(x));
const sha=x=>createHash('sha256').update(x).digest('hex');
const file=(p,h)=>{const b=readFileSync(p);assert.equal(sha(b),h,p);return b;};
const json=(p,h)=>JSON.parse(file(p,h));
const put=(n,b)=>writeFileSync(resolve(output,n),b,{flag:'wx'});
const STOCK_LOCK='bce899c3aaa77e2ca08455eeb9e0c3838441937a0042c20fb522e95fdc18cb3c';
const OBSERVER_RECEIPT='398a51a373c7bdd21bc687880b8b182fe0211c9eefc79cfa6558c959b11ad243';
const OLD_ONLY_SCORE='4e98ff1f2592a392a6a814cce1cfc88eeb58e651aacb4060b556ddc46fc385e2';
const Q718='2ef28aa4e450b1779d948ebd3b3e3ce3a088bd36';
const OWNERS=[48,237,262,354,573];
const oldScope=json(resolve(old,'OLD-SCOPE.json'),STOCK_LOCK);
const oldScore=json(resolve(old,'authorized-finite-uv/eligibility.json'),OLD_ONLY_SCORE);
const receipt=json(resolve(old,'authorized-finite-uv/receipt.json'),OBSERVER_RECEIPT);
assert.equal(receipt.nativeCompleted,true);assert.equal(receipt.base,Q718);
assert(oldScore.qualified&&oldScore.strictGeometricExit&&oldScore.noArt&&!oldScore.productPermission);
assert.deepEqual(oldScore.commonOriginalWalls,OWNERS.map(n=>'q22301/'+n));
assert.deepEqual(oldScope.windowM,[[280,289],[308,317],[476,485]]);
const locked=oldScope.target;
assert.equal(locked.id,'q22301');assert.equal(oldScope.protected.id,'q221232');assert(oldScope.protected.offLimitsWhole);
const publicRoot=resolve(old,'app/public');
const base=pathToFileURL(resolve(old,'app/src')+'/').href;
registerHooks({load(url,context,next){
 const r=next(url,context);
 if(!url.startsWith(base)||!r.source)return r;
 return {...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'").replaceAll('import.meta.env?.BASE_URL',"'/'")};
}});
const [{Terrain},{Buildings},{originalWallUV,OLD_NODE_UV}]=await Promise.all(['sim/terrain','render/buildings','tignish-original/original-uv'].map(x=>import(base+x+'.ts')));
const assets=p=>readFileSync(resolve(publicRoot,'world',p));
const js=p=>JSON.parse(assets(p));
const table=js('buildings/index.json');const pack=assets('buildings/'+table.file);
assert.equal(sha(pack),table.sha256);assert.equal(sha(pack),oldScope.atlas);
const t=table.tiles.find(r=>r.id===locked.id),bytes=pack.subarray(t.offset,t.offset+t.bytes);
assert.deepEqual([t.offset,t.bytes,t.count,sha(bytes)],[locked.offset,locked.size,locked.count,locked.sha256]);
const atlasTile=JSON.parse(gunzipSync(bytes)).features;
assert.equal(atlasTile.length,locked.count);
const ht=js('terrain.json'),wire=gunzipSync(assets(ht.file));
assert.equal(sha(wire),ht.sha256);
const world=new T.Scene(),terrain=new Terrain(ht,new Int16Array(Uint8Array.from(wire).buffer));
const stock=new Buildings(world,terrain,table.tiles,{read(){throw Error('offline source cannot fetch');}},table.sha256);
stock.enableTignishRoof();stock.enableCapitalSourceRoof();
const spec=stock.tiles.find(x=>x.id===t.id);
const mesh=stock.generate(atlasTile,spec,false,undefined,false,sha(bytes));mesh.updateMatrixWorld(true);
const g=mesh.geometry,m=mesh.material;
assert(!g.index&&!g.indirect&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity);
const bytesOf=a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const get=k=>g.attributes[k];
assert.equal(m.vertexShader.length>80,true);
assert.equal(sha(m.vertexShader),locked.stockV);assert.equal(sha(m.fragmentShader),locked.stockF);
assert.deepEqual(Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,sha(bytesOf(a))])),locked.attributeSHA);
assert.equal(locked.attributeSHA.uv,OLD_NODE_UV);
assert.deepEqual(Float32Array.from(mesh.matrixWorld.elements),Float32Array.from(locked.M));
const cutNative={};
let sourceSet;
for(const low of [280,308,476]){
 const q=receipt.cuts[low],p=q.phases.original,c=p.calls.filter(r=>r.role==='held-wall');
 assert(q.completed&&c.length===1&&c[0].proof.oldMode===null&&c[0].native);
 assert.deepEqual(c[0].params,[0,4,0,locked.vertexCount]);
 const proof=c[0].proof;assert.deepEqual(Float32Array.from(proof.M),Float32Array.from(locked.M));
 assert.deepEqual(Object.keys(proof.lanes),Object.keys(locked.attributeSHA));
 const src=proof.linkedSources;
 assert(src[0].startsWith('#version 300 es')&&src[1].startsWith('#version 300 es'));
 if(sourceSet)assert.deepEqual(src,sourceSet);else sourceSet=src;
 cutNative[low]={distance:q.flight.distance,program:c[0].link,lanes:proof.lanes,
   P:proof.P,V:proof.V,M:proof.M,model:locked.M,oldRGScore:oldScore.cuts.find(a=>a.window===low).pureOldWallsAfterHUDShadowAir,
   rawOriginal:p.rgbaSha256};
}
const nodeUV=76762.59317717304,chromiumUV=76762.59317717305;
assert.equal(originalWallUV(nodeUV),locked.attributeSHA.uv);
assert.equal(originalWallUV(chromiumUV),'e3baa86b2a5b5363887d1ca8fb8918ca095b1483b7d05db15b3905cce46f1727');
// This exact UV exclusion audit compares both stock logical profiles in
// the observed browser and CPU states. No drift on any nominated vertex.
const finite=json(resolve(old,'inputs/TIGNISH-ACTUAL-UV-WORD-SCOPE.json'),
 '146ec1e1499505eebe26504b5c47dda9eb634f619afcc440672144f9adff5f90');
assert(finite.originalUnchangedFaces===34&&finite.target==='q22301'&&finite.variants.some(v=>v.ulp===1&&v.affectedPositiveRoleVertices===0&&v.onlyAlreadyProtectedUnmarkedRows));
const cells=[];
for(const slot of oldScope.roles.filter(x=>OWNERS.includes(x.i))){
 const faces=slot.faceStarts.map(lo=>{
  const hi=lo+6;
  assert(lo%3===0&&oldScope.faces.some(x=>x[0]===lo&&x[1]===hi&&x[2]===slot.slot));
  const p=get('position'),n=get('normal'),u=get('uv'),c=get('color'),r=get('topFlag'),f=get('facadeStyle');
  const val=(a,offset)=>Array.from(a.array.subarray((lo+offset)*a.itemSize,(lo+offset+1)*a.itemSize));
  for(let j=0;j<6;j++)assert(r.getX(lo+j)===0&&f.getX(lo+j)===0&&Math.abs(n.getY(lo+j))<.00001);
  const coord=[0,1,2,3,4,5].map(j=>[val(p,j),val(u,j),val(c,j),val(n,j)]);
  assert.deepEqual(coord[0].slice(0,3),coord[3].slice(0,3));assert.deepEqual(coord[2].slice(0,3),coord[4].slice(0,3));
  assert(coord.every(v=>v[3].every((f,j)=>Math.abs(f-coord[0][3][j])<1.5e-6)));
  const [a,b,d,,,,]=coord.map(x=>x[0]);const e=coord[5][0];
  const width=u.getX(lo+5),top=b[1],heights=[u.getY(lo+1),u.getY(lo+2)];
  assert(a[0]===b[0]&&a[2]===b[2]&&d[0]===e[0]&&d[2]===e[2]&&width>=2.75);
  assert(Math.abs(top-d[1])<=.03&&Math.min(...heights)>=2.4);
  assert(Math.abs(Math.hypot(a[0]-e[0],a[2]-e[2])-width)<=.001);
  const style0=coord.every(x=>x[2].every((v,i)=>v===coord[0][2][i]));
  assert(style0);
  return {span:[lo,hi],width,topY:top,heightRange:heights,tint:coord[0][2],normal:coord[0][3],localVertices:coord};
 });
 const eaveY=faces[0].topY,oldTints=[...new Set(faces.map(f=>JSON.stringify(f.tint)))].map(x=>JSON.parse(x));
 assert(faces.every(f=>f.topY===eaveY));
 cells.push({ordinal:slot.i,originalSlot:slot.slot,shape:slot.shape,ownerSpan:slot.span,eaveY,
  oldTints,faces});
}
assert.equal(cells.flatMap(c=>c.faces).length,25);
put('stock.vert.glsl',m.vertexShader);put('stock.frag.glsl',m.fragmentShader);
put('old-expanded.vert.glsl',sourceSet[0]);put('old-expanded.frag.glsl',sourceSet[1]);
const A={scope:'signed old native-observed optical wall packet; no active art or placement changes',base:Q718,
 oldScope:STOCK_LOCK,observerReceipt:OBSERVER_RECEIPT,oldOnlyScore:OLD_ONLY_SCORE,
 signedAtlas:oldScope.atlas,signedTile:{id:locked.id,range:[locked.offset,locked.size],count:locked.count,drawingVertexCount:locked.vertexCount,
  wire:locked.sha256,words:locked.attributeSHA,authorizedNodeUV:nodeUV,authorizedChromiumUV:chromiumUV,
  nativeUV:originalWallUV(chromiumUV),stockV:locked.stockV,stockF:locked.stockF},
 originalExpanded:sourceSet.map(x=>sha(x)),lockWindows:oldScope.windowM,
 oldNative:cutNative,protectedWholeTiles:['q221232'],protectedSameTile:[90,371],roles:cells,art:false};
put('OLD-WALL-WORDS.json',JSON.stringify(A,null,2)+'\n');
console.log(JSON.stringify({stockV:sha(m.vertexShader),stockF:sha(m.fragmentShader),expanded:sourceSet.map(sha),roles:cells.map(x=>
 [x.ordinal,x.eaveY,x.faces.map(f=>+f.width.toFixed(2)),x.oldTints])},null,2));

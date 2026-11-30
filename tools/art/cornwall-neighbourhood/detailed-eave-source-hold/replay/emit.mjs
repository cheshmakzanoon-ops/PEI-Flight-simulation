/** Re-emit only exact selected three rows in r187 CPU shape; no mount/player/GPU. */
import assert from'node:assert/strict';
import{readFileSync as read,writeFileSync as write,mkdirSync as mk}from'node:fs';
import{createHash}from'node:crypto';
import{gunzipSync as unzip,gzipSync as gzip}from'node:zlib';
import{join,resolve}from'node:path';
import{pathToFileURL}from'node:url';
import{registerHooks}from'node:module';
import *as T from'three';
const [repo,W,contact]=process.argv.slice(2),base=pathToFileURL(resolve(repo,'src')+'/').href;
const H=b=>createHash('sha256').update(b).digest('hex'), J=p=>JSON.parse(read(p));
const browser=process.argv.includes('--exact-browser-longitude');
const word=browser?76762.59317717305:76762.59317717304;
const owner='q031111',picks=[404,537,554],authority=Symbol.for('cornwall-3-author-emit');
const offer=join(W,'ten-local-roofs.ts');
assert.equal(H(read(offer)),'029b04d54e5bfd56e921611100f83c0f18d83e5904d677e63f16ea1b98e2db6b');
const {NEUTRAL_ROWS:select}=await import(pathToFileURL(offer));
const legal=select[owner];
assert.deepEqual(legal.map(x=>x[0]),picks);
const pStockFoot=join(W,'stock-foot-rays.json.faces.json');
assert.equal(H(read(pStockFoot)),'7b890503bf5bbfca86741f5eaefbb87bcd6ebf39072a62fac57fe7e0a0f8e0c4');
const anchors=J(pStockFoot).filter(x=>x.tile===owner);
assert.deepEqual(anchors.map(x=>x.i),picks);
assert.equal(T.REVISION,'187');
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b)};
registerHooks({load(u,c,n){
 const rr=n(u,c);if(!u.startsWith(base)||!rr.source)return rr;
 let s=Buffer.from(rr.source).toString().replaceAll('import.meta.env',"({BASE_URL:'/'})");
 if(u===base+'sim/geo.ts'&&browser)
  s=one(s,'export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);',
    'export const METRES_PER_LON = 76762.59317717305;');
 if(u===base+'render/neutral-roof.ts'){
  const a=' const original=rows[tile]?.find(q=>q[0]===index);';
  s=one(s,a,` const original=rows[tile]?.find(q=>q[0]===index)??(tile==='${owner}'&&globalThis[Symbol.for('cornwall-3-author-emit')]===true?
   (${JSON.stringify(legal)} as readonly StoredRow[]).find(q=>q[0]===index):undefined);`);
 }
 if(u===base+'render/buildings.ts'){
  const k='  for(let i=0;i<features.length;i++){\n   if(qaStarts)';
  s=one(s,k,'  const marks=[];\n'+k.replace('   if(qaStarts)','   marks.push(P.length/3);\n   if(qaStarts)'));
  s=one(s,'  return mesh;','  marks.push(P.length/3);mesh.userData.offlineSpans=marks;\n  return mesh;');
  const preserve='const preserveRoofFoot=!!nearCapital||!!nearTignish||!!nearDalton||!!compound||(neutral?.downtown&&!(tile.id===\'q032001\'&&i===383));';
  s=one(s,preserve,preserve.slice(0,-1)+`||(!!neutral&&tile.id==='${owner}'&&${JSON.stringify(picks)}.includes(i)&&globalThis[Symbol.for('cornwall-3-author-emit')]===true);`);
 }
 return {...rr,source:s};
}});
const scene=new T.Scene();
const local=async s=>import(base+s+'.ts');
const [{Buildings},{Terrain},{readNeutralRoof}]=await Promise.all(['render/buildings','sim/terrain','render/neutral-roof'].map(local));
const src=join(repo,'public/world'), world=f=>read(join(src,f)), js=f=>JSON.parse(world(f));
const P=js('buildings/index.json'), pack=world('buildings/'+P.file);
assert.equal(H(pack),P.sha256);
const tile=P.tiles.find(v=>v.id===owner),wire=pack.subarray(tile.offset,tile.offset+tile.bytes);
assert.equal(H(wire),tile.sha256);
const f=JSON.parse(unzip(wire)).features;assert.equal(f.length,tile.count);
const terr=js('terrain.json'),tb=unzip(world(terr.file));assert.equal(H(tb),terr.sha256);
const tm=new Terrain(terr,new Int16Array(Uint8Array.from(tb).buffer));
const B=new Buildings(scene,tm,P.tiles,{read(){throw Error('offline only');}},P.sha256);
B.enableTignishRoof();B.enableCapitalSourceRoof();
const m=B.tiles.find(x=>x.id===owner),stem=J(join(contact,'contact-stock-owner-source/results.json')).find(x=>x.name==='cornwall-close').diag.oldPhysical.bodies[0][1];
assert(m);
function gen(enable,fp=f){
 globalThis[authority]=enable;
 try{
  const obj=B.generate(fp,m,false,undefined,false,tile.sha256);
  obj.updateMatrixWorld(true);
  return obj;
 }finally{globalThis[authority]=false;}
}
for(const i of picks)assert(!readNeutralRoof(P.sha256,owner,i,f[i].footprint));
globalThis[authority]=true;
for(const i of picks){
 assert(readNeutralRoof(P.sha256,owner,i,f[i].footprint));
 assert(!readNeutralRoof('old',owner,i,f[i].footprint));
 assert(!readNeutralRoof(P.sha256,'q130331',i,f[i].footprint));
 assert(!readNeutralRoof(P.sha256,owner,i,[...f[i].footprint].reverse()));
}
globalThis[authority]=false;
const stock=gen(false),alt=gen(true),os=stock.userData.offlineSpans,as=alt.userData.offlineSpans;
assert.deepEqual(stock.matrixWorld.toArray(),alt.matrixWorld.toArray());
const heard=stock.matrixWorld.toArray(),earlierActualChromiumModel=stem.matrix,cpuM=[...heard];
cpuM[12]=-947.4423062889115;
assert.equal(heard[12],browser?-947.4423062889116:-947.4423062889115);
assert.equal(earlierActualChromiumModel[12],-947.4423062889116);
assert.deepEqual(cpuM.map((x,i)=>i===12?earlierActualChromiumModel[12]:x),earlierActualChromiumModel);
assert.deepEqual(Float32Array.from(cpuM),Float32Array.from(earlierActualChromiumModel));
assert.equal(stock.material,alt.material);
const ow=stock.geometry.attributes,aw=alt.geometry.attributes,keys=Object.keys(ow);
assert.deepEqual(keys.sort(),['color','facadeStyle','normal','position','topFlag','uv']);
assert(!stock.geometry.index&&!alt.geometry.index);
assert.equal(os.length,as.length);assert.equal(as.at(-1)-os.at(-1),36);
const u=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
const K=(m,k,s,e)=>u(m[k].array.subarray(s*m[k].itemSize,e*m[k].itemSize));
const fullReceipt=[];
for(let i=0;i<f.length;i++){
 const role=picks.includes(i);
 const O=[os[i],os[i+1]],A=[as[i],as[i+1]];
 if(role){
  const g=anchors.find(x=>x.i===i);
  assert(K(ow,'position',...O).equals(u(Float32Array.from(g.old.P))),i+' stock');
  assert(K(aw,'position',...A).equals(u(Float32Array.from(g.next.P))),i+' candidate');
  assert.equal(O[1]-O[0],42);assert.equal(A[1]-A[0],54);
  const top=(m,s,e)=>{
   const q=m.topFlag.array.subarray(s,e),j=q.findIndex(x=>x===1);
   const k=q.subarray(j).findIndex(x=>x!==1),qend=k===-1?q.length:k+j;
   assert(j>0&&q.subarray(0,j).every(x=>x===0)&&q.subarray(j,qend).every(x=>x===1)&&q.subarray(qend).every(x=>x===0));
   return [s+j,s+qend];
  };
  const a=top(ow,...O),b=top(aw,...A);
  assert.deepEqual(a,[O[0]+24,O[0]+36]);assert.deepEqual(b,[A[0]+36,A[1]]);
  function feet(v,S,T){
   const out=[],P=v.position.array;
   for(let j=S;j<T;j+=6){
    // Original wall quad order exactly [baseA,topA,topB; baseA,topB,baseB].
    for(const k of [j,j+3,j+5])out.push(k);
    assert.equal(P[j*3+1],P[(j+3)*3+1]);
   }
   return out;
  }
  const P=ow.position.array,Q=aw.position.array;
  const oldLine=[];
  for(let j=O[0];j<a[0];j+=6)oldLine.push([P.slice(j*3,j*3+3),P.slice((j+5)*3,(j+5)*3+3)]);
  let maxNewFootYInterpolationM=0,maxNearestOriginalRimPlanM=0;
  for(const o of feet(aw,A[0],b[0])){
   const [x,y,z]=Q.subarray(o*3,o*3+3);
   const d=oldLine.map(([a,b])=>{
    const dx=b[0]-a[0],dz=b[2]-a[2],r=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz)));
    return {span:Math.hypot(x-a[0]-r*dx,z-a[2]-r*dz),y:Math.abs(y-a[1]-r*(b[1]-a[1]))};
   }).sort((a,b)=>a.span-b.span)[0];
   maxNewFootYInterpolationM=Math.max(maxNewFootYInterpolationM,d.y);
   maxNearestOriginalRimPlanM=Math.max(maxNearestOriginalRimPlanM,d.span);
  }
  assert(maxNewFootYInterpolationM<.000003&&maxNearestOriginalRimPlanM<.00003);
  fullReceipt.push({i,continuity:{maxNewFootYInterpolationM,maxNearestOriginalRimPlanM},old:{row:O,wallQuads:[O[0],a[0]],gableTriangleWalls:[a[1],O[1]],cap:a,lowerToeVertexIndices:feet(ow,O[0],a[0]),
   allSixOwnSHA256:Object.fromEntries(keys.map(k=>[k,H(K(ow,k,...O))]))},
   candidate:{row:A,wallQuads:[A[0],b[0]],gableTriangleWalls:null,cap:b,lowerToeAndInterpolatedSplitVertexIndices:feet(aw,A[0],b[0]),
    allSixOwnSHA256:Object.fromEntries(keys.map(k=>[k,H(K(aw,k,...A))]))}});
 }else{
  assert.equal(O[1]-O[0],A[1]-A[0],i+' unchanged vertex count');
  for(const k of keys)assert(K(ow,k,...O).equals(K(aw,k,...A)),i+' peer '+k);
 }
}
const L={};
const payload=browser?'payload-browser':'payload';
if(process.argv.includes('--payload'))mk(payload,{recursive:true});
for(const [tag,attrs,G]of [['old',ow,stock.geometry],['candidate',aw,alt.geometry]]){
 L[tag]={};
 for(const k of keys){
  const a=attrs[k],raw=u(a.array),data=gzip(raw,{level:9}),file=tag+'-'+k+'.bin.gz';
  if(process.argv.includes('--payload'))write(join(payload,file),data);
  L[tag][k]={size:a.itemSize,type:a.array.constructor.name,normalized:a.normalized,count:a.count,nativeCPUAttributeVersion:a.version,bytes:raw.length,rawSHA256:H(raw),file,packedSHA256:H(data)};
 }
}
assert.equal(L.old.position.rawSHA256,stem.attrs.position.sha);
const sameNative=keys.every(k=>stem.attrs[k].sha===L.old[k].rawSHA256);
if(browser)assert(sameNative,'Archived genuine native old six lane bytes did not bind to this exact profile.');
const priorRawUV=L.old.uv.rawSHA256,sameNotClaimed=priorRawUV===stem.attrs.uv.sha;
console.log(JSON.stringify({scope:'Separate detached CPU exact selected three modeled joins, actual current stock and untouched unrelated six lanes bit-for-bit, no product mount.',
 atlas:{all:P.sha256,index:H(world('buildings/index.json')),wire:tile},CPUAndNativeAnchors:{cpuM,earlierActualChromiumModel,sameNativeFloat32Both:true},exactProfile:{word,actualEmittedModel:heard,allEarlierNativeLaneDigestsEqual:sameNative},
 apertureOriginalNearStockSourceP:stem.attrs.position.sha,earlierNativeUVWordEquality:sameNotClaimed,
 previousAuthoredPlanesSHA256:H(read(offer)),correctedHistoricalFootGeometrySHA256:H(read(pStockFoot)),oldVertexCount:os.at(-1),newVertexCount:as.at(-1),
 affectedRoles:fullReceipt,allOtherOriginalRows:f.length-picks.length,vertexSpansUseNonIndexedAndHalfOpenThusDivideByThree:true,
 emitterNotes:'r187 original neutral-roof branch with exact new row fallback only, and original straight foot interpolation on newly split forehead. Differs from program mount: no GL, source strict browser live buffers/source/lease still needed.',
 lanes:L},null,2));

import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {gunzipSync as gunzip} from 'node:zlib';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [C,L,E]=process.argv.slice(2).map(x=>resolve(x));
const H=b=>createHash('sha256').update(b).digest('hex'),J=b=>JSON.parse(b),input=(d,f)=>read(d+'/'+f);
const src=[
 'src/render/vegetation.ts','src/render/stock-crown-program.ts','src/sim/geo.ts','src/sim/tree-layout.ts','src/sim/tree-clearance.ts','src/sim/tree-clearance.generated.ts',
 'src/sim/forest-stream.ts','src/sim/forest-heights.generated.ts','src/sim/forest-heights.ts','src/sim/cover.ts','src/sim/terrain.ts',
];
const hashes=Object.fromEntries(src.map(f=>{const b=input(C,f),a=input(E,'app/'+f);assert(b.equals(a),f);return [f,H(b)];}));
const readMod=f=>import(pathToFileURL(resolve(C,f)).href);
const [{treeRandom:rand,treeCellKey,TREE_PITCH:pitch,TREE_TILE_SIDE:side},{fillRoofTile},{project,geographic},{Terrain},{Cover},{ForestHeights},{FOREST_HEIGHTS}]=await Promise.all([
 'src/sim/tree-layout.ts','src/sim/tree-clearance.ts','src/sim/geo.ts','src/sim/terrain.ts','src/sim/cover.ts','src/sim/forest-heights.ts','src/sim/forest-heights.generated.ts',
].map(readMod));
assert.deepEqual([pitch,side],[12,16]);
const f=input(L,'FORECAST.json'),courseWire=input(L,'COURSE.json');
assert.equal(H(f),'7820920db9ab068ba06630d947df10ccf5546bd8f3e4667c77124e19b5639414');
assert.equal(H(courseWire),'6d79253fc35555e9815c850aa433c9283ccace37b59d4bd78beda3c1674e5ccf');
const forecast=J(f), course=J(courseWire);
const exact=forecast.metrics.find(x=>x.hz===60).views[1].rows['262'].oldForestRecordsIntersecting;
assert.equal(exact.length,3);assert(exact.every(x=>x.role==='crown'));
assert(forecast.metrics.every(x=>JSON.stringify(x.views[1].rows['262'].oldForestRecordsIntersecting)===JSON.stringify(exact)));
const pair='authorized-atomic-finish/',rawReceipt=input(E,pair+'receipt.json');
assert.equal(H(rawReceipt),'a3a514a4ab76591604a93d63dcc82f58249f698bf62d99e84ff1b1520e54e98b');
const old=J(rawReceipt),stash=[];
function typed(src,C){return new C(Uint8Array.from(src).buffer);}
for(const view of ['280','308','476']){
 const a=old.cuts[view].forest,natives={};
 for(const [key,size] of [['stem',3],['shape',4],['hedgeGround',4]]){const r=a[key],b=input(E,pair+r.file);
  assert.equal(H(b),r.sha);assert.equal(b.length,r.bytes);assert.equal(r.item,size);natives[key]=typed(b,Float32Array);}
 assert(natives.stem.length/3===natives.shape.length/4&&natives.hedgeGround.length===natives.shape.length);
 stash.push({view,natives,rows:natives.stem.length/3});
}
const World=f=>input(C,'public/world/'+f);const dem=J(World('terrain.json')),atlas=J(World('cover.json'));
const fdtm=gunzip(World(dem.file)),fcover=World(atlas.file),cover=gunzip(fcover);
assert.equal(H(fdtm),dem.sha256);assert.equal(H(fcover),atlas.compressedSha256);
assert.equal(H(fdtm),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(H(fcover),'46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863');
const world=new Terrain(dem,typed(fdtm,Int16Array)),category=new Cover(atlas.width,atlas.height,cover);
const f54=(r)=>Math.fround(r);
const [W,S,X,N]=dem.bounds,nw=project(W,N),se=project(X,S),dx=(se.x-nw.x)/32,dz=(se.z-nw.z)/22;
const bank=[];
for(const family of ['stream-v1','crown-v1']){
 const dir='woodland/'+family+'/',raw=World(dir+'index.json'),meta=J(raw),m=meta.tiles.find(x=>x.id==='5-2');
 const pack=meta.packs[m.pack],packed=World(dir+pack.file),w=packed.subarray(m.offset,m.offset+m.bytes);
 assert.equal(H(packed),pack.sha256);assert.equal(packed.length,pack.bytes);
 const uncompressed=w[0]===31&&w[1]===139?gunzip(w):w;
 assert.equal(H(uncompressed),m.sha256);assert.equal(uncompressed.length,m.decodedBytes);
 bank.push({source:family,index:H(raw),range:[m.offset,m.bytes],pack:pack.file,packSHA:pack.sha256,decodedSHA:m.sha256,wireSHA:H(w),B:uncompressed});
}
const rawLegacy=World(FOREST_HEIGHTS.asset.slice('world/'.length)),legacy=gunzip(rawLegacy);
assert.equal(H(legacy),FOREST_HEIGHTS.sha256);const pilot=new ForestHeights(legacy);
const land=course.land.find(a=>a.id==='5-2'),lp=input(L,'inputs/'+land.file),le=input(L,'inputs/'+land.idx),lu=input(L,'inputs/'+land.uv);
assert.deepEqual([H(lp),H(le),H(lu)],[land.P,land.E,land.UV]);
const pv=typed(lp,Float32Array),ev=typed(le,Uint16Array);
const triY=(x,z)=>{
 const results=[];
 for(let i=0;i<ev.length;i+=3){
  const a=ev[i]*3,b=ev[i+1]*3,c=ev[i+2]*3,ax=pv[a]+land.M[12],ay=pv[a+1]+land.M[13],az=pv[a+2]+land.M[14],
   bx=pv[b]+land.M[12]-ax,bz=pv[b+2]+land.M[14]-az,cx=pv[c]+land.M[12]-ax,cz=pv[c+2]+land.M[14]-az,
   s=x-ax,t=z-az,d=bx*cz-bz*cx,u=(s*cz-t*cx)/d,v=(bx*t-bz*s)/d;
  if(u>=-1e-12&&v>=-1e-12&&u+v<=1+1e-12)results.push({triangle:i/3,y:ay+u*(pv[b+1]+land.M[13]-ay)+v*(pv[c+1]+land.M[13]-ay)});
 }
 assert.equal(results.length,1,'closed known root support');return results[0];
};
const summary=[];
for(const slot of exact){
 const [xx,yy,zz]=slot.stem,i=Math.floor(xx/pitch),j=Math.floor(zz/pitch),tx=Math.floor(i/side),tz=Math.floor(j/side),cell=(j&15)*side+(i&15);
 const x=(i+rand(i,j,11))*pitch,z=(j+rand(i,j,84))*pitch,vary=rand(i,j,35),ratio=.83+.35*rand(i,j,9),variant=rand(i,j,43);
 const kind=variant<.15?3:variant<.36?2:variant<.68?1:0,luma=.79+.45*rand(i,j,21),natural=8.2+10.8*vary;
 const y=world.meshElevation(x,z),g=geographic(x,z),bounds=[i*pitch,j*pitch,(i+1)*pitch,(j+1)*pitch];
 const expected=[f54(x),f54(y-.16),f54(z),f54(natural),f54(natural*ratio),kind,f54(luma)];
 assert.deepEqual(expected.slice(0,5),[...slot.stem,...slot.shape]);
 assert.equal(pilot.height(x,z,natural,vary),natural);
 assert(!FOREST_HEIGHTS.windows.some(w=>g.lon>w.bounds[0]&&g.lon<w.bounds[2]&&g.lat>w.bounds[1]&&g.lat<w.bounds[3]));
 const byFile=stash.map(({view,natives:a,rows})=>{
  let found=-1;
  for(let k=0;k<rows;k++)if(a.stem[3*k]===xx&&a.stem[3*k+1]===yy&&a.stem[3*k+2]===zz){assert.equal(found,-1);found=k;}
  assert(found>=0,view);assert.deepEqual([...a.shape.subarray(4*found,4*found+4)],expected.slice(3));
  assert.deepEqual([...a.hedgeGround.subarray(4*found,4*found+4)],[0,0,0,0]);return {view,slot:found};
 });
 const bits=new Uint32Array(8);fillRoofTile(tx,tz,bits);const roofHit=!!(bits[cell>>>5]&(1<<(cell&31)));
 assert(!roofHit&&world.isLand(x,z)&&category.sample(world,x,z)===10);
 const [u0,v0]=world.uv(x,z),u=(x-nw.x)/dx,v=(z-nw.z)/dz;
 const left=Math.floor(u),top=Math.floor(v),col=Math.floor(1.5+(u-left)*320),row=Math.floor(1.5+(v-top)*320),k=row*324+col;
 assert.deepEqual([left,top],[5,2]);
 const samples=bank.map(o=>({family:o.source,col,row,indices:[k,k+1,k+324,k+325],words:[o.B[k],o.B[k+1],o.B[k+324],o.B[k+325]]}));
 assert(samples[0].words.every(x=>x===0));
 summary.push({id:treeCellKey(i,j),cell:[i,j],cacheTile:[tx,tz],localCell:cell,closedSlotBoundsXZ:bounds,
  exactXY64BeforeUpload:{x,z,yMesh:y,yStem:y-.16,geographic:g},archivedTupleF32:expected,archivedExactSlots:byFile,
  rootSource:{kind:'WorldCover-biased inferred 12m seed; exact fallback, not a mapped tree',roofBit:false,isLand:true,
    worldCoverCell:[Math.floor(u0*atlas.width),Math.floor(v0*atlas.height)],worldCoverClass:category.sample(world,x,z),estimatedCoastM:category.distance(world,x,z),
    vary,widthRatio:ratio,EFI:samples,pilotWindow:false},
  stockN112:{atVirtualStemYXZ:triY(xx,zz),atExactSeed:triY(x,z),physicalBurialM:triY(xx,zz).y-yy}});
}
assert.deepEqual(summary.map(r=>r.id),[398111236,397587173,397587189]);
const result={scope:'Source/provenance only. Prior wing projection is sealed HOLD and never rerun. Exact archived original three Float32 slots, not new wing optics or measured tree custody.',
 archived:{forecast:H(f),stockReceipt:H(rawReceipt),course:H(courseWire),sourceFiles:hashes},
 originalTerrain:{decodedSha:dem.sha256,coverSHA:atlas.compressedSha256,coverDecodedSHA:H(cover),stand:bank.map(({B,...o})=>o),floor:{id:land.id,P:land.P,UV:land.UV,E:land.E}},
 seeds:summary};
console.log(JSON.stringify(result,null,2));

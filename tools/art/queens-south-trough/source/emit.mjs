import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync,gzipSync} from 'node:zlib';
const [repo,out]=process.argv.slice(2),src=rel=>pathToFileURL(resolve(repo,rel)).href,imp=rel=>import(src(rel)),file=rel=>readFileSync(resolve(repo,'public/world',rel)),hash=b=>createHash('sha256').update(b).digest('hex'),rawhash=a=>hash(Buffer.from(a.buffer,a.byteOffset,a.byteLength)),json=f=>JSON.parse(file(f));
const T=await imp('node_modules/three/build/three.module.js');
const {Terrain}=await imp('src/sim/terrain.ts'),{Cover}=await imp('src/sim/cover.ts'),{ReliefSeed}=await imp('src/sim/relief-seed.ts'),{RELIEF_INDEX_SHA}=await imp('src/sim/relief-index.generated.ts'),{validReliefPlan}=await imp('src/sim/relief-pack.ts'),{adaptiveGround}=await imp('src/render/adaptive-ground.ts'),{SITES,NEW_GLASGOW_FIELD_EDGE_DEPARTURE,runwayAt}=await imp('src/sim/places.ts'),{FIXED_STEP,step,spawn,neutral}=await imp('src/sim/flight.ts'),{facet,GROUND_LIFT}=await imp('src/sim/coastal-terrain.ts'),{MEADOW_TILES}=await imp('src/render/meadow-tiles.generated.ts'),{geographic}=await imp('src/sim/geo.ts');
const t=json('terrain.json'),c=json('cover.json'),h=gunzipSync(file(t.file)),rc=gunzipSync(file(c.file)),road=json('roads.json'),bld=json('buildings/index.json'),rr=gunzipSync(file('roads.bin.gz')),bb=file('buildings/'+bld.file),hh=file('woodland/hedgerows-v1/index.json'),ib=file('terrain-adaptive/v1/index.json'),IDX=JSON.parse(ib);
const pins={terrain:hash(h),cover:hash(file(c.file)),road:hash(rr),buildings:hash(bb),hedges:hash(hh)};
assert.equal(pins.terrain,t.sha256);assert.equal(pins.cover,c.compressedSha256);assert.equal(hash(rc),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');assert.equal(pins.road,road.sha256);assert.equal(pins.buildings,bld.sha256);assert.equal(hash(ib),RELIEF_INDEX_SHA);assert.ok(validReliefPlan(IDX,pins));
const world=new Terrain(t,new Int16Array(h.buffer.slice(h.byteOffset,h.byteOffset+h.byteLength))),cover=new Cover(c.width,c.height,rc),W=(world.right-world.left)/IDX.cols,H=(world.bottom-world.top)/IDX.rows,N=112,SW=113;
const surf=(x,z)=>{const land=cover.legacyDistance(world,x,z)>=0;return {land,runway:!!runwayAt(x,z),height:world.contactHeight(x,z,land)}};
const routes=SITES.filter(s=>s.id==='queens-meadow-low');assert.equal(routes.length,1); const group=JSON.parse(readFileSync(resolve(repo,'docs/qa/survey-relief-cohorts.json'))).largest.find(o=>o.tile==='15-16');assert.equal(group.sign,-1);assert.equal(group.localCellWords.length,19);const words=new Set(group.localCellWords);
const R=[];
for(const site of routes){
 const s=spawn(site,surf),eye=new T.Vector3(),aim=new T.Vector3(),station=[],cam=new T.PerspectiveCamera(53,1200/760,.08,350000);
 const x=s.x,z=s.z;let n=0,target=6800;const progress=[];
 for(let fr=0;fr<=180*60;fr++){
  while(n<Math.floor(fr*1.5)){step(s,neutral,surf,FIXED_STEP);n++};
  if(s.status!=='flying')break;
  const f=new T.Vector3(Math.sin(s.heading),0,-Math.cos(s.heading)),p=new T.Vector3(s.x,s.y,s.z),e=p.clone().addScaledVector(f,-16.8),q=p.clone().addScaledVector(f,7.8);e.y=Math.max(e.y+4.2,surf(e.x,e.z).height+.58);q.y+=1.18+Math.sin(s.pitch)*4.5;
  if(fr===0){eye.copy(e);aim.copy(q)}else{eye.lerp(e,1-Math.exp(-7/60));aim.lerp(q,1-Math.exp(-10/60))}
  cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld();
  const travel=Math.hypot(s.x-x,s.z-z);if(fr%600===0)progress.push({t:fr/60,travel,agl:s.y-surf(s.x,s.z).height,status:s.status});
  if(travel>=target&&target<=7100){station.push({target,t:fr/60,p:p.toArray(),eye:eye.toArray(),aim:aim.toArray(),travel,agl:s.y-surf(s.x,s.z).height,VP:new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).toArray()});target+=100}
  if(travel>=7600)break;
 }
 R.push({site,station,progress,finalFlight:s});
}
const tb=[],packs=new Map();
for(const item of IDX.tiles){
 const [i,j]=item.id.split('-').map(Number),x0=world.left+i*W,z0=world.top+j*H,tx=x0+W/2,tz=z0+H/2;

 if(item.id!=='15-16')continue;
 let pack=packs.get(item.pack);
 if(!pack){const pp=IDX.packs[item.pack];pack=file('terrain-adaptive/v1/'+pp.file);assert.equal(pack.length,pp.bytes);assert.equal(hash(pack),pp.sha256);packs.set(item.pack,pack)}
 const wire=pack.subarray(item.offset,item.offset+item.bytes),bin=gunzipSync(wire);assert.equal(hash(wire),item.archiveSha256);assert.equal(hash(bin),item.sha256);
 const seed=new ReliefSeed(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength),true,item.cells),g=new T.PlaneGeometry(W,H,N,N);g.rotateX(-Math.PI/2);
 const P=g.getAttribute('position'),uv=g.getAttribute('uv');for(let v=0;v<P.count;v++){const x=P.getX(v)+x0+W/2,z=P.getZ(v)+z0+H/2;P.setY(v,world.atlasElevation(x,z)+GROUND_LIFT);uv.setXY(v,...world.uv(x,z));}
 const {geometry,relief}=adaptiveGround(g,seed,world,x0,z0,W,H);assert.equal(relief.split,4);const A=geometry.getAttribute('position');
 const local={accepts:(i,j)=>seed.accepts(i,j)&&words.has(i+j*N),height:(u,v)=>seed.height(u,v)};
 const fit=adaptiveGround(g,local,world,x0,z0,W,H);const B=fit.geometry.getAttribute('position');assert.equal(Array.from(fit.relief.selected).reduce((a,b)=>a+b,0),19);
 const writeGeom=(name,geom)=>{for(const [key,a] of [['P',geom.getAttribute('position').array],['UV',geom.getAttribute('uv').array],['E',geom.index.array]])writeFileSync(resolve(out,'..',name+'-'+key+'.bin'),Buffer.from(a.buffer,a.byteOffset,a.byteLength))};
 writeGeom('old',g);writeGeom('local',fit.geometry);let rs=[];
 for(let row=2;row<110;row++)for(let col=2;col<110;col++){
  const q=col+N*row,k=col+SW*row,off=relief.cellOffset[q];if(off<0||!words.has(q))continue;
  const x0=P.getX(k),x1=P.getX(k+1),z0=P.getZ(k),z1=P.getZ(k+SW),cd=off+12,center=[A.getX(cd)+tx,A.getY(cd),A.getZ(cd)+tz],h0=[P.getY(k),P.getY(k+1),P.getY(k+SW),P.getY(k+SW+1)],old=facet((A.getX(cd)-x0)/(x1-x0),(A.getZ(cd)-z0)/(z1-z0),...h0);

  const [u0,v0]=world.uv(x0+tx-5,z0+tz-5),[u1,v1]=world.uv(x1+tx+5,z1+tz+5);let ok=true,classes=new Set(),minG=255;
  for(let iz=Math.floor(v0*c.height);iz<=Math.floor(v1*c.height);iz++)for(let ix=Math.floor(u0*c.width);ix<=Math.floor(u1*c.width);ix++){const cls=rc[2*(ix+iz*c.width)];classes.add(cls);if(cls!==30&&cls!==40)ok=false;}
  for(let iz=Math.floor(v0*c.height-.5);iz<=Math.floor(v1*c.height-.5)+1;iz++)for(let ix=Math.floor(u0*c.width-.5);ix<=Math.floor(u1*c.width-.5)+1;ix++){const cc=rc[2*(ix+iz*c.width)+1];minG=Math.min(minG,cc);if(2*(cc-128)<128||world.samples[ix+iz*t.width]===-32768)ok=false;}

  const child=[];for(let s=0;s<25;s++)child.push([A.getX(off+s),A.getY(off+s),A.getZ(off+s)]);
  const L=fit.relief.cellOffset[q],localChild=[];for(let n=0;n<25;n++)localChild.push([B.getX(L+n),B.getY(L+n),B.getZ(L+n)]);rs.push({q,dry:ok,localChild,center,old,geo:geographic(center[0],center[2]),classes:[...classes],minGuard:2*(minG-128),xz:[x0,x1,z0,z1],h0,child});
 }
 tb.push({tile:item.id,origin:[tx,tz],source:item,meadow:MEADOW_TILES.has(item.id),regular:{P:rawhash(P.array),UV:rawhash(uv.array),E:rawhash(g.index.array)},candidate:{P:rawhash(A.array),E:rawhash(geometry.index.array)},localFit:{P:rawhash(B.array),UV:rawhash(fit.geometry.getAttribute('uv').array),E:rawhash(fit.geometry.index.array),addedTriangles:(fit.geometry.index.count-g.index.count)/3},cells:rs});g.dispose();geometry.dispose();
}
const receipt={pins,index:RELIEF_INDEX_SHA,camera:'60Hz fixed accepted elapsed ticks, ordinary smoothing, private CPU only',routes:R,tiles:tb};
writeFileSync(out,gzipSync(JSON.stringify(receipt)));console.log(R.map(r=>[r.site.id,r.station.length]),tb.map(t=>[t.tile,t.cells.length]));

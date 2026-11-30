import assert from 'node:assert/strict';
import {buildContactRamp} from './anchored-contact-ramp.ts';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync as inflate} from 'node:zlib';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import * as T from 'three';
if(process.argv.length!==4)throw Error("Usage: node --experimental-transform-types belvedere-anchored-ramp.mjs REPO EVIDENCE-DIR");
const [repo,out]=process.argv.slice(2).map(a=>resolve(a)), canonical=pathToFileURL(repo+'/src/').href;
const H=x=>createHash('sha256').update(x).digest('hex');
const fromFile=(zip)=>read(join(repo,'public',zip));
const Lraw=read(join(out,'BELVEDERE-GROUND-PLAN.json')),L=JSON.parse(Lraw);
assert.equal(H(read(join(out,'BELVEDERE-CLOSED-PLANNING.json'))),L.existing2DPlanning);
const assetHits=new Set();
globalThis.fetch=async (p,opts)=>{
 const key=String(p).replace(/^\.?\//,'');assert(/^(world|art)\//.test(key)&&!key.split('/').includes('..'),key);
 const data=fromFile(key);assetHits.add(key);
 const v=new Headers(opts?.headers).get('range');
 if(v){const k=/^bytes=(\d+)-(\d+)$/.exec(v);assert.ok(k,key+' '+v);
 const a=+k[1],z=+k[2];assert(a>=0&&z>=a&&z<data.length);
 return new Response(data.subarray(a,z+1),{status:206,headers:{'Content-Type':'application/octet-stream','Content-Length':String(z-a+1),'Content-Range':'bytes '+a+'-'+z+'/'+data.length}});
 }
 return new Response(data);
};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const bkg=new Proxy({}, {get:(x,n)=>x[n]??(()=>({addColorStop(){}})),set:(x,n,v)=>{x[n]=v;return true;}});
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext(){return bkg;}};}};
registerHooks({load(u,c,n){const r=n(u,c);if(!u.startsWith(canonical)||!r.source)return r;
 return {...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env',"({BASE_URL:'/'} )")};
}});
const I=p=>import(canonical+p+'.ts');
const [WOW,DEM,COVER,GEO,COAST,HARBOUR,R,RV,MARKS,WALK]=await Promise.all(
 ['render/world','sim/terrain','sim/cover','sim/geo','sim/coastal-terrain','sim/harbour-cover',
  'render/roads','render/aggregate','render/mapped-crossings','render/sidewalks'].map(I));
assert.equal(T.REVISION,'187');
const js=p=>JSON.parse(fromFile('world/'+p)), gz=p=>inflate(fromFile('world/'+p)), arr=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.length);
const land=js('terrain.json'),mask=js('cover.json'),data=gz(land.file),cv=gz(mask.file),nrn=js('roads.json'),rr=gz('roads.bin.gz');
assert.equal(H(data),land.sha256);assert.equal(H(rr),nrn.sha256);assert.equal(H(cv),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const te=new DEM.Terrain(land,new Int16Array(arr(data)),await COAST.loadCoastalSurveys('/world/'));
const cov=new COVER.Cover(mask.width,mask.height,new Uint8Array(arr(cv)),await HARBOUR.loadHarbourCover('/world/'),mask.compressedSha256);
const scene=new T.Scene();scene.environment=new T.Texture();
const W=new WOW.World(scene,te,new T.Texture(),{},cov,new T.Texture());
W.request=()=>{}; // zero hosting changes, ignores colour-only ortho requests
const src=js('buildings/index.json'),pk=fromFile('world/buildings/'+src.file);
assert.equal(H(pk),src.sha256);
const source=R.decodeRoads(arr(rr));
const road=await R.Roads.create(scene,te,undefined,undefined,undefined,undefined,{data:arr(rr),roads:source,digest:H(rr),montagueVerified:true},undefined,RV.gravelPilot(),true);
const osm=read(join(out,'AS_OF_OSM_SIDES.json'));
assert.equal(H(osm),'49a1d7332306f604624087d77b07f29cda2457013e4a24c5b9f5ffe3b7316507');
const N=L.originalRoadOrdinal,way=JSON.parse(osm).candidates.find(v=>v.osmWay===L.sourceWay);
assert(way&&source[N]&&way.sides.join()==='right');
const Uraw=read(join(out,'BELVEDERE-SEAT-PROOF-PLAN.json')),U=JSON.parse(Uraw);
const o=read(join(out,'BELVEDERE-SOURCE-GROUND.json'));assert.equal(H(o),U.oldReceipt);
const rc=await I('render/road-contact');
const target=source[N];assert.ok((target.flags&8)&&!(target.flags&16));
const candidate=way.coordinates.map(p=>GEO.project(...p)),S=[...target.points];
const vec=(x,y)=>({x:y.x-x.x,z:y.z-x.z}),len=x=>Math.hypot(x.x,x.z);
const lin=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
assert(candidate.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));
const mids=lin(candidate[0],candidate.at(-1),.4);
W.update(new T.Vector3(mids.x,te.meshElevation(mids.x,mids.z)+53,mids.z),0);
const posts=[];
for(let i=1;i<S.length;i++){
 const e=vec(S[i-1],S[i]),n=Math.ceil(len(e)/500);
 for(let k=0;k<n;k++)posts.push([lin(S[i-1],S[i],k/n),lin(S[i-1],S[i],(k+1)/n)]);
}
const targetDraw=[];
for(const [key,t]of road.tiles){
 const identical=posts.map(([a,b])=>[a.x,a.z,b.x,b.z].join(','));
 if(!t.segments.some((_,i)=>i%5===0&&identical.includes(t.segments.slice(i,i+4).join(','))))continue;
 const m=road.mesh(t),positions=m.geometry.getAttribute('position'),r=m.geometry.getAttribute('roadSurface').array;
 const mark=MARKS.crossingBatch(m.geometry,key,m.material,nrn.sha256);
 let start=0;
 for(let i=0;i<t.segments.length;i+=5){
  const [x,z,X,Z,flags]=t.segments.slice(i,i+5),s={x,z},b={x:X,z:Z},e=vec(s,b);
  const n=Math.ceil(len(e)/28),same=identical.includes([x,z,X,Z].join(','));
  for(let k=0;k<n;k++){
   const m=lin(s,b,(k+.5)/n);
   if(!(flags&16)&&!te.isLand(m.x,m.z))continue;
   if(same){
    const p=Array.from({length:6},(_,j)=>[positions.getX(start+j)+t.x,positions.getY(start+j),positions.getZ(start+j)+t.z]);
    assert([0,1,2,3,4,5].every(j=>r[(start+j)*2+1]===64&&!mark?.slots[start+j]));
    targetDraw.push({owner:key,start,centres:[lin(s,b,k/n),lin(s,b,(k+1)/n)],p});
   }
   start+=6;
  }
 }
 assert.equal(start,positions.count);
}
assert(targetDraw.length>0);
const projections=[];let acc=0;let mark=L.nominalSourceTravelM[0];
for(let i=1;i<candidate.length;i++){
 const l=len(vec(candidate[i-1],candidate[i])); if(l<.05)continue;
 while(mark<acc+l&&mark<=L.nominalSourceTravelM[1]){
  const p=lin(candidate[i-1],candidate[i],(mark-acc)/l);
  const options=targetDraw.map(q=>{
   const [a,b]=q.centres,Dir=vec(a,b),d=len(Dir),dot=(p.x-a.x)*Dir.x+(p.z-a.z)*Dir.z,t=Math.min(1,Math.max(0,dot/d**2));
   const pos=lin(a,b,t),dist=len(vec(p,pos));return {dist,t,q,Dir,d};
  }).sort((x,y)=>x.dist-y.dist);
  const best=options[0];assert(best.dist<=3.76,best);
  // Eligible NRN-left rail from the old paved lane: first and third points.
  const aa=best.q.p[0],bb=best.q.p[2],pX=aa[0]+(bb[0]-aa[0])*best.t,pY=aa[1]+(bb[1]-aa[1])*best.t,pZ=aa[2]+(bb[2]-aa[2])*best.t;
  const inward=best.Dir.z/best.d,v=-best.Dir.x/best.d;
  const states=[0,.22,.75,1.43,2.25,3.15].map(e=>{
   const x=pX+inward*e,z=pZ+v*e,ground=W.visualGroundHeight(x,z),island=cov.distance(te,x,z);
   const [u,vv]=te.uv(x,z),tile=W.byId.get(Math.floor(u*COAST.WORLD_COLS)+'-'+Math.floor(vv*COAST.WORLD_ROWS));
   assert.ok(tile&&tile.lod===112&&!tile.relief&&Number.isFinite(ground),[x,z,tile?.lod]);
   return [e,ground,island,tile.lod];
  });
  projections.push({sourceTravel:mark,oldDraw:best.q.owner,oldHead:best.q.start,originalEdge:[pX,pY,pZ],oldEdgeAboveFloor:pY-states[0][1],states});
  mark+=4;
 }
 acc+=l;
}
const sampleOwner=new Set(projections.map(x=>x.oldDraw+'@'+x.oldHead));
const selected=targetDraw.filter(t=>sampleOwner.has(t.owner+'@'+t.start));
assert(selected.length===8&&selected.every(q=>q.owner==='1,5'));
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const save=(name,a)=>{
 const b=bytes(a);write(join(out,name),b,{flag:'wx'});
 return {path:name,type:a.constructor.name,bytes:b.length,sha256:H(b)};
};
const oldRoadMesh=road.mesh(road.tiles.get('1,5')),roadGeom=oldRoadMesh.geometry;
const cp=MARKS.crossingBatch(roadGeom,'1,5',oldRoadMesh.material,H(rr));assert(cp);
assert(cp.slots instanceof Uint8Array&&cp.slots.length===37260&&cp.slots.slice(12750,12798).every(x=>x===0));
const stock=save('stock-crossingSlot.bin',cp.slots),replacement=save('crossingSlot.bin',new Uint8Array(150));
write(join(out,'CROSSING-SLOT-DETACHED.json'),JSON.stringify({
 scope:'Original mapped-crossing attribute reproduced by the existing exact tagged renderer function, plus one primitive unsigned-byte slot for the detached candidate. No signs, paint, change to render modes or proven in-flight ABI.',
 unchangedOutside:'No crossing program/material packaged or modified; original old GPU buffers must remain exact at run time. Separate true native linked slot verification still needed.',
 oldRowSpan:[12750,12798],oldAllRows:cp.slots.length,registeredCrossingCount:cp.count,oldSelectedAllZero:true,stock,replacement,normalized:false,format:'Uint8 data; one value per vertex'
},null,2)+'\n',{flag:'wx'});
const roadAttributes=Object.fromEntries(['position','normal','color','roadSurface'].map(k=>{
 const candidate=roadGeom.getAttribute(k);
 assert(candidate,'required independent old authored data not found: '+k);
 return [k,{...save('road-'+k+'.bin',candidate.array),rows:candidate.count,columns:candidate.itemSize,normalized:candidate.normalized}];
}));
oldRoadMesh.updateMatrixWorld(true);
const crop=[...selected.flatMap(z=>z.p)];
const roofIds=new Set(crop.map(([x,y,z])=>{
 const [u,v]=te.uv(x,z);
 return Math.floor(u*COAST.WORLD_COLS)+'-'+Math.floor(v*COAST.WORLD_ROWS)
}));
const groundRoles=[...roofIds].map(id=>{
 const p=W.mappedFieldGround(new Map(),id,true)?.[0];assert(p,'exact original regular terrain absent '+id);
 const m=p.mesh,g=m.geometry;m.updateMatrixWorld(true);
 return {id,matrix:m.matrixWorld.toArray(),layout:{
  position:save(id+'-pos.bin',g.getAttribute('position').array),
  uv:save(id+'-uv.bin',g.getAttribute('uv').array),
  index:save(id+'-idx.bin',g.index.array)
 }};
});
const exact=new Float64Array(crop.flat());
const plans={scope:'Reproduced old virtual primary meshes from original signed CPU owner only, not a capture/visibility/appearance result.',
 modelRoadOrdinal:N,oldRoadTile:'1,5',selectedRows:selected.map(z=>[z.start,z.start+6]),oldRoadMatrix:oldRoadMesh.matrixWorld.toArray(),
 originalStockPavedVertices:save('old-796-world.f64',exact),roadAttributes,groundRoles};
write(join(out,'OCCUPANCY-INPUTS.json'),JSON.stringify(plans,null,2)+'\n',{flag:'wx'});

const BASE=rc.roadContactAt(W),grid=WALK.sidewalkGrid(te);
const radius=[2,2.8,3.6,4.8,6.4][target.flags&7];
const ramp=buildContactRamp(selected.map(r=>({start:r.centres[0],end:r.centres[1],expectedMaximumWidth:radius})),24);
assert(ramp,'Original eight signed quads do not meet exact contiguous contact path');
const endpoints=[selected[0].centres[0],selected.at(-1).centres[1]];
const seat={...BASE,weight:(x,z)=>(ramp.locate({x,z})?.weight??0)*BASE.weight(x,z)};
const raw=[],allLinks=new Map();let maxShared=0,max=0,unbound=0,pad=0,anchors=0,core=0,transition=0;
for(const [i,part] of selected.entries()){
 const owned={...seat,weight:(x,z)=>(ramp.locateOwned(i,{x,z})?.weight??0)*BASE.weight(x,z)};
 const all=part.p.map(([x,y,z],i)=>({x,z,u:[127,-127,127,127,-127,-127][i],v:y}));
 for(const tr of [all.slice(0,3),all.slice(3,6)]){
  assert.equal(tr.length,3);
  rc.seatRibbon(tr,grid,owned,(p,dy)=>{
   const station=ramp.locateOwned(i,p);
   if(!station)unbound++;
   const floor=W.visualGroundHeight(p.x,p.z),q=station?.weight??0;
   const desired=q*(floor+seat.wearingLift-p.v);
   max=Math.max(max,Math.abs(dy-desired));
   core+=Number(station?.physicalFull===true);transition+=Number(q>0&&q<1);anchors+=Number(q===0);
   if(q===0)pad=Math.max(pad,Math.abs(dy));
   const x=Math.round(p.x*100000),z=Math.round(p.z*100000),key=x+':'+z;
   const old=allLinks.get(key);
   if(old!==undefined)maxShared=Math.max(maxShared,Math.abs(old-(p.v+dy)));
   else allLinks.set(key,p.v+dy);
   raw.push([part.start,p.x,p.z,station?.distance??null,q,dy]);
  });
 }
}
assert(Number.isFinite(maxShared+max+pad));
const e=endpoints.map(p=>ramp.locate(p));
const poly=raw.length/3,pass=unbound===0&&max<.0025&&pad===0&&poly<100&&maxShared<.0025&&e.every(x=>x?.weight===0)&&core>0&&transition>0&&anchors>0;
const report={scope:'Detached eight signed original Belvedere road quads with exact original join anchors, both ends blend to the unmodified old ribbon. No grade survey or real curb/flight feature.',
 source:RPT_NAME(),road:N,rampLengthEachM:ramp.rampMetres,physicalRouteLengthM:ramp.length,maxWidthOriginalRendered:radius*2,
 bothOriginalEndWeights:e.map(x=>x?.weight),tessellatedTriangles:poly,unbound,coreVertexSamples:core,transitionVertexSamples:transition,
 unchangedAnchorSamples:anchors,maxDifferenceAgainstCPUWorldM:max,unchangedEndSeamDyM:pad,sharedSeamMaxDiscontinuityM:maxShared,pass,
 physicalCaveat:'Interpolation within ramp triangles is not independent slope/appearance evidence; a sidewalk would be separately mapped and only on validated full physical core.',
 raw};
assert(pass,'Contact ramp failed its original-owner, continuous-width, or exact endpoint gate');
write(join(out,'BELVEDERE-ANCHORED-RAMP.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log({...report,raw:undefined});
function RPT_NAME(){return H(read(join(out,'BELVEDERE-SEAT-F32.json')));}

/** Read-only source intake. No camera/art inference, browser, fetch, or height sampling. */
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync as unzip} from 'node:zlib';
const H=b=>createHash('sha256').update(b).digest('hex');
const Pfile=read(new URL('./PRELOCK.json',import.meta.url));
const prec=H(Pfile);
assert.equal(prec,'b06a246720c8c02efd856f7ccbbd66e90e7710f1198a05384acfb633beaf4416');
const P=JSON.parse(Pfile),pins=P.input,N=resolve(process.argv[2]);
const get=(name,pin)=>{const x=read(join(N,name));if(pin)assert.equal(H(x),pin,name);return x;};
const load=name=>import(pathToFileURL(join(N,name)).href);
const root='data/odbl/facade-candidates/';
const A=JSON.parse(get('public/world/buildings/index.json',pins.atlasIndex));
const pack=get('public/world/buildings/tiles.pack',pins.atlasPack);
assert(A.sha256===pins.atlasPack&&A.bytes===pack.length&&A.file==='tiles.pack');
assert.equal(A.tiles.reduce((a,q)=>a+q.count,0),P.expected.atlasAllRows);
const qBy=new Map(A.tiles.map(q=>[q.id,q]));
assert.equal(qBy.size,A.tiles.length);
const roleBytes=unzip(get(root+'geometry-role-candidates.json.gz'));
assert.equal(H(roleBytes),pins.roleJSONDecoded);
const O=JSON.parse(roleBytes), R=JSON.parse(get(root+'independent-reverse-owners.json',pins.reverseReceipt));
assert.equal(O.sourceODbL,pins.mapSource);assert.equal(O.sourceAEB,pins.atlasPack);
assert.deepEqual(O.sourceStrictMinimum,[.84,.9,.9,1.4]);
assert.equal(R.source,pins.atlasPack);assert.equal(R.incoming,pins.roleJSONDecoded);
assert.deepEqual(R.details,[]);assert.equal(O.rows.length,P.expected.roleRows);
assert.equal(R.cases,O.rows.length);assert.equal(O.districts,P.expected.roleTiles);
assert.equal(new Set(O.rows.map(x=>x.mappedID)).size,O.rows.length);
assert.equal(new Set(O.rows.map(x=>x.tile+'/'+x.ordinal)).size,O.rows.length);
const counts={house:1,residential:2,row:3,apartments:4,school:5};
const roleTable=get(root+'role-census.bin',pins.rolePEF1), exactRole=new Map();
assert.equal(roleTable.toString('ascii',0,4),'PEF1');assert.equal(roleTable.readUInt8(4),1);
assert.equal(roleTable.readUInt16LE(5),O.districts);assert.equal(roleTable.readUInt32LE(7),O.rows.length);
assert.equal(roleTable.subarray(11,43).toString('hex'),pins.atlasPack);
assert.equal(roleTable.subarray(43,75).toString('hex'),pins.mapSource);
let k=75;
for(let t=0;t<O.districts;t++){
 const n=roleTable.readUInt8(k++),id=roleTable.toString('ascii',k,k+n); k+=n;
 const q=qBy.get(id),nb=roleTable.readUInt16LE(k),nz=roleTable.readUInt16LE(k+2);k+=4;
 assert.equal(nb,q.count);assert.equal(roleTable.subarray(k,k+32).toString('hex'),q.sha256);k+=32;
 for(let j=0;j<nz;j++,k+=2){const z=roleTable.readUInt16LE(k),key=id+'/'+(z>>>3);
  assert(!exactRole.has(key)&&z>>>3<q.count);
  exactRole.set(key,z&7);
 }
}
assert.equal(k,roleTable.length);assert.equal(exactRole.size,O.rows.length);
for(const x of O.rows){
 assert.equal(exactRole.get(x.tile+'/'+x.ordinal),counts[x.kind]);
 assert.equal(qBy.get(x.tile).sha256,x.wire);
}
const house=O.rows.filter(x=>x.kind===P.houseRole.kind);
assert.equal(house.length,P.expected.house);
const ext=v=>[Math.min(...v.map(p=>p[0])),Math.min(...v.map(p=>p[1])),Math.max(...v.map(p=>p[0])),Math.max(...v.map(p=>p[1]))];
const inside=(b,p,r)=>p[0]>=b[0]-r&&p[0]<=b[2]+r&&p[1]>=b[1]-r&&p[1]<=b[3]+r;
const mid=v=>v.reduce((a,p)=>[a[0]+p[0]/v.length,a[1]+p[1]/v.length],[0,0]);
const scriptPins={
 'src/sim/geo.ts':pins.geoTS,'src/render/buildings.ts':pins.buildingsTS,'src/render/roads.ts':pins.roadsTS,
 'src/render/town-wall-optics.ts':pins.townWallTS,'src/render/facade.ts':'106e10e78cfe1b424a7ef6c27413f94613c1e3c53c0a383c8afbcb1492d48fca',
 'src/sim/fitted-roofs.ts':null,'src/sim/fitted-roofs.json':null,'src/render/neutral-roofs.generated.ts':null,
 'src/render/home-envelopes.generated.ts':null,'src/render/farm-shells.generated.ts':null,'src/render/roof-tone.generated.ts':null,
 'src/render/summerside-roof.generated.ts':null,'src/render/indian-river/indian-river-source.generated.ts':null,
 'src/render/beaconsfield-review-spec.ts':null,'src/render/charlottetown-roof-cohort.ts':null,
 'src/sim/lighthouse-sites.ts':null,'docs/qa/regional-roof-screen/actual-old-roof-shapes.json':null,
 'tools/qa/six-stock-facades/ROLES.json':null,'tools/qa/gower-old-fronts/ROLES.json':null,'tools/qa/parkdale-stock-fronts/ROLES.json':null,
 'src/sim/places.ts':null
};
const checked=Object.fromEntries(Object.entries(scriptPins).map(([name,pin])=>[name,H(get(name,pin))]));
const [geo,fit,facade,town,neutral,home,farm,tone,downtown,church,beacon,capital,lighthouses]=await Promise.all([
 load('src/sim/geo.ts'),load('src/sim/fitted-roofs.ts'),load('src/render/facade.ts'),load('src/render/town-wall-optics.ts'),
 load('src/render/neutral-roofs.generated.ts'),load('src/render/home-envelopes.generated.ts'),load('src/render/farm-shells.generated.ts'),
 load('src/render/roof-tone.generated.ts'),load('src/render/summerside-roof.generated.ts'),
 load('src/render/indian-river/indian-river-source.generated.ts'),load('src/render/beaconsfield-review-spec.ts'),
 load('src/render/charlottetown-roof-cohort.ts'),load('src/sim/lighthouse-sites.ts')
]);
const frow=new Map(), Qmeta={}, W=[];
const project=l=>{const p=geo.project(...l);return[p.x,p.z];};
function unpack(q) {
 if(frow.has(q.id))return frow.get(q.id);
 const wire=pack.subarray(q.offset,q.offset+q.bytes);assert.equal(H(wire),q.sha256,q.id);
 const fs=JSON.parse(unzip(wire)).features; assert.equal(fs.length,q.count,q.id);
 frow.set(q.id,fs);
 Qmeta[q.id]={wire:[q.offset,q.offset+q.bytes],sha256:q.sha256,count:q.count,bounds:q.bounds};
 return fs;
}
const art=new Map(Object.entries(P.heldOrProtectedExactOwners).map(([k,v])=>[k,[v]]));
const put=(id,msg)=>art.set(id,[...art.get(id)??[],msg]);
for(const [data,reason]of [[neutral.NEUTRAL_ROWS,'neutral roof'],[home.HOME_FORMS,'survey fit home'],[farm.FARM_PROFILES,'farm shell'],
 [tone.ROOF_TONES,'observed tone'],[downtown.DOWNTOWN_ROWS,'registered downtown roof']]){
 for(const [tile,rows] of Object.entries(data))for(const row of rows)put(tile+'/'+row[0],reason);
}
put(church.INDIAN_RIVER_SOURCE.tile+'/'+church.INDIAN_RIVER_SOURCE.ordinal,'Indian River church original runtime owner');
put(beacon.BEACON_REVIEW.tile+'/'+beacon.BEACON_REVIEW.ordinal,'Beaconsfield original runtime owner');
for(const row of capital.CAPITAL_ROOF_COLLECTION.rows)put(capital.CAPITAL_ROOF_COLLECTION.id+'/'+row.index,'capital roof original runtime owner');
for(const x of JSON.parse(get('docs/qa/regional-roof-screen/actual-old-roof-shapes.json')).roofRows)put(x.tile+'/'+x.ordinal,'prior regional roof dependency/hold');
for(const name of ['six-stock-facades','gower-old-fronts','parkdale-stock-fronts'])
 for(const h of JSON.parse(get('tools/qa/'+name+'/ROLES.json')).houses)put(h.id,'earlier detached art/hold '+name);
const rows=house.map(o=>{
 assert(P.houseRole.sourceKinds.includes(o.mapsourceKind)&&o.iou>=P.houseRole.minIoU&&
  Math.min(...o.coverage)>=P.houseRole.minBidirectionalCoverage&&o.offsetM<=P.houseRole.maxCentreOffsetM);
 const q=qBy.get(o.tile),a=unpack(q)[o.ordinal];assert(o.wire===q.sha256&&o.heightM===a.height);
 const plan=a.footprint.map(project), center=mid(plan),{lon,lat}=geo.geographic(...center),id=o.tile+'/'+o.ordinal;
 const why=[...art.get(id)??[]],tileReason=P.heldOrProtectedWholeTile[o.tile];
 if(tileReason)why.push(tileReason);
 if(town.townFaceRegion(...center,town.TOWN_WALL_CORE_AREAS))why.push('original Standard town-wall fit region');
 if(facade.downtownFacade(lon,lat,a.height,0)!==0)why.push('original nonzero downtown styles');
 if(fit.lookupRoofFit(o.tile,a.footprint,{x:center[0],z:center[1]}))why.push('original fitted-roof lookup');
 if(lighthouses.replacesLightBuilding(a.footprint))why.push('protected lighthouse footprint');
 return {...o,id,center,plan,recordSHA:H(JSON.stringify(a)),footprintWGS84:a.footprint,hasHoles:!!a.holes?.length,knownProtection:why};
});
assert.equal(church.INDIAN_RIVER_SOURCE.tile,'q03230');
assert.equal(church.INDIAN_RIVER_SOURCE.ordinal,48);
assert(!rows.some(x=>x.id==='q03230/423'));
const radius=P.group.scoutWitnessRadiusM, r2=radius*radius,grid={};
const cell=p=>Math.floor(p/radius);
for(const row of rows)(grid[row.center.map(cell).join(',')]??=[]).push(row.center);
const nearby=p=>{
 const [i,j]=p.map(cell);
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)
  if(grid[a+','+b]?.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<=r2))return true;
 return false;
};
for(const q of A.tiles){
 const [w,b,e,t]=q.bounds, bnd=ext([project([w,b]),project([e,t])]);
 if(!rows.some(x=>inside(bnd,x.center,radius)))continue;
 for(const [i,f] of unpack(q).entries()){
  if(!Number.isFinite(f.height)||f.footprint.length<3||f.height<P.group.blockerMinAebHeightM)continue;
  const poly=f.footprint.map(project),c=mid(poly);
  if(!nearby(c))continue;
  W.push({id:q.id+'/'+i,p:poly,h:f.height,c});
 }
}
const rm=JSON.parse(get('public/world/roads.json',pins.roadsIndex));
const gz=get('public/world/roads.bin.gz',rm.gzipSha256),raw=unzip(gz);
assert.equal(H(raw),pins.roadsDecoded);assert.equal(rm.sha256,pins.roadsDecoded);
assert.equal(raw.toString('ascii',0,4),'PEIR');assert.equal(raw.readUInt16BE(4),1);
const n=raw.readUInt32BE(6);assert.equal(n,rm.segments);assert.equal(n,P.expected.roads);
let o=10, roadQ=[],points=0;
for(let id=0;id<n;id++){
 const s=o,m=raw.readUInt16BE(o),flags=raw.readUInt8(o+2);o+=3;
 assert(m>=2&&flags<=31&&(flags&7)<=4);
 const w=[];
 for(let i=0;i<m;i++,o+=8){
  const lon=raw.readUInt32BE(o)/100000-65,lat=raw.readUInt32BE(o+4)/100000+45;
  assert(lon>=-65&&lon<=-61&&lat>=45&&lat<=48);
  w.push([lon,lat]);
 }
 points+=m;
 const p=w.map(project),bnd=ext(p);
 if(!(flags&16)&&rows.some(x=>inside(bnd,x.center,radius)))
  roadQ.push({id,flags,packSpan:[s,o],sha256:H(raw.subarray(s,o)),p,w});
}
assert.equal(o,raw.length);assert.equal(points,rm.points);
console.log(JSON.stringify({prelocked:prec,rootPins:pins,sourceFileDigests:checked,roleCounts:O.candidatesByKind,sourceScope:O.scope,
 checkedTiles:Qmeta,typedRows:rows,neighborRows:W,roadQ,roadsOriginalCount:n,sourceRoster:P.expected}));

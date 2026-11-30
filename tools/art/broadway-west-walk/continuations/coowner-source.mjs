import {readFileSync as read} from 'node:fs';
import {pathToFileURL as to} from 'node:url';
import {createHash} from'node:crypto';
import {gunzipSync as gunzip} from'node:zlib';
import assert from 'node:assert/strict';
import {registerHooks}from'node:module';
const repo=process.argv[2], base=to(repo+'/src/').href;
registerHooks({load(u,c,n){const r=n(u,c);if(!u.startsWith(base)||!r.source)return r;
return {...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env',"({BASE_URL:'/'} )")};}});
const I=p=>import(base+p+'.ts'), read0=p=>read(repo+'/public/world/'+p), H=x=>createHash('sha256').update(x).digest('hex');
const asBuf=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const [a,b,c,S,P,T,R,geo]=await Promise.all(['render/sidewalks','render/parking-surfaces','render/confederation-trail','render/sidewalks.generated','render/parking-surfaces.generated','render/confederation-trail.generated','render/roads','sim/geo'].map(I));
const pin=(s,D)=>{const r=gunzip(read0(s.asset));assert(H(r)===s.sha256);return D(asBuf(r));};
const walks=pin(S.SIDEWALKS,a.decodeSidewalks);
const parks=pin(P.MAPPED_PARKING,b.decodeParkingSurfaces);
const stamp=Object.values(T).find(x=>x.asset&&x.sha256);assert(stamp);
const trail=pin(stamp,c.decodeConfederationTrail);
const road=gunzip(read0('roads.bin.gz'));
assert.equal(H(road),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');
const roads=R.decodeRoads(asBuf(road)),origin=geo.project(-63.6373,46.4368);
const near=({x,z},q=3800)=>Math.hypot(x-origin.x,z-origin.z)<=q;
const boxes=(p,k=3900)=>Math.hypot(Math.max(0,p[0]-origin.x,origin.x-p[2]),Math.max(0,p[1]-origin.z,origin.z-p[3]))<=k;
const ai=JSON.parse(read0('buildings/index.json')),pack=read0('buildings/'+ai.file);
assert.equal(H(pack),'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557');
const xyz=p=>[p.x,p.z];
const B={pins:{walk:S.SIDEWALKS.sha256,park:P.MAPPED_PARKING.sha256,trail:stamp.sha256,road:H(road),building:H(pack)},
 projectedOrigin:xyz(origin),
 walk:walks.filter(t=>boxes(t.box)).flatMap(t=>t.paths.map((p,j)=>({tile:t.id,j,width:p.width,role:p.style,points:p.points.map(xyz)}))),
 parking:parks.filter(t=>boxes(t.box)).flatMap(t=>t.lots.map(([style,core,rim],j)=>({tile:t.id,j,rings:[...core,...rim].map(g=>g.map(pr=>pr.map(([x,z])=>[t.ox+.001*x,t.oz+.001*z])))}))),
 trail:[...trail.values()].filter(t=>boxes(t.box)).flatMap(t=>t.paths.map(p=>({tile:t.key,way:p.way,width:p.width,points:p.cuts.map(xyz)}))),
 buildings:[],
 roads:roads.map((r,n)=>[r,n]).filter(([r])=>r.points.some(p=>near(p,4500))).map(([r,n])=>({n,points:r.points.map(xyz),flags:r.flags}))};
for(const t of ai.tiles){
 const wo=geo.project(t.bounds[0],t.bounds[3]),hi=geo.project(t.bounds[2],t.bounds[1]);
 if(!boxes([wo.x,wo.z,hi.x,hi.z]))continue;
 const zr=pack.subarray(t.offset,t.offset+t.bytes);assert.equal(H(zr),t.sha256);
 const m=JSON.parse(gunzip(zr));
 assert.equal(m.features.length,t.count);
 for(const [i,f]of m.features.entries()){
  if(!f.footprint?.length)continue;
  const ring=f.footprint.map(ll=>geo.project(...ll));
  if(ring.some(p=>near(p,4200)))B.buildings.push({tile:t.id,i,ring:ring.map(xyz)});
 }
}
console.log(JSON.stringify(B));

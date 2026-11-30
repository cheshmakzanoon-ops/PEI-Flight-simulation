import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync as inflate} from 'node:zlib';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import * as T from 'three';
const [repo,out]=process.argv.slice(2).map(a=>resolve(a)), canonical=pathToFileURL(repo+'/src/').href;
const H=x=>createHash('sha256').update(x).digest('hex');
const fromFile=(zip)=>read(join(repo,'public',zip));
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
const [DEM,GEO,COAST,R,RV]=await Promise.all(
 ['sim/terrain','sim/geo','sim/coastal-terrain','render/roads','render/aggregate'].map(I));
assert.equal(T.REVISION,'187');
const js=p=>JSON.parse(fromFile('world/'+p)), gz=p=>inflate(fromFile('world/'+p)), arr=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.length);
const land=js('terrain.json'),mask=js('cover.json'),data=gz(land.file),cv=gz(mask.file),nrn=js('roads.json'),rr=gz('roads.bin.gz');
assert.equal(H(data),land.sha256);assert.equal(H(rr),nrn.sha256);assert.equal(H(cv),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const te=new DEM.Terrain(land,new Int16Array(arr(data)),await COAST.loadCoastalSurveys('/world/'));
const scene=new T.Scene();scene.environment=new T.Texture();
const src=js('buildings/index.json'),pk=fromFile('world/buildings/'+src.file);
assert.equal(H(pk),src.sha256);
const source=R.decodeRoads(arr(rr));
const road=await R.Roads.create(scene,te,undefined,undefined,undefined,undefined,{data:arr(rr),roads:source,digest:H(rr),montagueVerified:true},undefined,RV.gravelPilot(),true);

const live=JSON.parse(read(join(out,'WAY.json'))),osm=live.elements.find(x=>x.type==='way'&&x.id===1285029105),
 archive=JSON.parse(read(join(repo,'tools/geodata/roadside-assembly-study/kensington/ORDERED-TRACE.json')));
assert(osm.version===1&&osm.tags.highway==='footway'&&osm.tags.footway==='sidewalk');
const nodes=new Map(live.elements.filter(x=>x.type==='node').map(x=>[x.id,x]));
const ll=osm.nodes.map(x=>[nodes.get(x).lon,nodes.get(x).lat]);
assert.deepEqual(ll,archive.trueEntireFootwayWayNodeOrderWGS84);
const nodeRoles=osm.nodes.map((id,k)=>{
 const record=JSON.parse(read(join(out,'NODE-'+id+'.json'))).elements.filter(x=>x.type==='way');
 assert(record.some(x=>x.id===osm.id&&x.nodes.includes(id)));
 return {id,k,facts:record.map(x=>({id:x.id,name:x.tags?.name??null,kind:x.tags?.highway??null,footway:x.tags?.footway??null,crossing:x.tags?.crossing??null,nodeIsLinked:x.nodes.includes(id)}))};
});
const route=ll.map(q=>GEO.project(...q));
const xz=route.map(p=>[p.x,p.z]),pad=52;
const bounds=[
 Math.min(...xz.map(p=>p[0]))-pad,Math.min(...xz.map(p=>p[1]))-pad,
 Math.max(...xz.map(p=>p[0]))+pad,Math.max(...xz.map(p=>p[1]))+pad
];
const within=(p,b=bounds)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
const intersects=(a,b=bounds)=>a[2]>=b[0]&&a[3]>=b[1]&&a[0]<=b[2]&&a[1]<=b[3];
const bbox=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
const s=[];
for(const [key,t] of road.tiles){
 let near=false;
 for(let i=0;i<t.segments.length;i+=5){
  const [x,z,X,Z]=t.segments.slice(i,i+4);
  if(intersects([Math.min(x,X)-13,Math.min(z,Z)-13,Math.max(x,X)+13,Math.max(z,Z)+13])){near=true;break;}
 }
 if(!near)continue;
 const m=road.mesh(t),g=m.geometry,p=g.getAttribute('position');
 assert(!g.index&&p.count%3===0&&p.itemSize===3);
 for(let i=0;i<p.count;i+=3){
  const vertices=Array.from({length:3},(_,j)=>[t.x+p.getX(i+j),t.z+p.getZ(i+j)]);
  assert(vertices.flat().every(Number.isFinite));
  if(intersects(bbox(vertices)))s.push({tile:key,tri:i/3,p:vertices});
 }
}
const houses=[];const used=[];
const polys=f=>Array.isArray(f[0][0])?f:[f];
const local=bbox(ll),widen=[local[0]-.005,local[1]-.005,local[2]+.005,local[3]+.005];
for(const row of src.tiles){
 if(!intersects(row.bounds,widen))continue;
 const v=pk.subarray(row.offset,row.offset+row.bytes);
 assert.equal(H(v),row.sha256);used.push({tile:row.id,sha256:row.sha256});
 const a=JSON.parse(inflate(v)).features;assert.equal(a.length,row.count);
 for(const [i,f] of a.entries()){
  if(!Array.isArray(f.footprint)||!f.footprint.length)continue;
  const p=polys(f.footprint).map(r=>r.map(q=>{const p=GEO.project(...q);return[p.x,p.z];}));
  if(p.length&&p[0].length&&intersects(bbox(p[0])))houses.push({tile:row.id,row:i,p});
 }
}
const end={scope:'Exact current literal OSM and historical signed stock CPU plan, no current surface dimensions, crosswalk or mesh changes',
 source:H(read(join(out,'WAY.json'))),stockRoads:H(rr),stockAEB:H(pk),footway:osm.id,
 apiNodes:nodeRoles,positions:xz,roadTriangles:s,buildingPolygons:houses,used};
write(join(out,'EXTRACTED-PLAN.json'),JSON.stringify(end,null,2)+'\n',{flag:'wx'});
console.log({literalNodes:route.length,triangles:s.length,house:houses.length});

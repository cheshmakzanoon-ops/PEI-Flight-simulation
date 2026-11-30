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
const Lraw=read(join(out,'SHAPE-PLAN.json')),L=JSON.parse(Lraw);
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
const [WOW,BUILD,DEM,COVER,GEO,COAST,HARBOUR,R,RV,MARKS,TOWN,SITE,SIM,OLD,VEG,FS,HS,FH,WALK,PARK,TRAIL,VCD,FLIGHT]=await Promise.all(
 ['render/world','render/buildings','sim/terrain','sim/cover','sim/geo','sim/coastal-terrain','sim/harbour-cover','render/roads','render/aggregate','render/mapped-crossings',
 'render/town-wall-optics','sim/places','sim/flight','render/st-davids/admit','render/vegetation','sim/forest-stream','sim/hedge-stream','sim/forest-heights',
 'render/sidewalks','render/parking-surfaces','render/confederation-trail','sim/cover-proof','render/aircraft'].map(I));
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
const meta=JSON.parse(read(join(out,'EXACT-CLIP.json')));
assert.equal(meta.way,L.way);
assert.deepEqual(meta.pinnedNominalRoadClipM,L.nominalRoadClipIntervalM);
assert.deepEqual(meta.unprojectedFootwayId,L.way);
const footRaw=read(join(out,'source-footways.json'));
assert.equal(H(footRaw),read(join(out,'FOOTWAYS-INPUT.sha'),'utf8').trim());
const foot=JSON.parse(footRaw).find(f=>+f.id===L.way);
assert(foot&&foot.highway==='footway'&&foot.footway==='sidewalk');
const a=foot.coordinates.map(q=>GEO.project(...q));
const q=(x,z)=>({x,z});
const onLine=(p,a,b)=>{const x=b.x-a.x,z=b.z-a.z,m=Math.hypot(x,z);
 if(!m)return Math.hypot(p.x-a.x,p.z-a.z)<.001;
 const t=((p.x-a.x)*x+(p.z-a.z)*z)/m**2;
 return t>=-1e-6&&t<=1+1e-6&&Math.abs((p.x-a.x)*z-(p.z-a.z)*x)/m<.0002;};
const points=meta.exactClippedXZ.map(p=>q(...p));
assert(points.length>=2&&points.length<=foot.coordinates.length+2);
const trace=a.slice(1).map((x,i)=>[a[i],x]);
const originalPath=points.map(p=>trace.findIndex(([a,b])=>onLine(p,a,b)));
assert(originalPath.every((x,i)=>x>=0&&(!i||x>=originalPath[i-1])),'snap, detach or reversed path');
const b=[Math.min(...points.map(x=>x.x)),Math.min(...points.map(x=>x.z)),Math.max(...points.map(x=>x.x)),Math.max(...points.map(x=>x.z))];
const X=(b[0]+b[2])/2,Z=(b[1]+b[3])/2;
W.update(new T.Vector3(X,te.meshElevation(X,Z)+54,Z),0);
const grid=WALK.sidewalkGrid(te),widths=[];
for(const width of L.widthsModeledMetres){
 const tile={id:'source-only:Kensington:west',ox:X,oz:Z,box:b,paths:[{style:0,width,phase:13201,points}]};
 const patch=WALK.sidewalkGeometry(tile,grid,(x,z)=>cov.distance(te,x,z)>=L.minimumOldCoverDryDistanceM);
 WALK.fitSidewalk(patch,tile,(x,z)=>W.visualGroundHeight(x,z));
 const p=patch.geometry.getAttribute('position'),iCount=patch.top;
 let worst=0,oldCoverage=Infinity,fine=true;
 for(let i=0;i<iCount;i+=3)for(const u of [[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3]]){
  const x=X+p.getX(i)*u[0]+p.getX(i+1)*u[1]+p.getX(i+2)*u[2],
    y=p.getY(i)*u[0]+p.getY(i+1)*u[1]+p.getY(i+2)*u[2],
    z=Z+p.getZ(i)*u[0]+p.getZ(i+1)*u[1]+p.getZ(i+2)*u[2],floor=W.visualGroundHeight(x,z),
    [s,t]=te.uv(x,z),region=W.byId.get(Math.floor(s*COAST.WORLD_COLS)+'-'+Math.floor(t*COAST.WORLD_ROWS));
  if(!Number.isFinite(floor+y)||!region||region.lod!==112||region.relief)fine=false;
  oldCoverage=Math.min(oldCoverage,cov.distance(te,x,z));
  worst=Math.max(worst,Math.abs(y-(floor+WALK.WALK_TOP)));
 }
 widths.push({width,topVertices:iCount,totalVertices:p.count,maxCPUCapToOriginalFloorM:worst,minimumOriginalDryDistanceM:oldCoverage,
  regularNearGround:fine,positionsSHA:H(Buffer.from(p.array.buffer)),
  suited:iCount>0&&fine&&worst<=L.capMaxErrorM&&oldCoverage>=L.minimumOldCoverDryDistanceM});
}
const result={scope:L.scope,source:H(footRaw),plan:H(Lraw),clip:H(read(join(out,'EXACT-CLIP.json'))),
 widths,pass:widths.every(x=>x.suited),notClaimed:'No actual path width, pavers, measured curbs, fence, native roads, optical visibility or mounting authority.'};
console.log(result);
write(join(out,'FIT.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});

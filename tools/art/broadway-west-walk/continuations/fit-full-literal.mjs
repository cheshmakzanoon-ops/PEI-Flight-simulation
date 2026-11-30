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
const [WOW,DEM,COVER,COAST,HARBOUR,WALK]=await Promise.all(
 ['render/world','sim/terrain','sim/cover','sim/coastal-terrain','sim/harbour-cover','render/sidewalks'].map(I));
assert.equal(T.REVISION,'187');
const js=p=>JSON.parse(fromFile('world/'+p)), gz=p=>inflate(fromFile('world/'+p)), arr=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.length);
const landDesc=js('terrain.json'),mask=js('cover.json'),data=gz(landDesc.file),cv=gz(mask.file),nrn=js('roads.json'),rr=gz('roads.bin.gz');
assert.equal(H(data),landDesc.sha256);assert.equal(H(rr),nrn.sha256);assert.equal(H(cv),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const te=new DEM.Terrain(landDesc,new Int16Array(arr(data)),await COAST.loadCoastalSurveys('/world/'));
const cov=new COVER.Cover(mask.width,mask.height,new Uint8Array(arr(cv)),await HARBOUR.loadHarbourCover('/world/'),mask.compressedSha256);
const scene=new T.Scene();scene.environment=new T.Texture();
const W=new WOW.World(scene,te,new T.Texture(),{},cov,new T.Texture());
W.request=()=>{}; // zero hosting changes, ignores colour-only ortho requests

const pRaw=read(join(out,'BROADWAY-PROTECTED-CONTINUATIONS.json')),plan=JSON.parse(pRaw);
const eRaw=read(join(out,'EXTRACTED-PLAN.json')),j=JSON.parse(eRaw);assert.equal(H(eRaw),plan.inputReceipt);
const a=j.positions.map(([x,z])=>({x,z}));
assert.equal(plan.footway,1285029105);assert.equal(plan.widthHypothesisM,1.35);
const ox=(a[0].x+a.at(-1).x)/2,oz=(a[0].z+a.at(-1).z)/2;
W.update(new T.Vector3(ox,te.meshElevation(ox,oz)+58.5,oz),0);
const grid=WALK.sidewalkGrid(te);
const region=(x,z)=>{
 const [s,t]=te.uv(x,z);
 return W.byId.get(Math.floor(s*COAST.WORLD_COLS)+'-'+Math.floor(t*COAST.WORLD_ROWS));
};
const floor=(x,z)=>W.visualGroundHeight(x,z);
const land=(x,z)=>{
 const p=region(x,z);
 return !!p&&p.lod===112&&!p.relief&&cov.distance(te,x,z)>=10&&Number.isFinite(floor(x,z));
};
const q=(p,r,t)=>({x:p.x+(r.x-p.x)*t,z:p.z+(r.z-p.z)*t});
const rows=[];
for(const r of plan.perOriginalChord){
 const i=r.index;assert(r.strictOriginalOwnersIntervalsM.length===1);
 const [beg,end]=r.strictOriginalOwnersIntervalsM[0],S=r.fullOriginalM[0],m=r.fullChordLengthM;
 const x=q(a[i],a[i+1],(beg-S)/m),z=q(a[i],a[i+1],(end-S)/m);
 assert(Math.abs(Math.hypot(x.x-z.x,x.z-z.z)-(end-beg))<1e-7);
 const bounds=[Math.min(x.x,z.x)-1,Math.min(x.z,z.z)-1,Math.max(x.x,z.x)+1,Math.max(x.z,z.z)+1];
 const tile={id:'source-only:Broadway:'+i,ox,oz,box:bounds,paths:[{style:0,width:1.35,phase:13201,points:[x,z]}]};
 const meshes=WALK.sidewalkGeometry(tile,grid,land);
 WALK.fitSidewalk(meshes,tile,floor);
 const g=meshes.geometry,p=g.getAttribute('position');assert(p&&p.count>0&&meshes.top>0&&meshes.top%3===0);
 let worst=0,dry=Infinity;
 for(let k=0;k<meshes.top;k+=3){
  for(const bary of [[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3]]){
   const x=ox+bary.reduce((s,v,j)=>s+v*p.getX(k+j),0), z=oz+bary.reduce((s,v,j)=>s+v*p.getZ(k+j),0);
   const y=bary.reduce((s,v,j)=>s+v*p.getY(k+j),0);
   assert.ok(land(x,z),'cap crossed unqualified regular/dry original floor');
   dry=Math.min(dry,cov.distance(te,x,z));worst=Math.max(worst,Math.abs(y-floor(x,z)-WALK.WALK_TOP));
  }
 }
 const capArea=Array.from({length:meshes.top/3},(_,i)=>{
  let k=i*3, x=p.getX(k),z=p.getZ(k),X=p.getX(k+1)-x,Z=p.getZ(k+1)-z,
   u=p.getX(k+2)-x,v=p.getZ(k+2)-z;
  return Math.abs(X*v-Z*u)*.5;
 }).reduce((s,v)=>s+v,0);
 assert(worst<.001&&Math.abs(capArea-1.35*(end-beg))<.005);
 rows.push({chord:i,retainedLengthM:end-beg,capTriangles:meshes.top/3,allVertices:p.count,capAreaM2:capArea,
 groundMismatchMaximumM:worst,minimumSourceDryDistanceM:dry,pinPositions:H(Buffer.from(p.array.buffer))});
 g.dispose();
}
const report={scope:'Detached extension across three literal mapped source chords, independently clipped around old roadway; virtual CPU ground only. No crossing/cap grade/current curb or mount.',
 authority:H(pRaw),oldTerrain:landSpec(),groundNormalFit:'original regular N112 0.082m modeled offset; triangle vertices/edges/centroid; no renderer',
 clips:rows,totalRetainedM:rows.reduce((s,v)=>s+v.retainedLengthM,0)};
function landSpec(){return JSON.parse(read(join(repo,'public/world/terrain.json'))).sha256;}
write(join(out,'BROADWAY-FULL-LITERAL-CPU.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(report);

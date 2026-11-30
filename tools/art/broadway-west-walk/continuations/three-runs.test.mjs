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

const model=await import('./three-runs.ts');
const at={terrain:te,validSource:()=>true,originalN112At:land,visualOriginalY:floor};
assert.equal(model.buildDetachedBroadwayThreeRuns(at,'unregistered',model.BROADWAY_THREE_RUN_GROUND),undefined);
assert.equal(model.buildDetachedBroadwayThreeRuns({...at,validSource:()=>false},model.BROADWAY_THREE_RUN_SOURCE,model.BROADWAY_THREE_RUN_GROUND),undefined);
const full=JSON.parse(read(join(out,'BROADWAY-FULL-LITERAL-CPU.json')));
const get=()=>model.buildDetachedBroadwayThreeRuns(at,model.BROADWAY_THREE_RUN_SOURCE,model.BROADWAY_THREE_RUN_GROUND);
const result=get();assert(result);
assert.deepEqual(result.group.position.toArray(),[ox,0,oz]);
assert(result.group.parent===null&&result.group.children.length===3&&result.group.userData.enabled===false);
const rows=[];
for(const [i,m]of result.parts.entries()){
 const g=m.geometry,P=g.getAttribute('position'),U=g.getAttribute('uv'),W=g.getAttribute('walkStyle'),S=g.getAttribute('walkSourceStation');
 assert.equal(H(Buffer.from(P.array.buffer)),full.clips[i].pinPositions);
 assert.equal(U,g.getAttribute('walkUVLab'));assert.equal(W,g.getAttribute('walkRoleLab'));
 assert.equal(g.index,null);assert.equal(S.count,P.count);
 const [a,b]=m.userData.sourceStationIntervalM;
 assert.equal(m.userData.topTriangles,full.clips[i].capTriangles);
 let start=Math.min(...S.array),end=Math.max(...S.array);
 assert(Math.abs(start-a)<.00005&&Math.abs(end-b)<.00005);
 assert(m.material.depthTest&&m.material.depthWrite===false&&!m.material.transparent);
 rows.push({i,start,end,vertices:P.count,exactP:full.clips[i].pinPositions});
}
const gt=result.parts[0].geometry;let ds=0;gt.addEventListener('dispose',()=>ds++);
result.dispose();result.dispose();assert(ds===1&&result.group.children.length===0);
let n=0;
assert.equal(model.buildDetachedBroadwayThreeRuns({...at,originalN112At:(x,z)=>++n<165&&land(x,z)},model.BROADWAY_THREE_RUN_SOURCE,model.BROADWAY_THREE_RUN_GROUND),undefined);
assert(n>=165);
const report={scope:'Real existing CPU emitters, no renderer or new asset mount',sourcePin:model.BROADWAY_THREE_RUN_SOURCE,
 groundPin:model.BROADWAY_THREE_RUN_GROUND,physicalRuns:rows,intentionalRoadGaps:true,availableToPlayer:false,
 triangleAttributes:'original typed P for each run unchanged; extra Float32 absolute source chainage verifies start/end within .05mm'};
write(join(out,'THREE-RUNS-AUTHOR.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(report);

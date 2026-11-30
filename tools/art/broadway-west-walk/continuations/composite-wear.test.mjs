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

const api=await import('./composite-wear.ts');
const result=api.buildCompositeBroadwayThreeRuns(at,model.BROADWAY_THREE_RUN_SOURCE,model.BROADWAY_THREE_RUN_GROUND);
assert(result&&!result.mesh.parent&&!result.mesh.userData.installed);
assert.deepEqual(result.mesh.position.toArray(),[ox,0,oz]);
const g=result.mesh.geometry,P=g.getAttribute('position'),S=g.getAttribute('walkSourceStation'),V=g.getAttribute('walkRunBounds');
assert.equal(P.count,396);assert.equal(V.count,P.count);assert.equal(S.count,P.count);assert(!g.index&&g.groups.length===0);
const full=JSON.parse(read(join(out,'BROADWAY-FULL-LITERAL-CPU.json')));
let edge=0;const parts=[];
for(const [i,r]of full.clips.entries()){
 const rawP=Buffer.from(P.array.buffer,P.array.byteOffset+edge*12,12*r.allVertices);
 assert.equal(H(rawP),r.pinPositions);
 const x=V.getX(edge),y=V.getY(edge);assert(y>x&&Math.abs(y-x-r.retainedLengthM)<.00006);
 for(let j=edge;j<edge+r.allVertices;j++){
  assert.equal(V.getX(j),x);assert.equal(V.getY(j),y);
  assert(S.getX(j)>=x&&S.getX(j)<=y);
 }
 parts.push({run:i,vertexCount:r.allVertices,pinPositions:H(rawP),originalSideGapKept:true});
 edge+=r.allVertices;
}
const old=T.ShaderLib.standard;
const candidate=api.attachBroadwayThreeRunFinish(old.vertexShader,old.fragmentShader);assert(candidate);
assert.match(candidate.vertexShader,/bwyMultiRunStation=walkSourceStation/);
assert.match(candidate.fragmentShader,/smoothstep\(0.0,4.0,bwyMultiRunStation-bwyMultiRunSpan.x\)/);
assert.doesNotMatch(candidate.fragmentShader,/patch=/);
assert.equal(api.attachBroadwayThreeRunFinish(candidate.vertexShader,candidate.fragmentShader),undefined);
assert.equal(api.attachBroadwayThreeRunFinish(old.vertexShader,old.fragmentShader.replace('#include <color_fragment>','')),undefined);
assert(result.mesh.material.depthTest&&!result.mesh.material.depthWrite&&!result.mesh.material.transparent);
let d=0;g.addEventListener('dispose',()=>d++);result.dispose();result.dispose();assert.equal(d,1);
const report={scope:'Detached compositor and shader-source experiment only; never mounted or rendered here',
 sourcePin:model.BROADWAY_THREE_RUN_SOURCE,modelGradePin:model.BROADWAY_THREE_RUN_GROUND,
 allPositionsSHA:H(Buffer.from(P.array.buffer)),countsPerRun:parts,nonindexedVertices:396,expectedAdditionalDraws:1,unchangedStockGeometry:true,
 mixedTextureSample:'continuous global station inside each physical run, independent color-only terminal margin for each'};
write(join(out,'COMPOSITE-AUTHOR.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report);

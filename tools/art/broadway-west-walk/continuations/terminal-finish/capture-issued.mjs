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
const [WOW,DEM,COVER,COAST,HARBOUR]=await Promise.all(
 ['render/world','sim/terrain','sim/cover','sim/coastal-terrain','sim/harbour-cover'].map(I));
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
const region=(x,z)=>{
 const [s,t]=te.uv(x,z);
 return W.byId.get(Math.floor(s*COAST.WORLD_COLS)+'-'+Math.floor(t*COAST.WORLD_ROWS));
};
const floor=(x,z)=>W.visualGroundHeight(x,z);
const land=(x,z)=>{
 const p=region(x,z);
 return !!p&&p.lod===112&&!p.relief&&cov.distance(te,x,z)>=10&&Number.isFinite(floor(x,z));
};
const {BROADWAY_THREE_RUN_SOURCE:road,BROADWAY_THREE_RUN_GROUND:ground}=await import(pathToFileURL(join(repo,'tools/art/broadway-west-walk/continuations/three-runs.ts')).href);
assert.equal(H(pRaw),road);
const {stationShape,buildBroadwayTerminalContact:build}=await import(pathToFileURL(join(repo,'tools/art/broadway-west-walk/continuations/terminal-contact/terminal-contact.ts')).href);
const proof=JSON.parse(read(join(out,'BROADWAY-FULL-LITERAL-CPU.json')));
assert.equal(proof.authority,road);
const at={terrain:te,validSource:()=>true,originalN112At:land,visualOriginalY:floor};
assert.equal(build(at,'wrong',ground),undefined);
assert.equal(build(at,road,'wrong'),undefined);
assert.equal(build({...at,validSource:()=>false},road,ground),undefined);
let n=0; assert.equal(build({...at,originalN112At:(...p)=>++n<160&&land(...p)},road,ground),undefined); assert(n>=160);
assert.equal(stationShape(2,1000),undefined);
const study=build(at,road,ground);assert(study);
const again=build(at,road,ground);assert(again);
assert.deepEqual(study.group.position.toArray(),[ox,0,oz]);
assert.equal(study.group.parent,null);assert.equal(study.meshes.length,3);
const report=[];
for(const [i,m] of study.meshes.entries()){
 const g=m.geometry,p=g.getAttribute('position'),u=g.getAttribute('uv'),c=g.getAttribute('color'),k=g.getAttribute('contactRole');
 const [s,e]=m.userData.sourceStations;
 const x=a[i],y=a[i+1],len=Math.hypot(x.x-y.x,x.z-y.z),dx=(y.x-x.x)/len,dz=(y.z-x.z)/len;
 const before=proof.clips[i];
 const planRun=plan.perOriginalChord[i];
 assert.deepEqual([[s,e]],planRun.strictOriginalOwnersIntervalsM);
 assert(Math.abs(e-s-before.retainedLengthM)<1e-7);
 const count=m.userData.capVertices; assert(count>=before.capTriangles*3&&count<p.count&&count%3===0);
 const Hattr=(g,k)=>H(Buffer.from(g.getAttribute(k).array.buffer));
 const keys=['position','uv','normal','contactRole','color'];
 const digests=Object.fromEntries(keys.map(k=>[k,Hattr(g,k)]));
 assert.deepEqual(digests,Object.fromEntries(keys.map(k=>[k,Hattr(again.meshes[i].geometry,k)])));
 let min=Infinity,max=-Infinity,maxWidth=0,maxFacetError=0,maxSlope=0,capArea=0;
 for(let j=0;j<p.count;j++){
  const X=ox+p.getX(j),Z=oz+p.getZ(j),atStation=u.getY(j);
  const y=p.getY(j)-floor(X,Z),width=Math.abs(-(X-x.x)*dz+(Z-x.z)*dx);
  const exact=planRun.fullOriginalM[0]+(X-x.x)*dx+(Z-x.z)*dz;
  assert(Number.isFinite(width)&&width<=.67502&&atStation>=s-.00005&&atStation<=e+.00005);
  assert(exact>=s-.00002&&exact<=e+.00002&&Math.abs(exact-atStation)<.00004);
  assert.equal(k.getX(j),j<count?0:1);
  assert(c.getX(j)>0&&c.getY(j)>0&&c.getZ(j)>0);
  if(j<count){min=Math.min(min,y);max=Math.max(max,y);maxWidth=Math.max(maxWidth,width);assert(y>=.01798&&y<=.08202);}
  else assert(y>=-.02502&&y<=.08202);
 }
 for(let j=0;j<count;j+=3){
  const a=[j,j+1,j+2].map(k=>[p.getX(k),p.getY(k),p.getZ(k)]);
  const projected=((a[1][2]-a[0][2])*(a[2][0]-a[0][0])-(a[1][0]-a[0][0])*(a[2][2]-a[0][2]))/2;
  assert(projected>0);capArea+=projected;
  const at=(x,z)=>floor(ox+x,oz+z);
  const groundAt=a.map(([x,_,z])=>at(x,z));
  for(const weights of [[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3]]){
   const v=a[0].map((_,axis)=>a.reduce((sum,u,k)=>sum+weights[k]*u[axis],0));
   const expected=groundAt.reduce((s,y,i)=>s+y*weights[i],0);
   maxFacetError=Math.max(maxFacetError,Math.abs(at(v[0],v[2])-expected));
  }
  for(const [a0,b0] of [[0,1],[1,2],[2,0]]){
   const A=a[a0],B=a[b0],length=Math.hypot(A[0]-B[0],A[2]-B[2]);
   if(length>1e-3)maxSlope=Math.max(maxSlope,Math.abs((A[1]-groundAt[a0])-(B[1]-groundAt[b0]))/length);
  }
 }
 assert(capArea<before.capAreaM2&&capArea>before.capAreaM2-3);
 assert(maxFacetError<.00002&&maxSlope<.085&&maxWidth>.67498);
 assert(m.material.side===T.FrontSide&&m.material.depthWrite===false&&!m.material.transparent&&m.parent===study.group);
 report.push({run:i+1,capAreaM2:capArea,vertices:p.count,capTriangles:count/3,maxFacetErrorM:maxFacetError,
   maxAdditionalSlope:maxSlope,minCapLiftM:min,maxCapLiftM:max,stationRangeM:[s,e],digests});
}
const dst=process.argv[4];
assert(dst,'use an isolated output folder');
for(const [i,m]of study.meshes.entries()){
 for(const k of ['position','normal','uv','color','contactRole']){
  const a=m.geometry.getAttribute(k);
  write(join(dst,'run-'+i+'.'+k+'.f32'),Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength),{flag:'wx'});
 }
 // Read the exact original receiver at the issued Float32 local position.
 const p=m.geometry.getAttribute('position'), b=Buffer.alloc(p.count*8);
 for(let j=0;j<p.count;j++)b.writeDoubleLE(floor(ox+p.getX(j),oz+p.getZ(j)),j*8);
 write(join(dst,'run-'+i+'.floor.f64'),b,{flag:'wx'});
}
const conf={originalGroup:study.group.position.toArray(),set:study.meshes.map((m,i)=>({
 name:m.name,vertices:m.geometry.attributes.position.count,capVertices:m.userData.capVertices,
 stationRange:m.userData.sourceStations,laneNames:Object.keys(m.geometry.attributes).sort(),laneDigests:report[i].digests,
 initialLaneVersions:Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,a])=>[k,a.version])),
 color:m.material.color.toArray(),cpuProofOnly:true})), terrain:landDesc.sha256, source:road, grade:ground};
write(join(dst,'ISSUED.json'),JSON.stringify(conf,null,2)+'\n',{flag:'wx'});
const src=study.meshes[0].geometry;let disposals=0;src.addEventListener('dispose',()=>disposals++);
study.dispose();study.dispose();assert(disposals===1&&study.group.children.length===0);again.dispose();
console.log(JSON.stringify({state:'detached CPU-only model; no ramp or crossing asserted',planHash:H(pRaw),reports:report},null,2));

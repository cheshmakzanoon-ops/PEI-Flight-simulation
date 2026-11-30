import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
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
const nativeRoot=process.argv[4];
const actualReceipt=read(join(nativeRoot,'receipt.json'));
 assert.equal(H(actualReceipt),'495ca5363c45701ce672e5ceff5892652add8b8bed8021a1ada46938004b5436');
const ref=JSON.parse(actualReceipt);
const sheet=ref.nativeCuts['190'];
function asset(s,k){
 const e=s.assets.find(x=>x.file===k);assert(e);
 const b=read(join(nativeRoot,e.output));
 if(e.archiveEncoding==='gzip')assert.equal(H(b),e.archiveSHA256);
 const q=e.archiveEncoding==='gzip'?inflate(b):b;
 assert.equal(H(q),e.sha256);return {b:q,h:e.sha256};
}
const oldFloor=sheet.nativeOwners.find(q=>q.owner==='ground:10-12'), native=W.byId.get('10-12');
assert(oldFloor&&native?.fine&&native.lod===112&&!native.relief);
const live=native.fine;live.updateMatrixWorld(true);
for(const b of oldFloor.binds){
 const a=b.key==='index'?live.geometry.index:live.geometry.getAttribute(b.key);assert(a);
 const raw=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
 assert.equal(H(raw),asset(sheet,b.file).h);
}
assert.deepEqual(live.matrixWorld.elements.map(Math.fround),sheet.nativePV.M);
const source=sheet.nativeOwners.find(x=>x.owner==='aeb:q032122'),cpu=sheet.cpuCoowners.find(x=>x.owner==='aeb:q032122');
const original=asset(sheet,source.binds.find(x=>x.key==='position').file);
assert.equal(original.h,'c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf');
const verify=asset(sheet,cpu.p);assert.equal(verify.h,original.h);assert.equal(cpu.P.count,28686);
const pp=new Float32Array(Uint8Array.from(original.b).buffer);
const M=new T.Matrix4().fromArray(cpu.M),idx=15333,last=15417;
let allEarlyExact=true;
for(const k of ['235','330']){
 const z=ref.nativeCuts[k],pre=z.nativeOwners.find(x=>x.owner==='aeb:q032122');
 const body=asset(z,pre.binds.find(x=>x.key==='position').file);
 if(body.h!==original.h)allEarlyExact=false;
}
assert(allEarlyExact);
const V=i=>new T.Vector3().fromArray(pp,i*3).applyMatrix4(M);
const q0=V(idx),q1=V(idx+59);
assert(land(q0.x,q0.z)&&land(q1.x,q1.z));
const contour=[],doorChart=[];
for(let side=0;side<10;side++){
 const i=idx+6*side,base=V(i),top=V(i+1),roof=V(i+2),end=V(i+5);
 assert.equal(base.x,top.x);assert.equal(base.z,top.z);
 assert.equal(end.x,roof.x);assert.equal(end.z,roof.z);
 const n=new T.Vector3().subVectors(top,base).cross(new T.Vector3().subVectors(roof,base)).normalize();
 assert(n.y===0);
 const strip=[];
 for(const d of [0,.25,.50,1,1.5,2,3,4]){
  let low=Infinity,high=-Infinity,covered=0;
  for(let j=0;j<=32;j++){
   const q=base.clone().lerp(end,j/32);
   const x=q.clone().addScaledVector(n,d);
   if(!land(x.x,x.z))continue;
   const z=x.y-floor(x.x,x.z);
   if(side===8&&d===0)doorChart.push({u:j/32,fromNativeWallStartM:j/32*Math.hypot(base.x-end.x,base.z-end.z),x:x.x,z:x.z,
     toeM:x.y,visualGroundM:x.y-z,proposedSillOffsetFor12cmAboveVirtualFloor:.12-z});
   low=Math.min(low,z);high=Math.max(high,z);covered++;
  }
  strip.push({d,contacts:covered,minToeMinusFloorM:covered>0?low:null,maxToeMinusFloorM:covered>0?high:null});
 }
 contour.push({side,length:base.distanceTo(end),outward:[n.x,n.z],toe:strip});
}
assert.equal(contour.length,10);
assert.equal(last-idx,84);
console.log(JSON.stringify({scope:'q032122/236 original virtual building toe versus original regular virtual floor; no contact/install/survey or doorway authorized',
 actualStockLane:original.h,allThreeActualArchivedAEBPositionLanesIdentical:allEarlyExact,shellOldSpan:[idx,last],nativeFloorSourceSameP_UV_E_AndF32World:true,doorChart,contour},null,2));

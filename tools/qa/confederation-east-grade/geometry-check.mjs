import * as T from 'three';import assert from 'node:assert/strict';import {readFileSync,writeFileSync}from'node:fs';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';
import{addConfederationBridge}from './src/render/confederation.ts';const addOld=(scene)=>addConfederationBridge(scene,'legacy');import{BRIDGE_LENGTH as L,BRIDGE_SUPPORTS as supports,BRIDGE_DECK_CONTROLS as ctl,visualBridgeAt as bridgeAt,bridgeGirderDepth}from'./src/sim/confederation.ts';import{bridgeAt as atOld}from'./src/sim/confederation.ts';
import{EAST_VISUAL_GRADE as bound}from'./src/sim/bridge-east-profile.ts';import{Terrain}from'./src/sim/terrain.ts';import{Cover}from'./src/sim/cover.ts';
const J=p=>JSON.parse(readFileSync(p));const hash=b=>createHash('sha256').update(b).digest('hex');const result={scope:'actual native Three r187 BufferGeometry/InstancedMesh, original camera shader retained; not operational',arrays:[],supports:[],raycasts:[],sourceScores:{},coast:[]},old=addOld(new T.Scene()),neo=addConfederationBridge(new T.Scene());old.updateMatrixWorld(true);neo.updateMatrixWorld(true);
assert.equal(old.children.length,8);assert.equal(neo.children.length,8);const n=Math.ceil(L/22),stations=[...new Set([...Array.from({length:n+1},(_,i)=>i*L/n),...supports.map(p=>p.station),ctl.crest])].sort((a,b)=>a-b);const paint=[];for(let s=8;s<L-8;s+=19)paint.push(s);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),mesh=(k,g,r,w=0)=>{let p=bridgeAt(L+r);ray.set(new T.Vector3(p.x-p.dz*w,150,p.z+p.dx*w),down);return ray.intersectObject(g.children[k],false)[0]?.point.y};
const intervals=[...stations.slice(1).map((s,i)=>[stations[i]-L,s-L]),...paint.map(s=>[s-L,s+8-L])];const span=k=>intervals.filter(([s,t])=>s<k&&t>k);assert.equal(Math.max(...span(bound.westEdge).map(q=>q[1])),bound.westNative);assert.equal(Math.min(...span(bound.shoreCrossing).map(q=>q[0])),bound.eastNative);
let overallChanged=0,faceY=0,totalTriangles=0,biggestDrop=0;const A=old.children,B=neo.children;
for(let j=0;j<8;j++){
 let x=A[j],y=B[j];assert.equal(x.visible,y.visible);assert.equal(x.type,y.type);assert.equal(x.material.customProgramCacheKey(),y.material.customProgramCacheKey());assert.deepEqual(Object.keys(x.geometry.attributes),Object.keys(y.geometry.attributes));assert.equal(x.geometry.index?.count,y.geometry.index?.count);
 if(x.geometry.index)assert.deepEqual(x.geometry.index.array,y.geometry.index.array);
 const attrs=Object.keys(x.geometry.attributes);let delta=0,changedTris=0,exterior=0,changedNormals=0;const exactAttrs={};
 for(let name of attrs){const a=x.geometry.getAttribute(name),b=y.geometry.getAttribute(name);const key=hash(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)),k2=hash(Buffer.from(b.array.buffer,b.array.byteOffset,b.array.byteLength));assert.equal(a.count,b.count);exactAttrs[name]={old:key,new:k2};
 if(name!=='position'&&name!=='normal'||j>=4){assert.equal(k2,key);continue;}const per=j===1?60:6; // two sides × five cap/girder quads
 const m=a.array,q=b.array;for(let z=0;z<a.count;z+=3){let c=false,dx=false;for(let h=0;h<9;h++){if(m[z*3+h]!==q[z*3+h]){c=true;if(name==='position'){if(h%3!==1)dx=true;else{faceY++;biggestDrop=Math.max(biggestDrop,Math.abs(q[z*3+h]-m[z*3+h]));}}}}
  assert.equal(dx,false,'do not move native rail/road plan');if(!c)continue;const idx=Math.floor(z/per),s=(j===3?paint[idx]:stations[idx])-L,t=(j===3?paint[idx]+8:stations[idx+1])-L;
  if(s<bound.westEdge||t>bound.shoreCrossing)exterior++;if(name==='position'){changedTris++;delta++;}else changedNormals++;
 }}
 assert.equal(exterior,0,'old or new normal/face cannot change beyond allowed existing source area');result.arrays.push({child:j,positionTrisChanged:changedTris,normalTrisChanged:changedNormals,actualTriangles:(x.geometry.index?.count??x.geometry.getAttribute('position').count)/3,attrs:exactAttrs,changedExterior:exterior});overallChanged+=delta;totalTriangles+=result.arrays.at(-1).actualTriangles;
 if(j<4)continue;const oldMat=new T.Matrix4(),newMat=new T.Matrix4(),roster=supports.filter(s=>s.section===(j<6?'main':'approach'));assert.equal(roster.length,x.count);const val=(matrix,k)=>new T.Vector3(0,k,0).applyMatrix4(matrix);let changeCount=0;
 for(let i=0;i<x.count;i++){
  x.getMatrixAt(i,oldMat);y.getMatrixAt(i,newMat);const orig=oldMat.elements,next=newMat.elements;const s=roster[i].station,rs=s-L;
  const extension=roster[i].id==='P1'?.348725:roster[i].id==='P2'?.050913:0;const changed=orig.some((v,i)=>v!==next[i]);if(!changed)continue;assert.ok((j===4||j===6)&&rs>bound.westEdge&&rs<bound.shoreCrossing);for(let k=0;k<16;k++)if(k!==5&&k!==13)assert.equal(orig[k],next[k]);
  const oldFoot=val(oldMat,-.5),newFoot=val(newMat,-.5),top=val(newMat,.5),p=bridgeAt(s),under=mesh(2,neo,rs);assert.ok(oldFoot.distanceTo(newFoot)<.00001&&Math.abs(top.y-(p.y-bridgeGirderDepth(s)+.35+extension))<.00001&&Math.abs(top.y-under-.35-extension)<.001);
  assert.ok(next[5]>0);result.supports.push({id:roster[i].id,r:rs,priorFootY:oldFoot.y,newFootY:newFoot.y,oldTopY:val(oldMat,.5).y,newTopY:top.y,positiveOverlap:top.y-under});changeCount++;
 }
 result.arrays[j].changedInstances=changeCount;
}
const nums=(v)=>v.slice().sort((x,y)=>x-y);const pc=(v,p)=>{let q=nums(v),u=(q.length-1)*p/100,i=Math.floor(u),f=u-i;return q[i]*(1-f)+q[Math.ceil(u)]*f;};const deltaProfile=[];
for(let r=-2230;r<0;r+=2){
  const p=bridgeAt(L+r),prior=atOld(L+r),s=mesh(0,neo,r),o=mesh(0,old,r);assert.ok(Number.isFinite(s)&&Number.isFinite(o),r);
  deltaProfile.push({r,old:o,new:s,analytic:p.y});if(r<=bound.westEdge||r>=bound.shoreCrossing)assert.equal(o,s);
}
const portable=JSON.parse(gunzipSync(readFileSync('tools/qa/confederation-east-grade/observed-centres.json.gz')).toString());
for(let [name,rr]of[['oldBlind',portable.spatial],['fresh',portable.buffer]]){const rows=rr.map(([r,z])=>[r,z,mesh(0,old,r),mesh(0,neo,r)]);const report={};
 for(const [part,lo,hi]of[['core',-1700,-300],['unseenWest',-1700,-920],['shoreJoin',bound.eastNative-120,bound.eastNative],['nearShore',-400,-80],['full',-2150,bound.shoreCrossing],['originalEnd',-80,0]]){
  const sel=rows.filter(([r])=>r>=lo&&r<=hi),before=sel.map(q=>Math.abs(q[1]-q[2])),after=sel.map(q=>Math.abs(q[1]-q[3])),group=[...new Set(sel.map(q=>Math.floor((q[0]+2250)/50)))],reduction=1-pc(group.map(k=>pc(after.filter((_,i)=>Math.floor((sel[i][0]+2250)/50)===k),50)),90)/Math.max(1e-11,pc(group.map(k=>pc(before.filter((_,i)=>Math.floor((sel[i][0]+2250)/50)===k),50)),90));
  report[part]={cells:sel.length,count50m:group.length,before:[50,90,95,100].map(p=>pc(before,p)),after:[50,90,95,100].map(p=>pc(after,p)),maxWorse:Math.max(...after.map((v,i)=>v-before[i])),reduction};if(part==='core')assert.ok(report[part].after[1]<.4&&reduction>.7);if(part==='nearShore')assert.ok(report[part].maxWorse<=.15);
 }
 result.sourceScores[name]=report;
}
for(let s of supports.filter(p=>p.station-L>=-2230)){
 let r=s.station-L,p=bridgeAt(s.station),road=mesh(0,neo,r),topL=mesh(1,neo,r,-5.53),topR=mesh(1,neo,r,5.53),under=mesh(2,neo,r);assert.ok(Math.abs(p.y-road)<.004);assert.ok(Math.abs(topL-road-1.1)<.005&&Math.abs(topR-road-1.1)<.005);assert.ok(Math.abs(under+bridgeGirderDepth(s.station)-road)<.005);result.raycasts.push({id:s.id,road:road,leftCapLessRoad:topL-road,rightCapLessRoad:topR-road,undersideLessRoad:under-road});
}
const ht=J('public/world/terrain.json'),spec=J('public/world/cover.json'),h=gunzipSync(readFileSync('public/world/'+ht.file)),c=gunzipSync(readFileSync('public/world/cover.bin.gz'));assert.equal(hash(h),ht.sha256);const terrain=new Terrain(ht,new Int16Array(h.buffer,h.byteOffset,h.length/2)),cover=new Cover(spec.width,spec.height,new Uint8Array(c.buffer,c.byteOffset,c.length));
for(let r of [-400,-250,-200,-180,-145,-100,-80,-50,-10,-1,0]){let p=bridgeAt(L+r),signed=cover.distance(terrain,p.x,p.z);result.coast.push({r,landSignedM:signed,stockY:atOld(L+r).y,displayRoadY:mesh(0,neo,r)??null,terrainContactY:terrain.contactHeight(p.x,p.z,signed>=0),meshBase:terrain.meshElevation(p.x,p.z)});}
result.totalPosTrianglesChanged=overallChanged;result.affectedPositionComponents=faceY;result.maxYShiftM=biggestDrop;result.maxNativeVsAnalyticM=Math.max(...deltaProfile.map(x=>Math.abs(x.new-x.analytic)));result.protectedLimits=[bound.westEdge,bound.shoreCrossing];result.nonFootprintAttributeMutation=0;result.noGrossNewDraws=A.length===B.length;
writeFileSync('../native-mesh.json',JSON.stringify(result,null,1)+'\n');console.log('scope',overallChanged,biggestDrop,result.maxNativeVsAnalyticM,'support',result.supports.map(s=>s.id),result.sourceScores.fresh.core,result.coast);

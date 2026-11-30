/** Deterministic choice from old stock-only physically established Cornwall footprints. No renderer. */
import assert from'node:assert/strict';
import{readFileSync as read}from'node:fs';
import{createHash}from'node:crypto';
import{gunzipSync as unzip}from'node:zlib';
import{join,resolve}from'node:path';
import{pathToFileURL}from'node:url';
import * as T from'three';
const [c,w,s]=process.argv.slice(2);
assert.equal(T.REVISION,'187');
const H=b=>createHash('sha256').update(b).digest('hex'),J=p=>JSON.parse(read(p));
const L=J('GEOPRELOCK.json');
const W=join(c,'public/world'),P=p=>join(W,p);
const {Terrain}=await import(pathToFileURL(join(c,'src/sim/terrain.ts')));
const {Cover}=await import(pathToFileURL(join(c,'src/sim/cover.ts')));
const {project,geographic}=await import(pathToFileURL(join(c,'src/sim/geo.ts')));
const {runwayAt,SITES}=await import(pathToFileURL(join(c,'src/sim/places.ts')));
const {spawn,step,neutral,FIXED_STEP}=await import(pathToFileURL(join(c,'src/sim/flight.ts')));
const {observerView}=await import(pathToFileURL(join(c,'src/sim/observer-view.ts')));
const binds={
 'src/sim/flight.ts':'fa0dd1e10f7fc567e70887f7543258aacbaa76ba29c49f1bf528954fc952ac87',
 'src/sim/observer-view.ts':'0dc680a61a5e3d06aa4f51f2ab3cee35e005fd7ce105cd7babce0869714b0e55',
 'src/render/world.ts':'cb3e45fedddd45a71d28c127cb9de0418f5a056c687d5950eacc91f608b46371',
 'src/sim/terrain.ts':'28e7d7bb77b24a5a6eff45ec6aec60767142a854118ada4e385a1c5957d3393f',
 'src/main.ts':'704df495e2130ad97360fea7dcc28a8d99de889334008f5099a5e6a83fc6cdf6'};
for(const [k,h]of Object.entries(binds))assert.equal(H(read(join(c,k))),h,k);
const spec=J(P('terrain.json')),cm=J(P('cover.json')),dg=unzip(read(P(spec.file))),cv=unzip(read(P(cm.file)));
assert.equal(H(dg),spec.sha256);assert.equal(H(cv),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const asBuf=x=>Uint8Array.from(x).buffer;
const tr=new Terrain(spec,new Int16Array(asBuf(dg)));
const cover=new Cover(cm.width,cm.height,new Uint8Array(asBuf(cv)));
const solid=(x,z)=>{const scalar=cover.distance(tr,x,z),land=scalar>=0;return {height:tr.contactHeight(x,z,land),land,runway:!!runwayAt(x,z),scalar}};
const atlas=J(P('buildings/index.json')),all=read(P('buildings/'+atlas.file));assert.equal(H(all),atlas.sha256);
assert.equal(atlas.sha256,'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557');
const m=atlas.tiles.find(p=>p.id===L.tile);assert(m);
const gz=all.subarray(m.offset,m.offset+m.bytes);
assert.equal(H(gz),m.sha256);
const f=JSON.parse(unzip(gz)).features;assert.equal(f.length,m.count);
const G=J(join(w,'clip-source-report.json.faces.json')),Stats=J(join(w,'roof-holdout.json'));
const {HOME_FORMS}=await import(pathToFileURL(join(c,'src/render/home-envelopes.generated.ts')));
const {FARM_PROFILES}=await import(pathToFileURL(join(c,'src/render/farm-shells.generated.ts')));
const {NEUTRAL_ROWS}=await import(pathToFileURL(join(c,'src/render/neutral-roofs.generated.ts')));
const F=J(join(c,'src/sim/fitted-roofs.json'));
const active=[
 ...[HOME_FORMS,FARM_PROFILES,NEUTRAL_ROWS].flatMap(k=>(k[m.id]??[]).map(v=>v[0])),
 ...f.flatMap((j,i)=>F.roofs.some(x=>x.tile===m.id&&x.vertices===j.footprint.length&&String(x.firstLonLat)===String(j.footprint[0]))?[i]:[])];
function geom(row){
 const X=[];const p=row.P;
 for(let j=0;j<p.length;j+=9){
  const a=p.slice(j,j+3),b=p.slice(j+3,j+6),d=p.slice(j+6,j+9);
  const yz=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]);
  if(Math.abs(yz)<=.002)continue;
  const k=row.M.slice(12,15);
  X.push([a,b,d].map(u=>u.map((v,i)=>v+k[i])));
 }
 return X;
}
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const collect=L.ids.map(id=>{
 assert(!active.includes(id),'Roof is already active: '+id);
 const a=G.find(v=>v.i===id&&v.tile===L.tile);const b=Stats.find(v=>v.i===id&&v.tile===L.tile);
 assert(a&&b&&JSON.stringify(b.footprint)===JSON.stringify(f[id].footprint));
 const R=b.footprint.map(p=>project(...p));
 const centroid=R.reduce((p,k)=>[p[0]+k.x/R.length,p[1]+k.z/R.length],[0,0]);
 return {id,center:centroid,old:geom(a.old),refit:geom(a.next),groundY:b.expectedDatum,rawRoofPlan:f[id].footprint,
  oldP90:b.oldP90,fitP90:b.p90,oldFullRows:a.old.P.length/3,refitRows:a.next.P.length/3,surveyHash:b.surveyHash,held:b.points.length};
});
assert(collect.every(q=>q.old.length>=2&&q.refit.length>=4));
const Cx=collect[0].center,Cy=collect[2].center;
const yaw0=(Math.atan2(Cy[0]-Cx[0],Cx[1]-Cy[1])*180/Math.PI+360)%360;
const Yceil=Math.max(...collect.flatMap(q=>q.old.flat().map(v=>v[1])));
const view=(C,F,aim,e,delta,snap)=>{
 const v=observerView(F,C.aspect);e.set(...v.eye);
 e.y=Math.max(e.y,solid(e.x,e.z).height+.58);
 const tar=vec(...v.target);
 if(snap){C.position.copy(e);aim.copy(tar);}else{C.position.lerp(e,1-Math.exp(-delta*7));aim.lerp(tar,1-Math.exp(-delta*10));}
 C.lookAt(aim);C.updateMatrixWorld();
};
function proj(C,old){
 let area=0,lo=[Infinity,Infinity],hi=[-Infinity,-Infinity],range=0;
 for(const [a,b,c] of old){
  const src=[a,b,c],q=[];
  for(const p of src){
   const d=vec(...p).applyMatrix4(C.matrixWorldInverse);
   if(d.z>=-.08)return {visible:false,why:'cross-or-behind'};
   const v=d.applyMatrix4(C.projectionMatrix);
   q.push([(v.x+1)*600,(1-v.y)*380]);range=Math.max(range,C.position.distanceTo(vec(...p)));
  }
  area+=Math.abs((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]))*.5;
  for(const p of q)for(let i=0;i<2;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
 }
 const visible=lo.every(v=>v>=12)&&hi.every((v,i)=>v<=[1188,748][i]);
 return {visible,area,lo,hi,width:hi[0]-lo[0],height:hi[1]-lo[1],left:(lo[0]+hi[0])*.5<600,maxRange:range};
}
function draft(yaw,back,right,height){
 const h=yaw*Math.PI/180,dx=Math.sin(h),dz=-Math.cos(h);
 const world=[Cx[0]-back*dx+Math.cos(h)*right,Cx[1]-back*dz+Math.sin(h)*right];
 return {id:'cornwall-neighbourhood-low-study',name:'Cornwall · neighbourhood pass (virtual study)',
  region:'Queens County',...geographic(...world),heading:yaw,height,
  note:'Virtual scenery study only. Start above open land northeast of Cornwall and follow neutral virtual flight past the roofs on the left.'};
}
function run(d,hz,allFrames,steps=0){
 const f=spawn(d,solid),x=f.x,z=f.z, C=new T.PerspectiveCamera(53,1200/760,.08,350000),aim=vec(0,0,0),e=vec(0,0,0);
 let acc=0,j=0,mn=Infinity,lowField=Infinity,last=0,priorT=0,mR=Infinity;
 let V=0,A=0;const checkpoints=[],event=[],path=[];
 const dt=1/hz;
 for(let n=1;n<47*hz;n++){
  acc+=dt;
  while(acc+1e-12>=FIXED_STEP){
   step(f,neutral,solid,FIXED_STEP);acc-=FIXED_STEP;
   const p=solid(f.x,f.z);if(!p.land||p.runway||f.status!=='flying')return;
   lowField=Math.min(lowField,p.scalar);mn=Math.min(mn,f.y-p.height);mR=Math.min(mR,f.y-Yceil);
  }
  const travel=Math.hypot(f.x-x,f.z-z);
  let snap=false;
  if(A<3&&travel>=[5,13,23][A]&&travel>last){
   V=++A;event.push({view:['Chase','Cockpit','Wide chase','Scenery'][A],travel,time:f.time});snap=true;
  }
  if(V===3)view(C,f,aim,e,dt,snap);
  if(steps||allFrames)if(n%Math.round(hz/10)===0)path.push([travel,f.time,f.x,f.y,f.z, mn,lowField]);
  if(j<L.fixedCutsM.length&&travel>=L.fixedCutsM[j][0]){
   assert(V===3);
   if(travel>=L.fixedCutsM[j][1]||!(priorT<f.time)||last>=L.fixedCutsM[j][0])return;
   const original=collect.map(k=>proj(C,k.old)),candidate=collect.map(k=>proj(C,k.refit));
   if(!original.slice(0,2).every(q=>q.visible&&q.area>90&&q.width>19)||!original.every(q=>q.visible)||
      original.filter(x=>x.left).length<2)return;
   checkpoints.push({window:L.fixedCutsM[j],travel,priorTravel:last,t:f.time,priorT,neutral:f.status==='flying',
    xyzh:[f.x,f.y,f.z,f.heading],agl:f.y-solid(f.x,f.z).height,eye:C.position.toArray(),
    state:{pitch:f.pitch,bank:f.bank,heading:f.heading,speed:f.speed,gamma:f.gamma,throttle:f.throttle},
    P:C.projectionMatrix.toArray(),V:C.matrixWorldInverse.toArray(),old:original,detachedSourceForecast:candidate});j++;
  }
  if(travel>=L.runoutM)break;
  last=travel;priorT=f.time;
 }
 if(mn<L.retainedMinAGLThroughExitM||mR<L.minRootVerticalReserveToTargetRoofM||checkpoints.length!==2||event.length!==3||event[2].travel>=35)return;
 return {hz,spawn:[x,spawn(d,solid).y,z],minimumAGLM:mn,signedMinCoverGDecodedM:lowField,modelVerticalMinAboveHighestOfThreeOriginalRoofsM:mR,
  vTransitionsControllerForecast:event,checkpoints,path:allFrames?path:[]};
}
let best;const rejections={tried:0,nominal:0,allSchedules:0};
for(const back of L.startBackMetres)for(const right of L.geometricRightOffsetsM)
 for(const yaw of L.legalNeutralYawOffsetsDegrees)for(const height of L.heightAboveSpawnExactGroundM){
  rejections.tried++;
  const r=draft(yaw0+yaw,back,right,height),q=run(r,60,false);if(!q)continue;
  rejections.nominal++;const all=[q,...L.cutRafSchedulesHz.filter(i=>i!==60).map(h=>run(r,h,false))];if(all.some(x=>!x))continue;
  rejections.allSchedules++;
  const score=Math.min(...all.flatMap(z=>z.checkpoints.map(t=>{
   const a=t.old.map(k=>k.area).sort((a,b)=>a-b);
   return a[0]*2.5+a[1]*1.5+a[2]*.6;
  })));
  const data={site:r,backM:back,rightM:right,headingOffsetDegrees:yaw,score};
  if(!best||score>best.score+1e-8||(Math.abs(score-best.score)<=1e-8&&Math.abs(yaw)<Math.abs(best.headingOffsetDegrees)))best=data;
 }
assert(best,JSON.stringify(rejections));assert(!SITES.some(s=>s.id===best.site.id));
const r60=run(best.site,60,true);
console.log(JSON.stringify({scope:'No renderer, no assistant inputs, unpublished virtual route. Physically authentic functions, predicted first paints only.',
 prelockSHA256:H(read('GEOPRELOCK.json')),sources:{...binds,atlasIndex:H(read(P('buildings/index.json'))),terrainRaw:H(dg),coverRaw:H(cv),tile:m,
  oldRefitFacesSHA256:H(read(join(w,'clip-source-report.json.faces.json'))),heldFitSHA256:H(read(join(w,'roof-holdout.json')))},
 expectedMountStage:'No. Survey interior holds support roof surface and inherited modeled wall-top closure only, not current measured eave position/perimeter.',
 selection:best,planningSweep:rejections,stockRouteIdBasisYawDeg:yaw0,roles:collect,
 scriptsOnlyNoRenderer:true,runs:L.cutRafSchedulesHz.map(h=>h===60?r60:run(best.site,h,true))},null,2));

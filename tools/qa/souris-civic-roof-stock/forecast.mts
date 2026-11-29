/** CPU camera-envelope scout, not a native frame, appearance, or candidate. */
import {readFileSync as read,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
const [repo,out]=process.argv.slice(2),need=(n:string)=>import(pathToFileURL(repo+'/'+n).href);
const [{Cover},{Terrain},{FIXED_STEP,neutral,spawn,step},{SITES,runwayAt},{project},{PLAN,roofAt}]=await Promise.all([
 need('src/sim/cover.ts'),need('src/sim/terrain.ts'),need('src/sim/flight.ts'),need('src/sim/places.ts'),need('src/sim/geo.ts'),
 need('tools/art/souris-town-hall-study/src/survey.ts')]);
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const raw=(n:string)=>read(repo+'/'+n),j=(n:string)=>JSON.parse(raw(n).toString()),w=(n:string)=>'public/world/'+n;
const meta=j(w('terrain.json')),coverMeta=j(w('cover.json')),h=gunzipSync(raw(w(meta.file))),land=gunzipSync(raw(w(coverMeta.file)));
assert.equal(digest(raw(w(coverMeta.file))),'46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863');
const terrain=new Terrain(meta,new Int16Array(h.buffer,h.byteOffset,h.byteLength/2)),cover=new Cover(coverMeta.width,coverMeta.height,land);
const m=j(w('buildings/index.json')),pack=raw(w('buildings/tiles.pack'));
assert.equal(digest(pack),m.sha256);
const row=m.tiles.find((x:{id:string})=>x.id==='q130331'),signed=pack.subarray(row.offset,row.offset+row.bytes),chunk=gunzipSync(signed);
assert.equal(digest(signed),row.sha256);const features=JSON.parse(chunk.toString()).features,owner=features[72];
assert.equal(owner.footprint.length,6);assert.equal(owner.height,13.82);assert.equal(owner.minHeight,3.08);
const art='tools/art/souris-town-hall-study/proof/';
const q=j(art+'compact-N112-step-patch.json').frame;
const floor=(x:number,z:number)=>{const land=cover.distance(terrain,x,z)>=0;return {height:terrain.contactHeight(x,z,land),land,runway:!!runwayAt(x,z)}};
const site=SITES.find((x:{id:string})=>x.id==='souris-waterfront-pass'),f=spawn(site,floor);
const root=new T.Vector3(f.x,f.y,f.z),air=()=>new T.Vector3(f.x,f.y,f.z);
const ring=owner.footprint.map(([x,z]:number[])=>project(x,z));
const local=ring.map(({x,z}:{x:number;z:number})=>{
 const r=[x-q.front[0],z-q.front[1]];
 return [r[0]*q.U[0]+r[1]*q.U[1],r[0]*q.V[0]+r[1]*q.V[1]];
});
const smallest=Math.min(...ring.map(({x,z}:{x:number;z:number})=>terrain.meshElevation(x,z)));
const seat=terrain.meshElevation(ring.reduce((x:number,v:{x:number})=>x+v.x,0)/6,ring.reduce((z:number,v:{z:number})=>z+v.z,0)/6);
const deck=seat+owner.height; // comparison to modeled legacy base only
const expectedRoof=PLAN.map(([u,v]:[number,number])=>new T.Vector3(q.front[0]+u*q.U[0]+v*q.V[0],roofAt([u,v],false),q.front[1]+u*q.U[1]+v*q.V[1]));
const points=ring.map(({x,z}:{x:number;z:number})=>new T.Vector3(x,deck,z));
const target=points.reduce((s:T.Vector3,v:T.Vector3)=>s.add(v),new T.Vector3()).multiplyScalar(1/6);
function eye(){return air().addScaledVector(new T.Vector3(Math.sin(f.heading),0,-Math.cos(f.heading)),-16.8).add(new T.Vector3(0,4.2,0));}
function aim(){return air().addScaledVector(new T.Vector3(Math.sin(f.heading),0,-Math.cos(f.heading)),7.8).add(new T.Vector3(0,1.18+Math.sin(f.pitch)*4.5,0));}
const c=new T.PerspectiveCamera(53,1080/700,1,350000),a=aim();c.position.copy(eye());
let n=0;const apertures=[];
for(let k=1;k<=90*16;k++){
 step(f,neutral,floor,FIXED_STEP);assert.equal(f.status,'flying');
 c.position.lerp(eye(),1-Math.exp(-FIXED_STEP*7));a.lerp(aim(),1-Math.exp(-FIXED_STEP*10));c.lookAt(a);c.updateMatrixWorld();
 if(k%9)continue;
 const clip=(p:T.Vector3)=>{const t=p.clone().project(c);return[540*(1+t.x),350*(1-t.y),t.z];};
 const g=points.map(clip),center=clip(target),fromStart=Math.hypot(f.x-root.x,f.z-root.z);
 if(g.some((x:number[])=>x[2]>1||x[2]<-1)||g.every((x:number[])=>x[1]>700)||g.every((x:number[])=>x[1]<0))continue;
 const v=expectedRoof.map((p:T.Vector3,i:number)=>Math.hypot(clip(p)[0]-g[i][0],clip(p)[1]-g[i][1]));
 const box=[Math.min(...g.map(x=>x[0])),Math.min(...g.map(x=>x[1])),Math.max(...g.map(x=>x[0])),Math.max(...g.map(x=>x[1]))];
 const pixelArea=Math.abs(g.reduce((s:number,p:number[],i:number)=>{const q=g[(i+1)%g.length];return s+p[0]*q[1]-q[0]*p[1];},0)*.5);
 apertures.push({n:++n,time:+(k*FIXED_STEP).toFixed(2),travel:+fromStart.toFixed(3),eyeDistance:+c.position.distanceTo(target).toFixed(3),
  box:box.map(p=>+p.toFixed(3)),area:+pixelArea.toFixed(1),localCandidateVertexGapPixelsMax:+Math.max(...v).toFixed(1),
  center:center.slice(0,2).map(v=>+v.toFixed(1))});
}
const report={scope:'Only exact-code neutral aircraft and modeled Chase interpolation at 90Hz. No real rendered pixels; original and detached roof represent different qualified surfaces. Must prove current headed owner in compiled stock before any effect or interpretation.',sourceOwner:'q130331/72',tile:row.sha256,legacyProbe:{centreSeat:seat,lowestRing:smallest,modeledDeck:deck},sourcePlanAbsDelta:local.map((r:number[],i:number)=>Math.hypot(r[0]-PLAN[i][0],r[1]-PLAN[i][1])),apertures};
writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({legacy:report.legacyProbe,samePlanGap:report.sourcePlanAbsDelta,max:apertures.sort((x,z)=>z.area-x.area).slice(0,6)}));

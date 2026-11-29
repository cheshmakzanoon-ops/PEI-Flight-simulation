import {readFileSync as read,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
const [repo,out]=process.argv.slice(2),need=(n:string)=>import(pathToFileURL(repo+'/src/'+n).href);
const [{Cover},{Terrain},{FIXED_STEP,neutral,spawn,step},{runwayAt},{geographic},{MONTAGUE_HALL:hall},{emitMontagueHall,HALL_ROLES}]=await Promise.all([
 need('sim/cover.ts'),need('sim/terrain.ts'),need('sim/flight.ts'),need('sim/places.ts'),need('sim/geo.ts'),need('render/montague-hall.generated.ts'),need('render/montague-hall.ts')]);
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const world=(n:string)=>read(repo+'/public/world/'+n),j=(n:string)=>JSON.parse(world(n).toString());
const meta=j('terrain.json'),cm=j('cover.json'),h=gunzipSync(world(meta.file)),land=gunzipSync(world(cm.file));
assert.equal(digest(h),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(digest(land),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const terrain=new Terrain(meta,new Int16Array(h.buffer,h.byteOffset,h.byteLength/2)),cover=new Cover(cm.width,cm.height,land);
const floor=(x:number,z:number)=>{const land=cover.distance(terrain,x,z)>=0;return {height:terrain.contactHeight(x,z,land),land,runway:!!runwayAt(x,z)};};
const [ax,az]=hall.ring[hall.frontEdge],[bx,bz]=hall.ring[0],[ox,oz]=hall.originXZ;
const L=Math.hypot(bx-ax,bz-az),U=[(bx-ax)/L,(bz-az)/L],V=[-U[1],U[0]],base=[ox+ax,oz+az];
const loc=(x:number,z:number)=>[(x-base[0])*U[0]+(z-base[1])*U[1],(x-base[0])*V[0]+(z-base[1])*V[1]];
const at=(u:number,v:number)=>[base[0]+u*U[0]+v*V[0],base[1]+u*U[1]+v*V[1]];
const glass:T.Vector3[][]=[];let band:T.Vector3[]=[];
emitMontagueHall(hall,(x:number,z:number)=>terrain.meshElevation(x,z),(p:{x:number;z:number},y:number,c:unknown,u:number,v:number,r:number)=>{
 if(r!==HALL_ROLES.glass)return;
 band.push(new T.Vector3(p.x,y,p.z));
 if(band.length===3){
  const quality=band.map(p=>loc(p.x,p.z));
  if(quality.every(([u,v])=>u>0&&u<L&&Math.abs(v-.29)<1e-4))glass.push(band);
  band=[];
 }
});
assert(glass.length===6,'exact 3 lower fire-bay opening glass witnesses');
const camera=new T.PerspectiveCamera(53,1080/700,.08,350000),a=new T.Vector3(),pos=new T.Vector3(),forward=new T.Vector3();
function triangle(x:number[][]){return Math.abs(x.reduce((s,c,i)=>{const q=x[(i+1)%x.length];return s+c[0]*q[1]-q[0]*c[1];},0))*.5;}
const arrivals=[];
for(const d of [225,270,315,360,420,480])for(const lateral of [-100,-65,-30,0,30,65,100])for(const height of [44,48,52,56,64])for(const bias of [-2,0,2]){
 const [x,z]=at(L*.5+lateral,-d),[destX,destZ]=at(L*.5,0);
 const h0=Math.atan2(destX-x,z-destZ)*180/Math.PI+bias,heading=(h0+360)%360;
 const site={...geographic(x,z),heading,height,originOnLand:floor(x,z).land};
 const f=spawn({...site,id:'montague-civic-bays-scout',name:'Montague · former fire hall',region:'Kings County',note:'Virtual sightseeing only.'},floor);
 let min=1e99,ok=true;
 function intent(){
  forward.set(Math.sin(f.heading),0,-Math.cos(f.heading));
  pos.set(f.x,f.y,f.z).addScaledVector(forward,-16.8);pos.y=Math.max(pos.y+4.2,floor(pos.x,pos.z).height+.58);
  return new T.Vector3(f.x,f.y+1.18+Math.sin(f.pitch)*4.5,f.z).addScaledVector(forward,7.8);
 }
 const stages=[];a.copy(intent());camera.position.copy(pos);
 for(let i=1;i<=90*15;i++){
  step(f,neutral,floor,FIXED_STEP);if(f.status!=='flying'){ok=false;break;}
  min=Math.min(min,f.y-floor(f.x,f.z).height);
  const target=intent();camera.position.lerp(pos,1-Math.exp(-FIXED_STEP*7));a.lerp(target,1-Math.exp(-FIXED_STEP*10));
  if(i%9)continue;
  camera.lookAt(a);camera.updateMatrixWorld();
  const ob=loc(camera.position.x,camera.position.z);
  if(ob[1]>-70||Math.abs(ob[0]-L*.5)>-.65*ob[1])continue;
  const panes=glass.map(g=>g.map(p=>{const w=p.clone().project(camera);return [540*(1+w.x),350*(1-w.y),w.z];}));
  if(!panes.every(g=>g.every(([x,y,z])=>x>60&&x<1020&&y>70&&y<650&&z>-1&&z<1)))continue;
  const area=panes.reduce((sum,p)=>sum+triangle(p),0),t=i/90;
  if(area<125||t<1.6||t>11)continue;
  stages.push({t,d:Math.hypot(f.x-x,f.z-z),area,ob,agl:f.y-floor(f.x,f.z).height});
 }
 if(ok&&min>=40&&stages.length>=12)arrivals.push({site,min,stages,score:stages.reduce((s,v)=>s+Math.min(420,v.area)/420,0)});
}
arrivals.sort((a,b)=>b.score-a.score);writeFileSync(out,JSON.stringify({meaning:'CPU new north-facing civic-bay line only. Raw projected old bay glass role, no actual obstruction/porch visibility or release claim.',owner:'q103301/232',triangles:glass.length,considered:arrivals.length,top:arrivals.slice(0,16)},null,2)+'\n');
console.log(JSON.stringify({triangles:glass.length,considered:arrivals.length,top:arrivals.slice(0,3).map(({site,min,stages,score})=>({site,min,score,first:stages[0],last:stages.at(-1)}))},null,2));

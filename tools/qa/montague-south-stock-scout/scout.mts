import {readFileSync as read,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
const [repo,out]=process.argv.slice(2);
const need=(n:string)=>import(pathToFileURL(repo+'/'+n).href);
const [{Cover},{Terrain},{FIXED_STEP,neutral,spawn,step},{runwayAt},{geographic},{MONTAGUE_HALL}]=await Promise.all([
 need('src/sim/cover.ts'),need('src/sim/terrain.ts'),need('src/sim/flight.ts'),need('src/sim/places.ts'),need('src/sim/geo.ts'),need('src/render/montague-hall.generated.ts')]);
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const raw=(n:string)=>read(repo+'/public/world/'+n),j=(n:string)=>JSON.parse(raw(n).toString());
const meta=j('terrain.json'),cm=j('cover.json'),h=gunzipSync(raw(meta.file)),land=gunzipSync(raw(cm.file));
const terrain=new Terrain(meta,new Int16Array(h.buffer,h.byteOffset,h.byteLength/2)),cover=new Cover(cm.width,cm.height,land);
const map=j('buildings/index.json'),pack=raw('buildings/tiles.pack');assert.equal(digest(pack),map.sha256);
const tile=map.tiles.find((x:{id:string})=>x.id==='q103301'),signed=pack.subarray(tile.offset,tile.offset+tile.bytes);assert.equal(digest(signed),tile.sha256);
const floor=(x:number,z:number)=>{const land=cover.distance(terrain,x,z)>=0;return {height:terrain.contactHeight(x,z,land),land,runway:!!runwayAt(x,z)};};
const A=[42503.14079182672,37423.3792955028],U=[-.9726734425627674,-.23217746258647648],V=[.23217746258647648,-.9726734425627674];
const lo=3.74,hi=13.6432912637059,down=13.501745913873556,up=16.164745913873556,depth=1.07;
const coord=(u:number,v:number,y:number)=>new T.Vector3(A[0]+u*U[0]+v*V[0],y,A[1]+u*U[1]+v*V[1]);
const ctr=coord((lo+hi)/2,depth,(down+up)/2),hallXZ=[42447.77302997804,37407.40385974863],hall= new T.Vector3(hallXZ[0],terrain.meshElevation(hallXZ[0],hallXZ[1])+5,hallXZ[1]);
const back=[[lo,down],[hi,down],[hi,up],[lo,up]],mouth=back.map(([u,y])=>coord(u,0,y));
const camera=new T.PerspectiveCamera(53,1080/700,1,350000),vec=new T.Vector3(),aim=new T.Vector3(),pos=new T.Vector3();
const clip=(p:T.Vector3)=>{const t=p.clone().project(camera);return[540*(1+t.x),350*(1-t.y),t.z];};
const inFrame=([x,y,z]:number[])=>x>12&&x<1068&&y>20&&y<675&&z>-1&&z<1;
function area(p:number[][]){return Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0))/2;}
const starts=[];
for(const distance of [225,255,285,315,345,375,420,475])for(const lateral of [-20,0,15,30,45,60])for(const height of [45,49,53,57,62])for(const bias of [-3,0,3]){
 const origin=coord((lo+hi)/2+lateral,-distance,0);
 const heading=Math.atan2(-origin.x+ctr.x-13,-ctr.z+origin.z+4)*180/Math.PI+bias;
 const site={id:'montague-heritage-pass',...geographic(origin.x,origin.z),heading,height,name:'Montague · heritage pass',region:'Kings County',note:'Virtual sightseeing only, not an aviation route.'},f=spawn(site,floor);
 let clearance=Infinity,runOK=true;
 const estimate=[];
 function cameraIntent(){vec.set(Math.sin(f.heading),0,-Math.cos(f.heading));pos.set(f.x,f.y,f.z).addScaledVector(vec,-16.8);pos.y=Math.max(pos.y+4.2,floor(pos.x,pos.z).height+.58);}
 function aimIntent(){return new T.Vector3(f.x,f.y+1.18+Math.sin(f.pitch)*4.5,f.z).addScaledVector(vec,7.8);}
 cameraIntent();camera.position.copy(pos);aim.copy(aimIntent());
 for(let i=1;i<=90*15;i++){
  step(f,neutral,floor,FIXED_STEP);
  if(f.status!=='flying'){runOK=false;break;}
  clearance=Math.min(clearance,f.y-floor(f.x,f.z).height);
  cameraIntent();camera.position.lerp(pos,1-Math.exp(-FIXED_STEP*7));aim.lerp(aimIntent(),1-Math.exp(-FIXED_STEP*10));
  if(i%9)continue;
  camera.lookAt(aim);camera.updateMatrixWorld();
  const eye=camera.position,ev=(eye.x-A[0])*V[0]+(eye.z-A[1])*V[1],eu=(eye.x-A[0])*U[0]+(eye.z-A[1])*U[1];
  if(ev>=0)continue;
  const den=(-ev)/(depth-ev);
  const admissible=(l:number,b:number,eyeN:number)=>[(l-(1-den)*eyeN)/den,(b-(1-den)*eyeN)/den];
  const [minU,maxU]=admissible(lo,hi,eu),[minY,maxY]=admissible(down,up,eye.y);
  const l=Math.max(lo,minU),r=Math.min(hi,maxU),b=Math.max(down,minY),t=Math.min(up,maxY);
  if(l>=r||b>=t)continue;
  const poly=[[l,b],[r,b],[r,t],[l,t]].map(([u,y])=>clip(coord(u,depth,y)));
  const house=clip(ctr),oldHall=clip(hall);
  if(!poly.every(inFrame)||!inFrame(oldHall)||!mouth.map(clip).every(inFrame))continue;
  const px=area(poly);
  if(px<45)continue;
  estimate.push({time:i/90,travel:Math.hypot(f.x-origin.x,f.z-origin.z),air:[f.x,f.y,f.z],eye:eye.toArray(),area:px,house,oldHall,clearance});
 }
 if(!runOK||clearance<40||estimate.length<8)continue;
 const viable=estimate.filter(row=>row.time>=3&&row.time<=9&&row.area>=80);if(viable.length<8)continue;
 const peak=viable.reduce((a,b)=>a.area>b.area?a:b);
 const score=viable.reduce((sum,item)=>sum+Math.min(300,item.area)/300,0);
 starts.push({site,distance,lateral,height,bias,clearance,score,peak,viable});
}
starts.sort((a,b)=>b.score-a.score);
writeFileSync(out,JSON.stringify({meaning:'CPU prospective neutral Chase geometry only; no object, roofs, canopy, pixel visibility, or real-world clearance claim.',terrain:digest(raw(meta.file)),cover:digest(raw(cm.file)),tile:tile.sha256,hallOwner:MONTAGUE_HALL.ordinal,count:starts.length,starts:starts.slice(0,20)},null,2)+'\n');
console.log(JSON.stringify(starts.slice(0,12).map(({site,clearance,score,peak,viable})=>({site,clearance,score,peak:peak.area,t:peak.time,interval:[viable[0].time,viable.at(-1).time]})),null,2));

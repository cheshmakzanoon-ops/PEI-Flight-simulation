/** Offline standard Chase forecast, not a browser receipt or steering instruction. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]),out=resolve(process.argv[3]);
const src=f=>import(pathToFileURL(resolve(root,'src/sim',f+'.ts')));
const T=await import(pathToFileURL(resolve(root,'node_modules/three/build/three.module.js')));
const {Terrain}=await src('terrain');
const {FIXED_STEP,neutral,spawn,step}=await src('flight');
const {SITES,CAPITAL_NORTH_ROOFS_DEPARTURE}=await src('places');
const {project}=await src('geo');
const info=JSON.parse(readFileSync(resolve(root,'public/world/terrain.json')));
const bytes=gunzipSync(readFileSync(resolve(root,'public/world',info.file)));
if(createHash('sha256').update(bytes).digest('hex')!==info.sha256)throw Error('unexpected terrain bytes');
const terrain=new Terrain(info,new Int16Array(Uint8Array.from(bytes).buffer));
const surface=(x,z)=>({height:terrain.isLand(x,z)?terrain.meshElevation(x,z)+.12:-.055,land:terrain.isLand(x,z),runway:false});
const get=f=>JSON.parse(readFileSync(resolve(dirname(out),f)));
const shapes=get('native-emitted-corner-segments.json').cases;
const details=get('cpu-local-grade.json').items;
const candidates=shapes.filter(s=>['charlottetown','souris','oleary','kensington'].includes(s.place)).map(s=>{
 const grade=details.find(h=>h.row===s.row&&h.point===s.point);
 const [x,z]=s.tile.map(i=>(i+.5)*5000),P=[0,3,6].map(i=>new T.Vector3(s.threeVertices[i]+x,grade.assumedCompleteCanonicalRoadSurfaceY,s.threeVertices[i+2]+z));
 return {s,P,grade};
});
function a2(p){
 return Math.abs(p[0].x*(p[1].y-p[2].y)+p[1].x*(p[2].y-p[0].y)+p[2].x*(p[0].y-p[1].y))*.5*600*380;
}
const output=[];
for(const route of [...SITES,CAPITAL_NORTH_ROOFS_DEPARTURE].filter(s=>!s.runway)){
 const q=project(route.lon,route.lat);
 const close=candidates.filter(o=>Math.hypot(o.P[0].x-q.x,o.P[0].z-q.z)<=5200);
 if(!close.length)continue;
 for(const dt of [.10,1/60]){
  const best=new Map(),f=spawn(route,surface),cam=new T.PerspectiveCamera(53,1200/760,.08,350000);
  const aim=new T.Vector3(),eye=new T.Vector3(),tgt=new T.Vector3(),fw=new T.Vector3();let a=0;
  for(let n=0;n<=Math.ceil(102/dt);n++){
   if(f.status!=='flying')break;
   if(n){
    a+=dt;
    while(a>=FIXED_STEP){step(f,neutral,surface);a-=FIXED_STEP;}
   }
   fw.set(Math.sin(f.heading),0,-Math.cos(f.heading));
   eye.set(f.x,f.y,f.z).addScaledVector(fw,-16.8);eye.y+=4.2;
   tgt.set(f.x,f.y,f.z).addScaledVector(fw,7.8);tgt.y+=1.18+Math.sin(f.pitch)*4.5;
   eye.y=Math.max(eye.y,surface(eye.x,eye.z).height+.58);
   if(!n){cam.position.copy(eye);aim.copy(tgt);}
   else{cam.position.lerp(eye,1-Math.exp(-dt*7));aim.lerp(tgt,1-Math.exp(-dt*10));}
   cam.lookAt(aim);cam.updateMatrixWorld();
   for(const {s,P} of close){
    const q=P.map(p=>p.clone().project(cam));
    if(!q.every(v=>Math.abs(v.x)<.90&&Math.abs(v.y)<.85&&v.z>=0&&v.z<1))continue;
    const area=a2(q),key=s.row+':'+s.point;
    if(area>(best.get(key)?.areaPx2??0))best.set(key,{route:route.id,dt,row:s.row,point:s.point,town:s.place,time:f.time,
     areaPx2:area,pixels:q.map(v=>[(v.x+1)*600,(1-v.y)*380]),eye:cam.position.toArray(),distance:cam.position.distanceTo(P[0])});
   }
  }
  output.push(...best.values());
 }
}
output.sort((a,b)=>b.areaPx2-a.areaPx2);
writeFileSync(out,JSON.stringify({scope:'Exact runtime motion step and ordinary Chase nominal pose against available CPU terrain; no world render, HUD/occlusion, site activation, road binding, grade survey or art.',output},null,2)+'\n',{flag:'wx'});
for(const a of output.slice(0,18))console.log(a.route,a.row,a.point,a.dt,Math.round(a.time*10)/10,Math.round(a.areaPx2*10)/10,a.distance.toFixed(1));

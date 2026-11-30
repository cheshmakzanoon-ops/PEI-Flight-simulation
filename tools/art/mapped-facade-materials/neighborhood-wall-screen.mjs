/** Independent candidate optics forecast on untouched early-city matrices.
 * This is neither a repeat of Gower/Parkdale nor live geometry exposure. */
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write}from'node:fs';
import {registerHooks}from'node:module';
import{pathToFileURL as url}from'node:url';
import{gunzipSync as gz}from'node:zlib';
import{createHash}from'node:crypto';
import *as T from'three';
const [C,source,replay,out]=process.argv.slice(2),oldSrc=url(C+'/src/').href;
const H=x=>createHash('sha256').update(x).digest('hex'),asB=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
registerHooks({load(u,c,n){const v=n(u,c);return u.startsWith(oldSrc)&&v.source?{...v,source:Buffer.from(v.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:v;}});
const load=x=>import(oldSrc+x),asset=x=>read(C+'/public/world/'+x),json=x=>JSON.parse(asset(x));
const [{Terrain},{Buildings},{project},{TOWN_WALL_CORE_AREAS}]=await Promise.all(['sim/terrain.ts','render/buildings.ts','sim/geo.ts','render/town-wall-optics.ts'].map(load));
const raw=read(replay),archive=JSON.parse(raw),intake=JSON.parse(read(source));
assert(archive.nativeCompleted&&!archive.errors.length&&archive.candidatePlayback===false);
const A=json('buildings/index.json'),PACK=asset('buildings/tiles.pack'),E=json('terrain.json'),EL=gz(asset(E.file));
assert.equal(H(PACK),A.sha256);assert.equal(intake.sourceAEB,A.sha256);assert.equal(H(EL),E.sha256);
const scene=new T.Scene(),tex=new T.Texture(),terrain=new Terrain(E,new Int16Array(Uint8Array.from(EL).buffer));scene.environment=tex;
const cuts=['0.277777','1.688888'].map(k=>{
 const r=archive.cuts[k],P=new T.Matrix4().fromArray(r.P),V=new T.Matrix4().fromArray(r.V);
 return {k,P:P.multiply(V),eye:new T.Vector3().setFromMatrixPosition(V.clone().invert()),time:r.flight.time};
});
const typed=new Map();
for(const x of intake.rows){assert.notEqual(x.tile,'q1200031');const g=typed.get(x.tile)??new Map();g.set(x.ordinal,x);typed.set(x.tile,g);}
const tiles=A.tiles.filter(t=>typed.has(t.id)&&cuts.some(v=>{
 const a=project(t.bounds[0],t.bounds[3]),b=project(t.bounds[2],t.bounds[1]);
 return Math.hypot(Math.max(a.x-v.eye.x,v.eye.x-b.x,0),Math.max(a.z-v.eye.z,v.eye.z-b.z,0))<640;
}));
const owners=Reflect.construct(Buildings,[scene,terrain,tiles,{read(){throw Error('No fetch');}},A.sha256,...new Array(13).fill(undefined),
 {panorama:tex,gain:{value:1},mode:'core',areas:TOWN_WALL_CORE_AREAS}]);
const boxes=[[38,230,324,573],[748,226,1039,570]];
function rclip(p,gs){
 for(const g of gs){
  if(p.length<3)return [];let a=p.at(-1),s=g(a),n=[];
  for(const b of p){
   const d=g(b);
   if((s>=0)!==(d>=0)){const j=s/(s-d);n.push(a.map((v,i)=>v+j*(b[i]-v)));}
   if(d>=0)n.push(b);a=b;s=d;
  }
  p=n;
 }
 return p;
}
function polygons(x){
 return boxes.map(([l,h,r,b])=>{
  const fx=l/540-1,cx=r/540-1,fy=1-b/320,cy=1-h/320;
  return rclip(x,[
   a=>a[0]-fx*a[3],a=>cx*a[3]-a[0],a=>a[1]-fy*a[3],a=>cy*a[3]-a[1],a=>a[3]+a[2],a=>a[3]-a[2],
  ]);
 });
}
const hits=[];
for(const q of owners.tiles){
 const segment=PACK.subarray(q.offset,q.offset+q.bytes);assert.equal(H(segment),q.sha256);
 const {features}=JSON.parse(gz(segment)),full=owners.generate(features,q,false,undefined,false,q.sha256),g=full.geometry,origin=full.position;
 let offset=0;
 const empty=features.map(()=>({height:0,footprint:[]}));
 for(let i=0;i<features.length;i++){
  let old=empty[i];empty[i]=features[i];
  const w=owners.generate(empty,q,false,undefined,false,q.sha256).geometry,n=w.attributes.position.count;
  empty[i]=old;
  const hit=typed.get(q.id).get(i),first=offset;offset+=n;
  if(!hit||!n){w.dispose();continue;}
  for(const [key,v] of Object.entries(w.attributes)){const a=g.attributes[key],l=v.itemSize;
   assert.equal(H(asB(v.array)),H(asB(a.array.subarray(first*l,offset*l))),q.id+':'+i+':'+key);}
  const p=w.attributes.position,t=w.attributes.topFlag,f=w.attributes.facadeStyle,uv=w.attributes.uv,nr=w.attributes.normal;
  const faces=[];
  for(let j=0;j+6<=n;j+=6){
   const ids=Array.from({length:6},(_,k)=>j+k),P=ids.map(k=>[p.getX(k),p.getY(k),p.getZ(k)]);
   if(ids.some(k=>t.getX(k)!==0||f.getX(k)!==0||nr.getY(k)!==0))continue;
   if(![0,1,2].every(a=>P[0][a]===P[3][a]&&P[2][a]===P[4][a])||uv.getX(j)!==0||uv.getX(j+5)<=2.4)continue;
   if(![0,2].every(a=>P[0][a]===P[1][a]&&P[2][a]===P[5][a]))continue;
   const quartet=[0,1,2,5].map(k=>new T.Vector4(P[k][0]+origin.x,P[k][1],P[k][2]+origin.z,1));
   const projection=cuts.map(v=>polygons(quartet.map(p=>p.clone().applyMatrix4(v.P).toArray())).map(poly=>{
    const screen=poly.map(a=>[540+540*a[0]/a[3],320-320*a[1]/a[3]]);
    return Math.abs(screen.reduce((s,p,i)=>{const q=screen[(i+1)%screen.length];return s+p[0]*q[1]-p[1]*q[0];},0))*.5;
   }));
   if(Math.min(...projection.map(v=>v.reduce((a,b)=>a+b)))>=60){
    faces.push({start:first+j,dims:[uv.getX(j+5),P[0][1],P[1][1],P[5][1],P[2][1]],
      screenAreaBeforeCoowners:projection.map(v=>v.map(x=>Math.round(x)))});
   }
  }
  if(faces.length)hits.push({tile:q.id,ordinal:i,role:hit.kind,wire:q.sha256,vertexSpan:[first,offset],faces});
  w.dispose();
 }
 assert.equal(offset,g.attributes.position.count);
 g.dispose();
}
hits.sort((a,b)=>b.faces.flatMap(f=>f.screenAreaBeforeCoowners.flat()).reduce((a,b)=>a+b,0)-a.faces.flatMap(f=>f.screenAreaBeforeCoowners.flat()).reduce((a,b)=>a+b,0));
write(out,JSON.stringify({kind:'historical camera geometry before live occluders; registered chronology or art qualification not asserted',
 independentOldSource:H(raw),mapScope:H(read(source)),protectedPlaneAndHUDSoftSourceBoxes:boxes,counts:hits.reduce((a,v)=>(a[v.role]=(a[v.role]??0)+1,a),{}),rows:hits},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(hits.slice(0,16).map(x=>[x.tile,x.ordinal,x.role,x.faces.map(f=>f.screenAreaBeforeCoowners)])));

import {readFileSync as read,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
import {registerHooks} from 'node:module';
const [repo,out]=process.argv.slice(2),raw=(f:string)=>read(repo+'/'+f),j=(f:string)=>JSON.parse(raw(f).toString());
const need=(f:string)=>import(pathToFileURL(repo+'/'+f).href);
const scope=pathToFileURL(repo+'/src/').href;
registerHooks({load(url,c,n){const b=n(url,c);if(b.source&&url.startsWith(scope))
 return {...b,source:Buffer.from(b.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")};return b;}});

const [{project,geographic},{DALTON_CAMPUS_ROUTE},{DALTON_MAIN_HIP},{makeQuadSurfaces},{Cover},{Terrain},{FIXED_STEP,neutral,spawn,step},{runwayAt}]=await Promise.all([
 need('src/sim/geo.ts'),need('src/app/dalton-campus-option.ts'),need('src/render/dalton-main-hip.ts'),need('tools/art/dalton-hall/quad/quad-ground.ts'),
 need('src/sim/cover.ts'),need('src/sim/terrain.ts'),need('src/sim/flight.ts'),need('src/sim/places.ts')]);
const root='tools/art/dalton-hall/',d=j(root+'study-data.json'),meta=j(root+'quad/ground.json'),pavers=j('data/odbl/dalton-heritage-quad/draped-walkway.json');
const ground=raw(root+'quad/ground.f32');const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(ground),meta.dtmHash);
const points=DALTON_MAIN_HIP.rows[0].footprint.map(([lon,lat]:number[])=>project(lon,lat)),local=d.localXZ;
assert.equal(local.length,points.length);assert.deepEqual(d.origin,DALTON_MAIN_HIP.rows[0].center);
let xx=0,xz=0,zz=0;
for(const [x,z] of local){xx+=x*x;xz+=x*z;zz+=z*z;}
const det=xx*zz-xz*xz;
const fit=(axis:'x'|'z',origin:number)=>{
 let a=0,b=0;
 for(let i=0;i<local.length;i++){a+=local[i][0]*(points[i][axis]-origin);b+=local[i][1]*(points[i][axis]-origin);}
 return [(a*zz-b*xz)/det,(b*xx-a*xz)/det];
};
const fX=fit('x',d.origin[0]),fZ=fit('z',d.origin[1]);
const world=(x:number,z:number)=>[d.origin[0]+x*fX[0]+z*fX[1],d.origin[1]+x*fZ[0]+z*fZ[1]];
const maxFit=Math.max(...local.map(([x,z]:number[],i:number)=>{const p=world(x,z);return Math.hypot(p[0]-points[i].x,p[1]-points[i].z);}));
assert(maxFit<1e-7);
const surfaces=makeQuadSurfaces(meta,new Float32Array(ground.buffer,ground.byteOffset,ground.byteLength/4),pavers.geometry),a=surfaces.path.geometry.getAttribute('position');
const tm=j('public/world/terrain.json'),cm=j('public/world/cover.json'),h=gunzipSync(raw('public/world/'+tm.file)),l=gunzipSync(raw('public/world/'+cm.file));
const terrain=new Terrain(tm,new Int16Array(h.buffer,h.byteOffset,h.byteLength/2)),cover=new Cover(cm.width,cm.height,l);
const path=[],vertical:number[]=[];
for(let i=0;i<a.count;i++){const [x,z]=world(a.getX(i),a.getZ(i)),y=a.getY(i);path.push(new T.Vector3(x,y,z));vertical.push(y-terrain.meshElevation(x,z));}
const floor=(x:number,z:number)=>{const land=cover.distance(terrain,x,z)>=0;return {height:terrain.contactHeight(x,z,land),land,runway:!!runwayAt(x,z)};};
const [{Buildings}]=await Promise.all([need('src/render/buildings.ts')]);
const j0=j('public/world/buildings/index.json'),pk=raw('public/world/buildings/tiles.pack');
assert.equal(hash(pk),j0.sha256);
const tile=j0.tiles.find((x:{id:string})=>x.id===DALTON_MAIN_HIP.id),chunk=pk.subarray(tile.offset,tile.offset+tile.bytes);
assert.equal(hash(chunk),DALTON_MAIN_HIP.digest);const feats=JSON.parse(gunzipSync(chunk).toString()).features;assert.equal(feats.length,351);
const scene=new T.Scene(),sky=new T.Texture();sky.mapping=T.EquirectangularReflectionMapping;scene.environment=sky;
const b=Reflect.construct(Buildings,[scene,terrain,[tile],{read(){throw Error('native reads prohibited in this model');}},j0.sha256]);
const m=b.generate(feats,b.tiles[0],false,undefined,false,tile.sha256);
assert(m.geometry.index===null);m.updateMatrixWorld(true);
const verts=m.geometry.getAttribute('position');
const center:[number,number]=[4722.036062017916,27035.379604540376],surfacesRaw=[];
for(let k=0;k<verts.count;k+=3){
 const p=[k,k+1,k+2].map(i=>new T.Vector3().fromBufferAttribute(verts,i).applyMatrix4(m.matrixWorld).toArray());
 if(p.every(([x,y,z])=>x<center[0]-600||x>center[0]+220||z<center[1]-220||z>center[1]+220))continue;
 surfacesRaw.push(p);
}
// Ordinary pre-seam near mesh: exact Three PlaneGeometry position lanes.
const dx=(terrain.right-terrain.left)/32,dz=(terrain.bottom-terrain.top)/22;
const left=terrain.left+16*dx,top=terrain.top+15*dz,ox=left+dx*.5,oz=top+dz*.5;
const g=new T.PlaneGeometry(dx,dz,112,112);g.rotateX(-Math.PI/2);const gp=g.getAttribute('position');
for(let i=0;i<gp.count;i++)gp.setY(i,terrain.atlasElevation(left+dx*.5+gp.getX(i),top+dz*.5+gp.getZ(i))+.12);
const X=Array.from({length:113},(_,i)=>gp.getX(i)+ox),Z=Array.from({length:113},(_,i)=>gp.getZ(i*113)+oz);
const y=(i:number,j:number)=>gp.getY(j*113+i);
const floorY=(x:number,z:number)=>{
 const ix=X.findIndex(v=>v>x)-1,iz=Z.findIndex(v=>v>z)-1;
 assert(ix>=0&&ix<112&&iz>=0&&iz<112,'path source unexpectedly beyond exact owning terrain tile');
 const a=(x-X[ix])/(X[ix+1]-X[ix]),b=(z-Z[iz])/(Z[iz+1]-Z[iz]);
 const k0=y(ix,iz),k1=y(ix+1,iz),k2=y(ix,iz+1),k3=y(ix+1,iz+1);
 return a+b<=1?k0+(k1-k0)*a+(k2-k0)*b:k3+(k2-k3)*(1-a)+(k1-k3)*(1-b);
};

const c=new T.PerspectiveCamera(53,1080/700,.08,350000),t=new T.Vector3(),p=new T.Vector3(),v=new T.Vector3();
const plan=path.map(({x,z})=>new T.Vector3(x,floorY(x,z)+.05,z));
const minMax=(n:number[],v:number)=>{if(v<n[0])n[0]=v;if(v>n[1])n[1]=v;};
const centre=plan.reduce((a,p)=>a.add(p),new T.Vector3()).multiplyScalar(1/plan.length);
const routes=[];
for(const distance of [355,415,475])for(const az of [-20,-5,10,25,40,55])for(const height of [48,54,60])for(const lateral of [-30,0,30]){
 const bearing=az*Math.PI/180,dx=Math.sin(bearing),dz=-Math.cos(bearing);
 const x=centre.x-distance*dx+lateral*(-dz),z=centre.z-distance*dz+lateral*dx;
 const q={...geographic(x,z),id:'dalton-heritage-quad-scout',name:'Charlottetown · Heritage Quad',region:'Queens County',
  heading:(Math.atan2(centre.x+15-x,z-centre.z+10)*180/Math.PI+360)%360,height,note:'Virtual sightseeing only.'};
 const s=spawn(q,floor),orig=[s.x,s.z];
 function intent(){v.set(Math.sin(s.heading),0,-Math.cos(s.heading));p.set(s.x,s.y,s.z).addScaledVector(v,-16.8);
  p.y=Math.max(p.y+4.2,floor(p.x,p.z).height+.58);return new T.Vector3(s.x,s.y+1.18+Math.sin(s.pitch)*4.5,s.z).addScaledVector(v,7.8);}
 t.copy(intent());c.position.copy(p);let min=Infinity;const frames=[];
 for(let i=1;i<=1350;i++){
  step(s,neutral,floor,FIXED_STEP);if(s.status!=='flying'){min=-1;break;}
  const pos=intent(),agl=s.y-floor(s.x,s.z).height;min=Math.min(min,agl);
  c.position.lerp(p,1-Math.exp(-FIXED_STEP*7));t.lerp(pos,1-Math.exp(-FIXED_STEP*10));
  if(i%9||i/90<1.4||i/90>9)continue;
  c.lookAt(t);c.updateMatrixWorld();
  const bounds=[Infinity,Infinity,-Infinity,-Infinity],area={a:0,k:0};
  const v=plan.map(p=>{
   const q=p.clone().project(c);const x=540*(1+q.x),y=350*(1-q.y);bounds[0]=Math.min(x,bounds[0]);bounds[1]=Math.min(y,bounds[1]);
   bounds[2]=Math.max(x,bounds[2]);bounds[3]=Math.max(y,bounds[3]);return [x,y,q.z];});
  if(bounds[0]<30||bounds[1]<35||bounds[2]>1050||bounds[3]>645||v.some(x=>x[2]<-1||x[2]>1))continue;
  for(let j=0;j<v.length;j+=3){
   const [[x,y],[a,b],[d,e]]=v.slice(j,j+3);area.a+=Math.abs((a-x)*(e-y)-(d-x)*(b-y))*.5;
  }
  if(area.a<700)continue;
  frames.push({P:c.projectionMatrix.toArray(),V:c.matrixWorldInverse.toArray(),d:Math.hypot(s.x-orig[0],s.z-orig[1]),
     eye:c.position.toArray(),virtualAGL:agl,time:i/90,area:area.a,bounds});
 }
 if(min<40||frames.length<10||frames.at(-1)!.d-frames[0].d<46)continue;
 const seq=frames.filter(o=>o.area>=1000);
 if(seq.length<6||seq.at(-1)!.d-seq[0].d<40)continue;
 const peak=seq.at(-1)!,early=seq.reduce((a,b)=>Math.abs(b.d-(peak.d-49))<Math.abs(a.d-(peak.d-49))?b:a);
 if(peak.d-early.d<40)continue;
 routes.push({site:q,distance,az,lateral,min,code:routes.length,geometricRank:Math.min(early.area,peak.area),frames:[early,peak]});
}
routes.sort((x,y)=>y.geometricRank-x.geometricRank);
const q={scope:'Prospective source-only S/SW fresh route geometry. Distinct from the old Dalton roof pass and its held path visibility. Full neutral no camera pose override; no window or scene approval.',
 tiles:{atlas:j0.sha256,q:tile.id,sha:tile.sha256,rows:feats.length,meshVertices:verts.count},
 geometry:{blockers:surfacesRaw,mappedAsAuthored:path.map(p=>p.toArray()),indicativeOldReSeatedOnly:plan.map(p=>p.toArray())},
routes:routes.slice(0,12),passedGeometry:routes.length};
writeFileSync(out,JSON.stringify(q)+'\n');
console.log(JSON.stringify({passed:routes.length,top:routes.slice(0,5).map(q=>({site:q.site,score:q.geometricRank,d:q.frames.map(f=>f.d),area:q.frames.map(f=>f.area)}))},null,2));

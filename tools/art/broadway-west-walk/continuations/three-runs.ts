import {BufferAttribute,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,DoubleSide} from 'three';
import {fitSidewalk,sidewalkGeometry,sidewalkGrid,WALK_TOP,type WalkTile} from '../../../../src/render/sidewalks.ts';
import {project} from '../../../../src/sim/geo.ts';
import type {Terrain} from '../../../../src/sim/terrain.ts';

/** Numerically verified modeling evidence only. Object never mounts itself. */
export const BROADWAY_THREE_RUN_SOURCE='0bdf76ca639800d0b47e941bc6d7be0a2dfe9ec748494ea0010a96c9d40d9280';
export const BROADWAY_THREE_RUN_GROUND='c81e74d9f28fce76389e3c25e022394d5ba662d61bfd77fbe5c8cbda10884019';
const NODES=[[-63.6386689,46.43859],[-63.639147,46.4393881],[-63.6401202,46.4409691],[-63.6404954,46.441569]] as const;
const STAGES=[
 {start:0,end:96.00899819850642,walk:[0.3582898681007222,91.77949137526831],top:30,total:102},
 {start:96.00899819850642,end:286.9734762856274,walk:[99.05351279919208,283.50969051011975],top:72,total:228},
 {start:286.9734762856274,end:359.61283740334727,walk:[290.7476912246163,359.61283740334727],top:18,total:66},
] as const;
export type BroadwayStockFloor=Readonly<{terrain:Terrain;validSource:()=>boolean;originalN112At:(x:number,z:number)=>boolean;visualOriginalY:(x:number,z:number)=>number}>;
const NODE_BARY=[[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3]] as const;
export function buildDetachedBroadwayThreeRuns(test:BroadwayStockFloor,registered2d:string,registered3d:string){
 if(registered2d!==BROADWAY_THREE_RUN_SOURCE||registered3d!==BROADWAY_THREE_RUN_GROUND||!test.validSource())return;
 const nodes=NODES.map(a=>project(a[0],a[1])),ox=(nodes[0].x+nodes[3].x)/2,oz=(nodes[0].z+nodes[3].z)/2;
 const store=new Group(),grid=sidewalkGrid(test.terrain),parts:Mesh[]=[];
 const stockFloor=(x:number,z:number)=>test.originalN112At(x,z)&&Number.isFinite(test.visualOriginalY(x,z));
 let active=true;
 const dispose=()=>{
  if(!active)return;active=false;store.removeFromParent();
  for(const p of parts){p.geometry.dispose();if(!Array.isArray(p.material))p.material.dispose();}
  store.clear();
 };
 for(const [idx,s] of STAGES.entries()){
  const a=nodes[idx],b=nodes[idx+1],l=Math.hypot(a.x-b.x,a.z-b.z);
  if(Math.abs(l-(s.end-s.start))>1e-7){dispose();return;}
  const at=(n:number)=>{const k=(n-s.start)/l;return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k};};
  const q0=at(s.walk[0]),q1=at(s.walk[1]);
  const box=[Math.min(q0.x,q1.x)-1,Math.min(q0.z,q1.z)-1,Math.max(q0.x,q1.x)+1,Math.max(q0.z,q1.z)+1] as const;
  const tile:WalkTile={id:'broadway-detached-continuation-'+idx,ox,oz,box,
   paths:[{style:0,width:1.35,phase:13201,points:[q0,q1]}]};
  const m=sidewalkGeometry(tile,grid,stockFloor),g=m.geometry;
  if(m.top!==s.top){g.dispose();dispose();return;}
  fitSidewalk(m,tile,test.visualOriginalY);
  const p=g.getAttribute('position'),uv=g.getAttribute('uv'),w=g.getAttribute('walkStyle'),n=g.getAttribute('normal');
  if(!(p instanceof BufferAttribute&&uv instanceof BufferAttribute&&w instanceof BufferAttribute&&n instanceof BufferAttribute)||
   p.count!==s.total||uv.count!==p.count||w.count!==p.count||n.count!==p.count||g.index){
    g.dispose();dispose();return;
  }
  let max=0,area=0;const stations=new Float32Array(p.count);
  const dx=q1.x-q0.x,dz=q1.z-q0.z,len=s.walk[1]-s.walk[0];
  for(let i=0;i<p.count;i++){
   const x=ox+p.getX(i),z=oz+p.getZ(i);
   if(!stockFloor(x,z)||!Number.isFinite(p.getY(i))){g.dispose();dispose();return;}
   const d=((x-q0.x)*dx+(z-q0.z)*dz)/len;
   if(d<-.0001||d>len+.0001){g.dispose();dispose();return;}
   stations[i]=s.walk[0]+Math.min(len,Math.max(0,d));
  }
  for(let k=0;k<m.top;k+=3){
   const x=p.getX(k),z=p.getZ(k),u=p.getX(k+1)-x,v=p.getZ(k+1)-z, U=p.getX(k+2)-x,V=p.getZ(k+2)-z;
   area+=.5*Math.abs(u*V-v*U);
   for(const q of NODE_BARY){
    const X=ox+q.reduce((s,n,i)=>s+n*p.getX(k+i),0),Z=oz+q.reduce((s,n,i)=>s+n*p.getZ(k+i),0),Y=q.reduce((s,n,i)=>s+n*p.getY(k+i),0);
    if(!stockFloor(X,Z)){g.dispose();dispose();return;}
    max=Math.max(max,Math.abs(Y-test.visualOriginalY(X,Z)-WALK_TOP));
   }
  }
  if(Math.abs(area-1.35*len)>.005||max>.001||!test.validSource()){g.dispose();dispose();return;}
  // Span-local top/side contract and physical material station are separate.
  g.setAttribute('walkUVLab',uv);g.setAttribute('walkRoleLab',w);
  g.setAttribute('walkSourceStation',new Float32BufferAttribute(stations,1));
  const material=new MeshStandardMaterial({color:0x605b53,roughness:.96,metalness:0,side:DoubleSide,
   transparent:false,depthTest:true,depthWrite:false});
  material.name='Detached neutral annotation, not the final street finish';
  const mesh=new Mesh(g,material);
  mesh.name='Literal Broadway west run '+(idx+1);
  mesh.userData={sourceWay:1285029105,modelWidthM:1.35,sourceStationIntervalM:[...s.walk],
   actualCurbOrCrossing:false,geometryAnchorOnly:true,notInPlayer:true,topTriangles:m.top/3};
  parts.push(mesh);store.add(mesh);
 }
 store.position.set(ox,0,oz);store.name='Detached Broadway west sidewalk continuations';
 store.userData={sourceWay:1285029105,measuredWidth:false,enabled:false,intervals:3,authoredWholeWay:false,noCrossings:true};
 return {group:store,parts,dispose};
}

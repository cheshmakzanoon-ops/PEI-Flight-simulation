import {BufferGeometry,Color,FrontSide,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three';
import {splitWalkCap,sidewalkGrid} from '../../../../../src/render/sidewalks.ts';
import {project} from '../../../../../src/sim/geo.ts';
import {BROADWAY_THREE_RUN_SOURCE,BROADWAY_THREE_RUN_GROUND,type BroadwayStockFloor} from '../three-runs.ts';

type P={x:number;z:number;u:number;v:number};
const N=[[-63.6386689,46.43859],[-63.639147,46.4393881],[-63.6401202,46.4409691],[-63.6404954,46.441569]] as const;
// These are authored transitions and use only the existing easement model.
// The northern cap is not a junction and is deliberately different.
const RUNS=[
 {first:.3582898681007222,last:91.77949137526831,begin:0,lead:1.25,tail:1.65,tips:[.78,.74]},
 {first:99.05351279919208,last:283.50969051011975,begin:96.00899819850642,lead:1.75,tail:1.55,tips:[.79,.74]},
 {first:290.7476912246163,last:359.61283740334727,begin:286.9734762856274,lead:1.40,tail:2.35,tips:[.78,.36]},
] as const;
const WIDTH=.675, LIFT=.082, FOOT=-.025, END_LIFT=.018, STEPS=10, tol=1e-7;
const concrete=new Color(0x69665a), spent=new Color(0x696454);
const mix=(a:number,b:number,x:number)=>a+x*(b-a);
const smooth=(x:number)=>x<=0?0:x>=1?1:x*x*(3-2*x);
const area=(a:P,b:P,c:P)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const average=(a:P,b:P,c:P)=>[(a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3] as const;
const between=(a:number,b:number,i:number)=>a+(b-a)*i/STEPS;

export function stationShape(run:number,s:number){
 const r=RUNS[run]; if(!r||!Number.isFinite(s)||s<r.first-tol||s>r.last+tol)return;
 const t=smooth((s-r.first)/r.lead),u=smooth((r.last-s)/r.tail),core=t*u;
 return {half:WIDTH*mix(t<1?r.tips[0]:r.tips[1],1,core),lift:mix(END_LIFT,LIFT,core),core};
}

/** Detached authored area study, never installs itself and never claims a
 * surveyed ramp, new pedestrian crossing, changed grades or a wider path.
 * Cap facets use the old clipped strip before Float32 raster quantization.
 * The tip height and profile are piecewise linear between authored stations. */
export function buildBroadwayTerminalContact(floor:BroadwayStockFloor,plan:string,grade:string){
 if(plan!==BROADWAY_THREE_RUN_SOURCE||grade!==BROADWAY_THREE_RUN_GROUND||!floor.validSource())return;
 const nodes=N.map(([lon,lat])=>project(lon,lat)),ox=(nodes[0].x+nodes[3].x)/2,oz=(nodes[0].z+nodes[3].z)/2;
 const grid=sidewalkGrid(floor.terrain),group=new Group(),meshes:Mesh<BufferGeometry,MeshStandardMaterial>[]=[];
 group.position.set(ox,0,oz);
 group.name='Broadway modeled paving-to-ground contacts (not installed)';
 let disposed=false,handedOff=false;
 const dispose=()=>{
  if(disposed)return;disposed=true;group.removeFromParent();
  for(const m of meshes){m.geometry.dispose();m.material.dispose();}
  group.clear();
 };
 try{
  for(const [i,r] of RUNS.entries()){
   const a=nodes[i],b=nodes[i+1],length=Math.hypot(b.x-a.x,b.z-a.z);
   const ex=(b.x-a.x)/length,ez=(b.z-a.z)/length;
   const stations=Array.from({length:STEPS+1},(_,j)=>between(r.first,r.first+r.lead,j));
   for(let j=0;j<=STEPS;j++)stations.push(between(r.last-r.tail,r.last,j));
   const line=(s:number,side:number):P=>{
    const w=stationShape(i,s)!.half*side;
    return {x:a.x+(s-r.begin)*ex-w*ez,z:a.z+(s-r.begin)*ez+w*ex,u:w,v:s};
   };
   const p:number[]=[],t:number[]=[],c:number[]=[],role:number[]=[];
   const sample=(x:number,z:number)=>{
    const y=floor.visualOriginalY(x,z);
    return Number.isFinite(y)&&floor.originalN112At(x,z)?y:undefined;
   };
   function add(v:P,h:number,k:number){
    const x=Math.fround(v.x-ox),z=Math.fround(v.z-oz),y=sample(ox+x,oz+z);
    if(y===undefined)return false;
    p.push(x,y+h,z);t.push(v.u,v.v);role.push(k);
    const finish=stationShape(i,v.v)!.core;
    const shade=1+(k===0?0:-.035)+(Math.sin(v.v*.29+v.u*2.3)*.016);
    c.push(mix(spent.r,concrete.r,finish)*shade,mix(spent.g,concrete.g,finish)*shade,mix(spent.b,concrete.b,finish)*shade);
    return true;
   }
   // Derive skirts from the actual split caps, so the skirt and cap share
   // the exact width, station and terrain facet edge with no hidden overlaps.
   const caps:{tri:readonly [P,P,P];height:(v:P)=>number}[]=[];
   const sides:{a:P;b:P;height:(v:P)=>number}[]=[];
   for(let j=1;j<stations.length;j++){
    const start=stations[j-1],end=stations[j];
    const leftStart=line(start,-1),rightStart=line(start,1),rightEnd=line(end,1),leftEnd=line(end,-1);
    // Positive XZ winding like the stock tessellator.
    const face=[leftStart,leftEnd,rightEnd,rightStart];
    const h0=stationShape(i,start)!.lift,h1=stationShape(i,end)!.lift;
    const height=(v:P)=>mix(h0,h1,(v.v-start)/(end-start));
    const boundary=(u:P,v:P)=>{
     if(Math.abs(u.v-start)<tol&&Math.abs(v.v-start)<tol)return j===1;
     if(Math.abs(u.v-end)<tol&&Math.abs(v.v-end)<tol)return j===stations.length-1;
     const f=(q:P,s:number)=>q.u-s*mix(-leftStart.u,-leftEnd.u,(q.v-start)/(end-start));
     return [-1,1].some(s=>Math.abs(f(u,s))<tol&&Math.abs(f(v,s))<tol);
    };
    if(area(face[0],face[1],face[2])<=0)return;
    for(const poly of splitWalkCap(face,grid)){
     for(let k=1;k<poly.length-1;k++){
      const tri=[poly[0],poly[k+1],poly[k]] as const;
      if(Math.abs(area(...tri))<=1e-9)continue;
      if(sample(...average(...tri))===undefined)return;
      caps.push({tri,height});
     }
     for(let k=0;k<poly.length;k++){
      const a=poly[k],b=poly[(k+1)%poly.length];
      if(Math.hypot(a.x-b.x,a.z-b.z)>tol&&boundary(a,b))sides.push({a,b,height});
     }
    }
   }
   for(const {tri,height} of caps)for(const v of tri)if(!add(v,height(v),0))return;
   for(const {a,b,height} of sides){
    const ah=height(a),bh=height(b);
    for(const [v,h] of [[a,ah],[b,bh],[a,FOOT],[b,bh],[b,FOOT],[a,FOOT]] as const)if(!add(v,h,1))return;
   }
   if(!p.length||!floor.validSource())return;
   const g=new BufferGeometry();
   g.setAttribute('position',new Float32BufferAttribute(p,3));
   g.setAttribute('uv',new Float32BufferAttribute(t,2));
   g.setAttribute('color',new Float32BufferAttribute(c,3));
   g.setAttribute('contactRole',new Float32BufferAttribute(role,1));
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
   const paint=new MeshStandardMaterial({roughness:.95,metalness:0,vertexColors:true,side:FrontSide,depthWrite:false});
   const mesh=new Mesh(g,paint);
   mesh.name='Broadway modeled dry contact '+(i+1);
   mesh.userData={sourceWay:1285029105,disconnected:true,installed:false,modelOnly:true,capVertices:caps.length*3,sourceStations:[r.first,r.last]};
   meshes.push(mesh);group.add(mesh);
  }
  handedOff=true;
  return {group,meshes,dispose};
 }finally{if(!handedOff)dispose();}
}

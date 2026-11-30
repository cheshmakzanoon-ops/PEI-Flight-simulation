/** Sketch the visible ranges that should replace a repeated atlas grid.
 * Keep original contour, route, road and object identity outside this plan. */
import {readFileSync as read} from 'node:fs';
import {gunzipSync as zip} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {ordinaryFacadePlan} from './facade-plan.ts';
const repo=resolve(process.argv[2]),id=process.argv[3], root=join(repo,'public','world');
const from=p=>import(url(join(repo,'src',p)).href);
const [{project},{HOME_FORMS},{FARM_PROFILES},{ROOF_TONES},{decodeRoads}]=await Promise.all(
 ['sim/geo.ts','render/home-envelopes.generated.ts','render/farm-shells.generated.ts','render/roof-tone.generated.ts','render/roads.ts'].map(from));
const H=v=>createHash('sha256').update(v).digest('hex'),p=join(root,'buildings'),j=JSON.parse(read(join(p,'index.json'))),
  b=read(join(p,j.file)),t=j.tiles.find(t=>t.id===id);
if(!t||H(b)!=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557')throw Error('unrecognized building atlas');
const wire=b.subarray(t.offset,t.offset+t.bytes);if(H(wire)!==t.sha256)throw Error('unrecognized exact tile');
const {features}=JSON.parse(zip(wire));if(features.length!==t.count)throw Error('invalid tile roster');
const network=zip(read(join(root,'roads.bin.gz')));
if(H(network)!=='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1')throw Error('unrecognized road source');
const d=decodeRoads(new Uint8Array(network).buffer);
const tiles=[project(t.bounds[0],t.bounds[3]),project(t.bounds[2],t.bounds[1])];
const [xa,za,xb,zb]=[tiles[0].x-40,tiles[0].z-40,tiles[1].x+40,tiles[1].z+40];
const metro=[];
for(const [r,road]of d.entries()){
 if(!(road.flags&8)||road.flags&16)continue;
 for(let k=0;k+1<road.points.length;k++){
  const a=road.points[k],b=road.points[k+1];
  if(Math.min(a.x,b.x)>xb||Math.max(a.x,b.x)<xa||Math.min(a.z,b.z)>zb||Math.max(a.z,b.z)<za)continue;
  const x=b.x-a.x,z=b.z-a.z,n=x*x+z*z;
  if(n>0)metro.push({r,k,a,x,z,n});
 }
}
const listed=new Set([HOME_FORMS,FARM_PROFILES,ROOF_TONES].flatMap(o=>(o[id]??[]).map(r=>r[0])));
const roster=[];
for(const [i,f]of features.entries()){
 // The experimental application /236 is already owned, and this planner
 // is not authority against any further bespoke legacy shape.
 if(listed.has(i)||id==='q032122'&&i===236||f.footprint.length<4||f.footprint.length>8||f.holes?.length||f.height<3.25||f.height>10.75)continue;
 const q=f.footprint.map(x=>project(...x));
 let signed=0,angle=0,good=true;const sides=[];
 for(let s=0;s<q.length;s++){
  const a=q[s],b=q[(s+1)%q.length],c=q[(s+2)%q.length],x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z),nx=c.x-b.x,nz=c.z-b.z,nn=Math.hypot(nx,nz);
  if(n<2.2||n>27||nn===0){good=false;break;}
  signed+=a.x*b.z-a.z*b.x;angle+=Math.abs(x*nx+z*nz)/(n*nn);
  sides.push({width:n,p:{x:(a.x+b.x)/2,z:(a.z+b.z)/2},normal:{x:z/n,z:-x/n},index:s});
 }
 if(!good||Math.abs(signed)<90||Math.abs(signed)>470||angle/q.length>=.23)continue;
 let front;
 for(const wall of sides){
  let near;
  for(const road of metro){
   const t=Math.max(0,Math.min(1,((wall.p.x-road.a.x)*road.x+(wall.p.z-road.a.z)*road.z)/road.n));
   const dx=road.a.x+t*road.x-wall.p.x,dz=road.a.z+t*road.z-wall.p.z,dist=Math.hypot(dx,dz);
   if(dist<2||dist>31)continue;
   const cos=Math.sign(signed)*(dx*wall.normal.x+dz*wall.normal.z)/dist;
   if(cos<.57)continue;
   const merit=dist+(1-cos)*4;
   if(!near||merit<near.merit)near={distanceM:dist,outwardCosine:cos,mapped:true,merit,ordinal:road.r,part:road.k};
  }
  if(near&&wall.width>4.4&&(!front||near.merit<front.road.merit))front={side:wall.index,road:near};
 }
 const eave=Math.max(f.height*.55,Math.min(f.height,f.minHeight??f.height));
 const key=Math.imul(i+7,1747651)^Math.round(Math.abs(q[0].x*29+q[0].z*71));
 let style;
 const walls=sides.map(w=>{
  const plan=ordinaryFacadePlan({widthM:w.width,eaveM:eave,key:key+Math.imul(w.index,14713),
    frontage:front?.side===w.index?front.road:undefined});
  if(plan&&!style)style=plan.skin;
  return {edge:w.index,widthM:w.width,plan};
 });
 if(walls.every(w=>!w.plan?.openings.length))continue;
 roster.push({ordinal:i,row:H(JSON.stringify(f)),areaM2:Math.abs(signed)*.5,eaveM:eave,front:front??null,wallFinish:style,
  openingCount:walls.reduce((n,w)=>n+(w.plan?.openings.length??0),0),
  illustratedDoors:walls.flatMap(w=>w.plan?.openings??[]).filter(o=>o.role==='panel-door').length});
}
const totals={candidates:roster.length,mappedFacing:roster.filter(x=>x.front).length,doors:roster.reduce((n,x)=>n+x.illustratedDoors,0),
 openings:roster.reduce((n,x)=>n+x.openingCount,0)};
if(roster.some(x=>x.illustratedDoors>1))throw Error('repeated doors are not this plan');
console.log(JSON.stringify({scope:'Development-only plans on nominal walls. No current property/use/opening/road access or visual/install claim.',
 tile:id,atlas:H(b),tileWire:H(wire),sourceRoad:H(network),totals,
 compactRosterSHA256:H(JSON.stringify(roster)),
 wallPlanExamples:roster.filter(r=>r.illustratedDoors&&r.openingCount>=7).slice(0,5)},null,2));

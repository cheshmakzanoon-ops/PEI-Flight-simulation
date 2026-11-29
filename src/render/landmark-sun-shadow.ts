import * as T from 'three';

export type PatchPoint=readonly [number,number];
export type GroundPlane=Readonly<{height:number;xSlope:number;zSlope:number}>;
type Footing=Readonly<{angle:number;half:number}>;
const receiverLift=.0068;
const cross=(a:PatchPoint,b:PatchPoint,c:PatchPoint)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

function hull(raw:PatchPoint[]){
 const p=raw.filter(q=>q.every(Number.isFinite)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const q=p.filter((v,i)=>!i||Math.hypot(v[0]-p[i-1][0],v[1]-p[i-1][1])>1e-7);
 if(q.length<3)return [];
 const walk=(list:PatchPoint[])=>{
  const path:PatchPoint[]=[];
  for(const v of list){
   while(path.length>1&&cross(path[path.length-2],path[path.length-1],v)<=1e-8)path.pop();
   path.push(v);
  }
  return path.slice(0,-1);
 };
 return [...walk(q),...walk(q.slice().reverse())];
}

export function projectedLandmarkSilhouette(position:T.BufferAttribute,angle:number,sun:T.Vector3,plane:GroundPlane){
 if(position.itemSize!==3||!(position.array instanceof Float32Array)||position.count<9||position.count>120_000||
   ![angle,sun.x,sun.y,sun.z,plane.height,plane.xSlope,plane.zSlope].every(Number.isFinite))return [];
 const fall=sun.y-plane.xSlope*sun.x-plane.zSlope*sun.z;
 if(fall<.45)return [];
 if(position.count%3!==0)return [];
 const cos=Math.cos(angle),sin=Math.sin(angle),projected:PatchPoint[]=[];
 type Local=readonly [number,number,number];
 const local=(i:number):Local=>{
  const u=position.getX(i),v=position.getZ(i),ry=position.getY(i);
  const x=u*cos+v*sin,z=v*cos-u*sin;
  return [x,z,ry-x*plane.xSlope-z*plane.zSlope];
 };
 const project=(v:Local)=>{
  const p=v[2]/fall;
  projected.push([v[0]-p*sun.x,v[1]-p*sun.z]);
 };
 for(let i=0;i<position.count;i+=3){
  const q=[local(i),local(i+1),local(i+2)];
  if(q.some(a=>!a.every(Number.isFinite)))return [];
  for(let k=0;k<3;k++){
   const a=q[k],b=q[(k+1)%3];
   if(a[2]>=0)project(a);
   if((a[2]>0&&b[2]<0)||(a[2]<0&&b[2]>0)){
    const t=a[2]/(a[2]-b[2]);
    projected.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
   }
  }
 }
 if(projected.some(v=>Math.abs(v[0])>10||Math.abs(v[1])>10))return [];
 return hull(projected);
}

const normal=(a:PatchPoint,b:PatchPoint)=>{
 const x=b[0]-a[0],z=b[1]-a[1],n=Math.hypot(x,z);return [z/n,-x/n] as const;
};
export function landmarkPenumbra(core:readonly PatchPoint[],blur:number){
 if(!Number.isFinite(blur)||blur<.015||blur>.25||core.length<3||core.length>64)return [];
 return core.map((v,i)=>{
  const a=normal(core[(i+core.length-1)%core.length],v),b=normal(v,core[(i+1)%core.length]);
  const x=a[0]+b[0],z=a[1]+b[1],dot=x*b[0]+z*b[1];
  const n=Math.hypot(x,z),scale=Math.min(2*blur/n,blur/dot);
  return [v[0]+x*scale,v[1]+z*scale] as PatchPoint;
 });
}

/** One conservative convex cast on a separately authenticated single
 * plane. Horizontal coordinates are local to the (unrotated) terrain anchor. */
export function landmarkGroundShadow(core:readonly PatchPoint[],plane:GroundPlane,blur:number,footing?:Footing){
 if(footing&&(!Number.isFinite(footing.angle)||!Number.isFinite(footing.half)||footing.half<=0))return;
 const rim=landmarkPenumbra(core,blur);
 if(rim.length!==core.length||rim.some(p=>!p.every(Number.isFinite)))return;
 const n=core.length,positions:number[]=[],coverage:number[]=[],indices:number[]=[];
 const center:PatchPoint=[core.reduce((s,p)=>s+p[0],0)/n,core.reduce((s,p)=>s+p[1],0)/n];
 const vertex=(p:PatchPoint,a:number)=>{
  positions.push(p[0],plane.height+plane.xSlope*p[0]+plane.zSlope*p[1]+receiverLift,p[1]);coverage.push(a);
 };
 vertex(center,1);core.forEach(p=>vertex(p,1));rim.forEach(p=>vertex(p,0));
 for(let i=0;i<n;i++){
  const j=(i+1)%n,L=1+i,R=1+j,Ol=L+n,Or=R+n;
  indices.push(0,R,L,L,R,Or,L,Or,Ol);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('shadowCoverage',new T.Float32BufferAttribute(coverage,1));
 g.setIndex(indices);g.computeBoundingSphere();
 const m=new T.MeshBasicMaterial({color:0x303f52,transparent:true,opacity:.32,depthWrite:false});
 const footprint=footing?new T.Vector3(Math.cos(footing.angle),Math.sin(footing.angle),footing.half):new T.Vector3(1,0,-1);
 m.onBeforeCompile=s=>{
  s.uniforms.landmarkFootprint={value:footprint};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float shadowCoverage; varying float vLandmarkCast; varying vec2 vLandmarkXZ;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvLandmarkCast=shadowCoverage; vLandmarkXZ=position.xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLandmarkCast; varying vec2 vLandmarkXZ; uniform vec3 landmarkFootprint;')
   .replace('#include <color_fragment>',`#include <color_fragment>
   float castAlpha=smoothstep(0.,1.,vLandmarkCast);
   if(landmarkFootprint.z>0.){
    vec2 r=vec2(vLandmarkXZ.x*landmarkFootprint.x-vLandmarkXZ.y*landmarkFootprint.y,
                vLandmarkXZ.x*landmarkFootprint.y+vLandmarkXZ.y*landmarkFootprint.x);
    float ext=max(abs(r.x),abs(r.y));
    // Keep the lit original building out of the raised receiver’s
    // contact strip. The cast belongs to exposed ground only.
    castAlpha*=smoothstep(landmarkFootprint.z,landmarkFootprint.z+.025,ext);
   }
   diffuseColor.a*=castAlpha;
   `);
 };
 m.customProgramCacheKey=()=> 'landmark-local-penumbra-v2';
 return new T.Mesh(g,m);
}

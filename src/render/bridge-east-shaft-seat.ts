import type {BufferGeometry,Matrix4} from 'three';
type V=readonly [x:number,z:number,y:number];
const turn=(a:V,b:V,v:V)=>(b[0]-a[0])*(v[1]-a[1])-(b[1]-a[1])*(v[0]-a[0]);
const area=(p:readonly V[])=>Math.abs(p.reduce((v,q,i)=>v+q[0]*p[(i+1)%p.length][1]-q[1]*p[(i+1)%p.length][0],0))*.5;
function clip(points:V[],a:V,b:V){
 const out:V[]=[];for(let j=0;j<points.length;j++){
  const u=points[j],v=points[(j+1)%points.length],du=turn(a,b,u),dv=turn(a,b,v);
  if(du>=0)out.push(u);if((du<0)!==(dv<0)){const t=du/(du-dv);out.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,u[2]+(v[2]-u[2])*t]);}
 }return out;
}
/** Compute the complete projected cap overlap against a real unindexed Float32
 * skin in head-local XY. Both height and plan are affine inside each clipped
 * triangle; extrema occur at intersection vertices, not just a centre ray. */
function extrema(geom:BufferGeometry,hull:readonly V[],cx:number,cz:number){
 const p=geom.getAttribute('position');if(geom.index||p.itemSize!==3||p.count%3||!p.count)return;
 const xs=hull.map(v=>v[0]),zs=hull.map(v=>v[1]),left=Math.min(...xs),right=Math.max(...xs),low=Math.min(...zs),hi=Math.max(...zs);let amin=Infinity,amax=-Infinity,coverage=0;
 for(let j=0;j<p.count;j+=3){
  const xx=[p.getX(j)-cx,p.getX(j+1)-cx,p.getX(j+2)-cx],zz=[p.getZ(j)-cz,p.getZ(j+1)-cz,p.getZ(j+2)-cz];
  if(Math.max(...xx)<left||Math.min(...xx)>right||Math.max(...zz)<low||Math.min(...zz)>hi)continue;
  let poly:V[]=xx.map((x,i)=>[x,zz[i],p.getY(j+i)]);for(let k=0;k<hull.length&&poly.length;k++)poly=clip(poly,hull[k],hull[(k+1)%hull.length]);
  if(poly.length<3)continue;const a=area(poly);if(a<1e-10)continue;coverage+=a;for(const v of poly){amin=Math.min(amin,v[2]);amax=Math.max(amax,v[2]);}
 }
 const own=area(hull);if(!Number.isFinite(amax)||!(own>40&&own<60)||Math.abs(coverage-own)>.002)return;
 return {minimum:amin,maximum:amax};
}
/** Scene-mesh junction only, not real bridge construction. Preserve the
 * existing foot plane and solve only for a buried top extension when needed. */
export function eastShaftSeat(shaft:BufferGeometry,under:BufferGeometry,deck:BufferGeometry,pose:Matrix4,nominal:number,foot:number){
 const source=shaft.getAttribute('position');if(!source||source.itemSize!==3||!(nominal>foot))return;
 const f=pose.elements.map(Math.fround),cx=f[12],cz=f[14],unique=new Map<string,V>();let max=-Infinity;
 for(let i=0;i<source.count;i++)max=Math.max(max,source.getY(i));if(!(max>.54&&max<.55))return;
 for(let i=0;i<source.count;i++){if(source.getY(i)!==max)continue;const x=source.getX(i),z=source.getZ(i);unique.set(x+','+z,[f[0]*x+f[8]*z,f[2]*x+f[10]*z,0]);}
 const hull=[...unique.values()].sort((a,b)=>Math.atan2(a[1],a[0])-Math.atan2(b[1],b[0]));if(hull.length!==8)return;
 const below=extrema(under,hull,cx,cz),above=extrema(deck,hull,cx,cz);if(!below||!above)return;
 const headFactor=.5+max,head=foot+(nominal-foot)*headFactor,margin=head-below.maximum;
 // 2 cm guard over the old complete cap's 8 cm model-overlap requirement.
 const extend=margin>=.10?0:(.10-margin)/headFactor,displayedHead=head+extend*headFactor;
 if(!(extend>=0&&extend<=.50&&above.minimum-displayedHead>10.02))return;
 return {nominal:nominal+extend,extension:extend,head:displayedHead,overlap:displayedHead-below.maximum,cover:above.minimum-displayedHead};
}

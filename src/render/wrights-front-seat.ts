import {BufferAttribute,Group,LOD,Mesh,Vector3,type BufferGeometry,type Scene} from 'three';
import {project} from '../sim/geo.ts';
import type {World} from './world.ts';
import type {createWrightsFrontTower} from './wrights-front-art.ts';
import {landmarkGroundShadow,landmarkPenumbra,projectedLandmarkSilhouette} from './landmark-sun-shadow.ts';
const T=project(-63.49679560590062,46.204465749774684);
const half=1.28,yaw=1.30,reach=1.69;
const STOCK_SUN=new Vector3(-.60,.74,-.31).normalize();
const B=[T.x-reach,T.z-reach,T.x+reach,T.z+reach] as const;
type Owner=Pick<World,'terrain'|'cover'|'visualGroundHeight'|'rollingCanopyOwner'|'sun'>;
export const WRIGHTS_FRONT_SITE={id:'wrights-front-bluff',name:"Paul’s Bluff · Wrights Front Range",region:'Queens County',
 lon:-63.495479124571595,lat:46.20364615074078,heading:298,height:42,
 note:"Look right toward the bluff for a short white timber tower with no lantern gallery. Geographic virtual scenery; not a navigation light."} as const;

/** Only primitive casing and its decor. The source seat and surrounding world
 * must already exist, with untouched standard terrain and building roster. */
export function wrightsFront(scene:Scene,w:Owner,load:()=>Promise<typeof createWrightsFrontTower>){
 let make:typeof createWrightsFrontTower|undefined,busy=false,failed=false,asset:LOD|undefined,owner:BufferGeometry|undefined,base:number|undefined;
 let cast:ReturnType<typeof landmarkGroundShadow>,castOwner:BufferGeometry|undefined;
 let castSupport:readonly [number,number,number,number]|undefined;
 function hide(){asset?.removeFromParent();cast?.removeFromParent();owner=undefined;}
 function sunProof(m:LOD,planes:BufferGeometry,datum:number){
  if(cast&&castOwner===planes){if(cast.parent!==scene)scene.add(cast);return;}
  if(cast){cast.removeFromParent();cast.geometry.dispose();cast.material.dispose();cast=undefined;}
  castOwner=undefined;castSupport=undefined;
  const sun=w.sun, near=m.levels[0].object;
  if(!(sun instanceof Vector3)||sun.distanceToSquared(STOCK_SUN)>1e-12||!(near instanceof Mesh))return;
  const vertices=near.geometry.getAttribute('position');
  if(!(vertices instanceof BufferAttribute))return;
  const h=(x:number,z:number)=>w.visualGroundHeight(T.x+x,T.z+z);
  const ground={height:datum,xSlope:h(1,0)-datum,zSlope:h(0,1)-datum};
  if(Math.abs(ground.xSlope+.00787786657)>.0003||Math.abs(ground.zSlope+.05050144862)>.0003)return;
  const hull=projectedLandmarkSilhouette(vertices,yaw,sun,ground);
  const edge=landmarkPenumbra(hull,.11);
  if(edge.length<3||edge.some(p=>!p.every(Number.isFinite)))return;
  const xmin=Math.min(...edge.map(a=>a[0])),xmax=Math.max(...edge.map(a=>a[0]));
  const zmin=Math.min(...edge.map(a=>a[1])),zmax=Math.max(...edge.map(a=>a[1]));
  const box=[T.x+xmin,T.z+zmin,T.x+xmax,T.z+zmax] as const;
  if(w.rollingCanopyOwner(box)?.geometry!==planes)return;
  for(const x of [xmin,xmax])for(const z of [zmin,zmax]){
   const a=T.x+x,b=T.z+z,[u,v]=w.terrain.uv(a,b);
   // The complete guard rectangle is inside the one NW parent facet.
   // Validating just the cast centre could otherwise bridge two slopes.
   const i=(u*32-12)*112-29,j=(v*22-16)*112-110;
   if(![i,j].every(Number.isFinite)||i<.005||j<.005||i+j>.995||
      !w.terrain.isLand(a,b)||w.cover.legacyDistance(w.terrain,a,b)<13||
      Math.abs(h(x,z)-(datum+x*ground.xSlope+z*ground.zSlope))>.0003)return;
  }
  cast=landmarkGroundShadow(hull,ground,.11,{angle:yaw,half:1.260});
  if(cast){cast.name='Wrights Front Range · sun cast';cast.position.set(T.x,0,T.z);castOwner=planes;castSupport=box;scene.add(cast);}
 }
 function paintCast(p:Pick<Vector3,'x'|'y'|'z'>){
  if(!cast||cast.parent!==scene)return;
  const d=Math.hypot(p.x-T.x,p.z-T.z);
  const t=Math.max(0,Math.min(1,(550-d)/260));
  cast.material.opacity=.32*t*t*(3-2*t);
  cast.visible=cast.material.opacity>.0001&&p.y<=225&&
   w.sun instanceof Vector3&&w.sun.distanceToSquared(STOCK_SUN)<=1e-12&&
   !!castSupport&&w.rollingCanopyOwner(castSupport)?.geometry===castOwner;
 }
 function get(){
  if(!make&&!busy&&!failed){busy=true;void load().then(f=>{make=f},()=>{failed=true;}).finally(()=>{busy=false;});}
  if(!make)return;
  if(!asset){
   let a:ReturnType<typeof createWrightsFrontTower>|undefined,b:ReturnType<typeof createWrightsFrontTower>|undefined;
   try{
    a=make(true);b=make(false);
    const n=new LOD();n.name='Paul’s Bluff · Wrights Front Range';n.rotation.y=yaw;
    n.addLevel(a,0).addLevel(b,290,.08).addLevel(new Group(),1120,.08);asset=n;
   }catch{a?.geometry.dispose();a?.material.dispose();b?.geometry.dispose();b?.material.dispose();failed=true;make=undefined;}
  }
  return asset;
 }
 return {update(p:Pick<Vector3,'x'|'y'|'z'>,qualified:boolean){
  if(!qualified||failed||![p.x,p.y,p.z].every(Number.isFinite)||p.y>340||p.y< -10||
      (p.x-T.x)**2+(p.z-T.z)**2>1170**2){hide();return;}
  const tile=w.rollingCanopyOwner(B);if(tile?.key!=='12-16'){hide();return;}
  if(tile.geometry===owner&&asset?.parent===scene){paintCast(p);return;}
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const v=[[-half,-half],[-half,half],[half,half],[half,-half],[0,0],[-half,0],[half,0],[0,half],[0,-half]];
  const y=v.map(([x,z])=>{
   const a=T.x+x*c+z*s,b=T.z-x*s+z*c;
   if(!w.terrain.isLand(a,b)||w.cover.legacyDistance(w.terrain,a,b)<13)return NaN;
   return w.visualGroundHeight(a,b);
  });
  const datum=y[4];
  if(!y.every(h=>Number.isFinite(h)&&h>=1.70&&h<=2.40&&h>=datum-.13&&h<=datum+.13)){hide();return;}
  const m=get();if(!m)return;
  base=datum;owner=tile.geometry;m.position.set(T.x,datum,T.z);if(m.parent!==scene)scene.add(m);sunProof(m,tile.geometry,datum);paintCast(p);
 }, get object(){return asset;},get state(){return {mounted:!!asset&&asset.parent===scene,base,failed};}};
}

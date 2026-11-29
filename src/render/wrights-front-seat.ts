import {Group,LOD,type BufferGeometry,type Scene,type Vector3} from 'three';
import {project} from '../sim/geo.ts';
import type {World} from './world.ts';
import type {createWrightsFrontTower} from './wrights-front-art.ts';
const T=project(-63.49679560590062,46.204465749774684);
const half=1.28,yaw=1.30,reach=1.69;
const B=[T.x-reach,T.z-reach,T.x+reach,T.z+reach] as const;
type Owner=Pick<World,'terrain'|'cover'|'visualGroundHeight'|'rollingCanopyOwner'>;
export const WRIGHTS_FRONT_SITE={id:'wrights-front-bluff',name:"Paul’s Bluff · Wrights Front Range",region:'Queens County',
 lon:-63.495479124571595,lat:46.20364615074078,heading:298,height:42,
 note:"Look right toward the bluff for a short white timber tower with no lantern gallery. Geographic virtual scenery; not a navigation light."} as const;

/** Only primitive casing and its decor. The source seat and surrounding world
 * must already exist, with untouched standard terrain and building roster. */
export function wrightsFront(scene:Scene,w:Owner,load:()=>Promise<typeof createWrightsFrontTower>){
 let make:typeof createWrightsFrontTower|undefined,busy=false,failed=false,asset:LOD|undefined,owner:BufferGeometry|undefined,base:number|undefined;
 function hide(){asset?.removeFromParent();owner=undefined;}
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
  if(tile.geometry===owner&&asset?.parent===scene)return;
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
  base=datum;owner=tile.geometry;m.position.set(T.x,datum,T.z);if(m.parent!==scene)scene.add(m);
 }, get object(){return asset;},get state(){return {mounted:!!asset&&asset.parent===scene,base,failed};}};
}

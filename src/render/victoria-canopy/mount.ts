import {Group,LOD,type BufferGeometry,type Scene,type Vector3} from 'three';
import {project} from '../../sim/geo.ts';
import type {World} from '../world.ts';
import type {Vegetation} from '../vegetation.ts';
import type {makeVictoriaCrown} from './crown.ts';
/** Dated finite canopy envelope outside the registered museum. No baseline
 * crown, hedge, material, ground triangle, light or physics input is modified. */
const O=project(-63.488801871,46.214155380);
const B=[O.x+.55,O.z-11.9,O.x+23.8,O.z+13.5] as const;
type Ground=Pick<World,'rollingCanopyOwner'|'visualGroundHeight'|'terrain'|'cover'>;
type Inventory=Pick<Vegetation,'ordinarySceneryCrownRoster'>;
export function mountVictoriaGroup(scene:Scene,w:Ground,native:Inventory,load:()=>Promise<typeof makeVictoriaCrown>){
 let factory:typeof makeVictoriaCrown|undefined,lod:LOD|undefined,ground:BufferGeometry|undefined,
  stamp:[number,number,number][]=[];
 let pending=false,broken=false,revision=-1,total=-1,clear=false;
 function detach(){if(lod?.parent)lod.removeFromParent();ground=undefined;}
 function vacant(){
  const r=native.ordinarySceneryCrownRoster();if(revision===r.revision&&total===r.total)return clear;
  revision=r.revision;total=r.total;clear=Number.isSafeInteger(total)&&total>0&&r.stems.length>=total*3&&r.shapes.length>=total*4;
  if(clear)for(let k=0;k<total;k++){
   const x=r.stems[k*3],z=r.stems[k*3+2],height=r.shapes[k*4],width=r.shapes[k*4+1];
   // Positive exclusion for BOTH native canopy and appended hedges, beyond the full near-sprite (also shadow) span.
   const dx=Math.max(0,B[0]-x,x-B[2]),dz=Math.max(0,B[1]-z,z-B[3]),radius=Math.hypot(width,Math.max(width,height*1.04))*.5+1;
   if(!Number.isFinite(x+z+height+width)||dx*dx+dz*dz<radius*radius){clear=false;break;}
  }return clear;
 }
 return {update(eye:Pick<Vector3,'x'|'y'|'z'>,host:boolean){
  if(!host||broken||!Number.isFinite(eye.x+eye.y+eye.z)||(eye.x-O.x)**2+(eye.z-O.z)**2>1390**2){detach();return;}
  const q=w.rollingCanopyOwner(B);
  if(!q||q.key!=='12-16'||!vacant()){detach();return;}
  if(lod?.parent===scene&&ground===q.geometry)return;
  if(!factory){if(!pending){pending=true;void load().then(f=>{factory=f;},()=>{broken=true;}).finally(()=>{pending=false;});}return;}
  if(ground!==q.geometry){
   const centerY=w.visualGroundHeight(O.x,O.z);if(!Number.isFinite(centerY)||Math.abs(centerY-2.009)>.13){detach();return;}
   if(!lod){
    let art:LOD|undefined;const samples=new Map<string,[number,number,number]>();
    try{
     art=factory((u,t)=>{const x=O.x+u,z=O.z+t,gr=w.visualGroundHeight(x,z);
      const dry=w.cover.distance(w.terrain,x,z);
      if(!Number.isFinite(gr+dry)||Math.abs(gr-centerY)>.48||w.cover.sample(w.terrain,x,z)!==30||dry<.7)throw Error('unregistered sample');
      samples.set(u+':'+t,[x,z,gr-centerY]);return gr-centerY;
     });
     // Real emitted vertices, including outermost leaf tips. Positive stock dry ground and clearance from protected heritage mass, no 2D bbox inference.
     for(const body of art.children){if(body instanceof Group)continue;
      const p=(body as import('three').Mesh).geometry.getAttribute('position');for(let i=0;i<p.count;i++){
       const x=p.getX(i),z=p.getZ(i),dry=w.cover.distance(w.terrain,O.x+x,O.z+z);if(!Number.isFinite(x+z+dry)||Math.hypot(x,z)<3.64||
        dry<.18||w.cover.sample(w.terrain,O.x+x,O.z+z)!==30)throw Error('unknown footprint');
      }}
    }catch{art?.traverse(o=>{const m=o as import('three').Mesh;m.geometry?.dispose();});broken=true;detach();return;}
    stamp=Array.from(samples.values());lod=art;
   }
   if(stamp.some(([x,z,h])=>{const delta=w.visualGroundHeight(x,z)-centerY-h;return !Number.isFinite(delta)||Math.abs(delta)>.00001;})){detach();return;}
   lod.position.set(O.x,centerY,O.z);ground=q.geometry;
  }
  if(lod&&!lod.parent)scene.add(lod);
 },get object(){return lod;},get state(){return {mounted:!!lod&&lod.parent===scene,loaded:!!factory,pending,broken,clear,revision,total};}};
}

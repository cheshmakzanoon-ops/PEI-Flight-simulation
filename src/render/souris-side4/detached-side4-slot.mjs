/** Scoped draw-lease rehearsal only; never auto-attaches or registers. */
import {Mesh,Scene}from 'three';
export function makeSide4DrawLease(scene,owner,remainder,actor,permit){
 if(!(scene instanceof Scene)||!(owner instanceof Mesh)||!(actor instanceof Mesh)||
  owner.parent!==scene||actor.parent||actor.visible||typeof permit!=='function')return;
 const stock=owner.geometry,mat=owner.material,hook=[owner.onBeforeRender,owner.onAfterRender],local=owner.matrix.clone(),world=owner.matrixWorld.clone();
 let entered=false,retired=false;
 const ready=()=>!retired&&!entered&&owner.parent===scene&&owner.visible&&owner.geometry===stock&&owner.material===mat&&
  owner.onBeforeRender===hook[0]&&owner.onAfterRender===hook[1]&&owner.matrix.equals(local)&&owner.matrixWorld.equals(world)&&
  !actor.parent&&!actor.visible&&!scene.overrideMaterial&&remainder.still()&&permit()===true;
 return {
  draw(paint){
   if(entered)throw Error('reentrant side-4 draw');
   let apply=false;try{apply=ready();}catch{/* Optional authorization cannot cancel stock. */}
   if(!apply){paint();return false;}
   entered=true;
   try{
    owner.geometry=remainder.geometry;
    scene.add(actor);
    actor.visible=true;
    paint();
    return true;
   }finally{
    // Preserve a concurrent foreign mutation instead of forcing stock back
    // over a different approved owner. Never leave our own remainder active.
    if(owner.geometry===remainder.geometry)owner.geometry=stock;
    actor.visible=false;actor.removeFromParent();
    entered=false;
   }
  },
  retire(){retired=true;}
 };
}

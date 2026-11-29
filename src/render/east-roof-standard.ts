import * as T from 'three';
import {prepareEastRim,type EastRimOwner} from './east-roof-rim-geometry.ts';

/** The 2020 corroboration admitted row 49 only; row 48 stays original. Geometry exchange on the original sorted owner. Retain the exact original for rejection, removal and stock comparison. */
export async function installEastRoofs(src:EastRimOwner){
 const m=src.mesh,g=m.geometry,mat=m.material,parent=m.parent;
 if(!src.current()||!parent||m.rotation.x||m.rotation.y||m.rotation.z||m.scale.x!==1||m.scale.y!==1||m.scale.z!==1||
  m.children.length||m.material.side!==T.DoubleSide||m.material.wireframe||m.material.clippingPlanes?.length)return;
 // New tiles may not have passed traversal yet; the world translation must already match their actual signed local origin.
 m.updateWorldMatrix(true,false);
 const b=await prepareEastRim(src,49);
 if(!b)return;
 if(!b.valid()||m.parent!==parent||m.material!==mat||m.geometry!==g||!m.visible){b.dispose();return;}
 const sphere=g.boundingSphere;
 if(!sphere||!b.candidate.boundingSphere||!sphere.center.equals(b.candidate.boundingSphere.center)||
    sphere.radius!==b.candidate.boundingSphere.radius){b.dispose();return;}
 if(g.boundingBox)b.candidate.boundingBox=g.boundingBox.clone();
 m.geometry=b.candidate;m.userData.eastVillageMeasuredRoof49=true;
 let done=false;return ()=>{
  if(done)return;done=true;
  if(m.geometry===b.candidate)m.geometry=g;
  delete m.userData.eastVillageMeasuredRoof49;b.dispose();
 };
}

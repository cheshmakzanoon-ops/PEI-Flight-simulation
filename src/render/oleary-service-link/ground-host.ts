import type { Mesh } from 'three';
import {PINS} from './geometry-custody.ts';
const gpu=PINS.GMatrix;
type OriginalGroundOwner=Readonly<{
 /** In the live caller, World.olearyRenderGround independently verifies the
  * same-runtime original tile coordinates; an offered Mesh isn't its authority. */
 receiver:()=>Mesh|undefined;
}>;
const equal=(x:readonly number[],y:readonly number[])=>x.length===y.length&&x.every((v,i)=>Object.is(v,y[i]));
export function leaseOriginalRuntimeGround(mesh:Mesh,authority:OriginalGroundOwner){
 const parent=mesh.parent,position=mesh.position,rotation=mesh.quaternion,scale=mesh.scale;
 const matrix=mesh.matrix,world=mesh.matrixWorld;
 const {x,y,z}=position;
 if(!parent||!Number.isFinite(x)||!Object.is(y,0)||!Number.isFinite(z))return;
 const cpu=[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
 const current=()=>authority.receiver()===mesh&&mesh.parent===parent&&mesh.position===position&&
   mesh.quaternion===rotation&&mesh.scale===scale&&mesh.matrix===matrix&&mesh.matrixWorld===world&&
   mesh.matrixAutoUpdate&&mesh.matrixWorldAutoUpdate&&rotation.x===0&&rotation.y===0&&rotation.z===0&&rotation.w===1&&
   scale.x===1&&scale.y===1&&scale.z===1&&Object.is(position.x,x)&&Object.is(position.y,y)&&Object.is(position.z,z)&&
   equal(matrix.elements,cpu)&&equal(world.elements,cpu);
 if(!equal(cpu.map(Math.fround),gpu)||!current())return;
 // Literal raw CPU equality implies unchanged submitted F32 values without a
 // new allocation or digest per frame; all typed source lanes are separately held.
 return Object.freeze({current});
}

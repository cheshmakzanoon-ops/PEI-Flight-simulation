import {writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {finishedEnvelope,FRONT_MAX_OUTSET,RETURN_JOINERY,RETURN_MAX_OUTSET,INSET} from './envelope.ts';
import {closedSourceMeshes} from './envelope-core.ts';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {onlyGLB} from './pack-glb.mjs';
export function createEnvelopeGLB(mode){
 assert(mode==='finish'||mode==='control');
 const m=mode==='finish'?finishedEnvelope():closedSourceMeshes();
 try{
  const result=onlyGLB(m);
  const base={...result.receipt,mode,schema:'pei-detached-envelope-three-1',specimen:17,originalRange:S.oldSpan,
    roof:{triangles:S.roofTriangles.length,flatLocalY:S.roofY,originalGeometry:true},
    plan:{sides:S.corners.length,areaM2:S.preservedPlanAreaM2,toes:S.corners.map(q=>q.toe)},
    custody:{signedSourceAllPosition:S.archivePosition,selectedPosition:S.observedSelectedPosition,canonicalManifest:S.priorOwnerSHA256,
      virtualOutlineOnly:true,measuredOpenings:false,survey:false},
    additions:mode==='finish'?{
     retainedEarlierFront:modelFront(m),separateIllustrativeReturns:RETURN_JOINERY.length,recessM:INSET,
     oldFrontMaxAccessoryProjectionM:FRONT_MAX_OUTSET,newReturnMaxAllowedProjection:RETURN_MAX_OUTSET,
     newDetailSupports:m.pads.length,layout:m.layout
    }:null};
  return {...result,receipt:base};
 }finally{m.dispose();}
}
function modelFront(m){return {positions:m.front.mesh.geometry.attributes.position.count,openings:m.front.openings.length,modelRef:'Exact independent finish /17'};}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,out]=process.argv.slice(2);assert(out);
 const {bytes,receipt}=createEnvelopeGLB(mode);write(out,bytes,{flag:'wx'});console.log(JSON.stringify(receipt,null,2));
}

import {writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {finishedEnvelope,FRONT_MAX_OUTSET,RETURN_JOINERY,RETURN_MAX_OUTSET,INSET} from './envelope.ts';
import {closedSourceMeshes,EAVE,RIDGE} from './envelope-core.ts';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {onlyGLB} from './pack-glb.mjs';
export function createEnvelopeGLB(mode){
 assert(mode==='finish'||mode==='control');
 const m=mode==='finish'?finishedEnvelope():closedSourceMeshes();
 try{
  const result=onlyGLB(m),base={...result.receipt,mode,schema:'pei-detached-gabled-envelope-three-1',specimen:177,originalRange:S.oldSpan,
    roof:{originalGable:true,originalSlopeTriangles:4,originalGableInfillTriangles:2,originalCapWindingReversedForExterior:true,
      exactLocalEaveY:EAVE,exactLocalRidgeY:RIDGE,areaM2:S.preservedRoofAreaM2},
    plan:{lowerWalls:S.corners.length,areaM2:S.preservedPlanAreaM2,toes:S.corners.map(q=>q.toe)},
    custody:{signedSourceAllPosition:S.archivePosition,selectedPosition:S.originalSelectedPosition,canonicalManifest:S.priorOwnerSHA256,
      virtualOutlineOnly:true,measuredOpenings:false,realPropertyIdentity:false,portableWorldAnchor:false,survey:false},
    additions:mode==='finish'?{
     retainedEarlierPanel:{positions:m.front.mesh.geometry.attributes.position.count,recesses:m.front.openings.length,
       honestPlacement:'one lateral reflection to seat the reversed inherited toe endpoints',
       reliefAndMapImagesPreserved:true},illustrativeWindows:RETURN_JOINERY.filter(p=>p.profile!=='entry').length,
     illustrativeEntries:RETURN_JOINERY.filter(p=>p.profile==='entry').length,recessM:INSET,
     inheritedFrontMaxProjectionM:FRONT_MAX_OUTSET,newReturnMaxAllowedOutsetM:RETURN_MAX_OUTSET,allNewDetailSupports:m.pads.length,
     perSide:m.bodyGroups,layout:m.layout}:null};
  return {...result,receipt:base};
 }finally{m.dispose();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,out]=process.argv.slice(2);assert(out);
 const {bytes,receipt}=createEnvelopeGLB(mode);write(out,bytes,{flag:'wx'});console.log(JSON.stringify(receipt,null,2));
}

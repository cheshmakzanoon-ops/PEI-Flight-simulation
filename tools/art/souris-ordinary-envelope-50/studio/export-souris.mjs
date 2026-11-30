import assert from 'node:assert/strict';
import {writeFileSync as write} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {shellControl,EDGES,TOP} from './shell.ts';
import {finishSouris,OPENINGS,MAX_PAD,RECESS} from './specimen.ts';
import {ENTRY} from './entry.ts';
import {SHELL as S} from './exact-shell.generated.ts';
import {onlyGLB} from './pack-glb.mjs';
export function serializeSouris(mode){
 assert(mode==='finish'||mode==='control');
 const scene=mode==='finish'?finishSouris():shellControl(),art=mode==='finish';
 try{
  const b=onlyGLB(scene);
  return {...b,receipt:{...b.receipt,mode,schema:'pei-souris-ordinary-detached-1',specimen:'q130331/50',
    buildingUseVerified:false,realLandmarkIdentity:false,realMaterialsVerified:false,approvedGameplay:false,worldAnchor:false,native:false,
    original:{signedWholePosition:S.signedNativePosition,originalRowPosition:S.selectedPosition,originalRowSpan:S.oldSpan,
      stockWalls:6,stockCapTriangles:4,stockFlatCap:true,originalPlanAreaM2:S.areaM2,roofY:TOP,toeRangeM:S.toeRangeM,
      priorCrockettIndexOmissionUnmodified:true},
    studioRoles:{primaryOldVisibleSide:4,secondaryStreetSide:3,virtualNamedRouteContextOnly:true,notAddressed:true},
    authored:art?{closedOwningWallPrisms:true,recessM:RECESS,maxOutwardTrimM:MAX_PAD,
     openingStyles:[...new Set(OPENINGS.map(q=>q.style))],perSide:EDGES.map(e=>OPENINGS.filter(q=>q.side===e.i).length),
     illustratedEntry:ENTRY,entryGradeAuthority:'signed original Standard N112 CPU reconstruction only',
     backingOpaque:true,glareOptInInModel:true,maps:6,photoPixels:0,layout:scene.layout}:null}};
 }finally{scene.dispose();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,out]=process.argv.slice(2);assert(out);
 const {bytes,receipt}=serializeSouris(mode);write(out,bytes,{flag:'wx'});console.log(JSON.stringify(receipt,null,2));
}

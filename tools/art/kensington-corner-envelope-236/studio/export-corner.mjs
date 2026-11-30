import {writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {shellControl,EDGES,TOP} from './shell.ts';
import {finishedCorner,OPENINGS,MAX_PAD,RECESS} from './specimen.ts';
import {SHELL as S} from './exact-shell.generated.ts';
import {onlyGLB} from './pack-glb.mjs';
export function serializeCorner(mode){
 assert(mode==='finish'||mode==='control');
 const scene=mode==='finish'?finishedCorner():shellControl();
 try{
  const b=onlyGLB(scene);
  return {...b,receipt:{...b.receipt,mode,schema:'pei-kensington-corner-detached-1',specimen:'q032122/236',
   buildingUseVerified:false,realLandmarkIdentity:false,approvedGameplay:false,worldAnchor:false,native:false,
   original:{same28TrianglesInControlWithoutFloor:true,signedWholeMeshPosition:S.signedNativePosition,
    originalRowPosition:S.selectedPosition,originalRowSpan:S.oldSpan,stockWalls:10,stockCapTriangles:8,
    originalVirtualPlanAreaM2:S.areaM2,roofY:TOP,toeRangeM:S.toeRangeM},
   studioRoles:{visuallyProminentOldWallSides:[5,3],roadFacingSide:8,adjacentOldCorner:7,
    abstractRoadCornerIllustration:true,notAddressed:true},
   authored:mode==='finish'?{wallUnderlayPreserved:true,unchangedFlatCapGeometry:true,
    deeperRecessM:RECESS,maxOutsideTrimM:MAX_PAD,
    windows:OPENINGS.filter(x=>x.style!=='entry').length,entries:1,wholeSideCounts:EDGES.map(e=>OPENINGS.filter(q=>q.side===e.i).length),
    physicallyOpensInsideOwnOriginalWall:true,layout:scene.layout,backedOpaquePBR:true,photos:0}:null}};
 }finally{scene.dispose();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,out]=process.argv.slice(2);assert(out);
 const {bytes,receipt}=serializeCorner(mode);write(out,bytes,{flag:'wx'});console.log(JSON.stringify(receipt,null,2));
}

import {BufferAttribute,BufferGeometry,FrontSide,Group,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {MUSEUM_PROFILE as S} from './museum-profile.generated.ts';

/** This is an explicitly one-owner detached creation, even when called by a
 * studio renderer. The numeric provenance is not a site or install permit. */
export const MUSEUM_ROOF_CORE='museum-109783' as const;
export const MUSEUM_CORE_SIGNATURE=Object.freeze({
 profile:'detached-mair-109783-roof-core-museum-only-v1',
 use:'detached-historical-interior-planes-only',
 pitch:S.sourcePins['MAIR-HISTORICAL-ROOF-FIRST.json'],
 support:S.sourcePins['CORE-SUPPORT.json'],
 pairedHold:S.sourcePins['EXTENT-NEGATIVE.json'],
});
export const MUSEUM_CORE_ROLES=['negative-cross-fall','positive-cross-fall'] as const;
type Role=typeof MUSEUM_CORE_ROLES[number];
type Part=Mesh<BufferGeometry,MeshStandardMaterial>;
const sigkeys=Object.keys(MUSEUM_CORE_SIGNATURE).sort().join();
function valid(a:unknown){
 if(!a||typeof a!=='object'||Object.keys(a).sort().join()!==sigkeys)return false;
 return Object.entries(MUSEUM_CORE_SIGNATURE).every(([k,v])=>Object.hasOwn(a,k)&&(a as Record<string,unknown>)[k]===v);
}
const asM=(i:number)=>i*S.fixedGridM;
const [x0,x1,z0,z1]=S.selectedCellSpan.map(asM);
const [spanDown0,spanDown1]=S.fallSlopesMagnitude;
const f0=S.signedCoreRidgeCenterY,along=S.signedAlongRise;
const cast=()=>({worldAnchor:false,mountAuthority:false,metres:true,analysisBoundaryNotEave:true});
function part(which:0|1,material:MeshStandardMaterial):Part{
 const zLow=which===0?z0:0,zHigh=which===0?0:z1,dz=which===0?spanDown0:-spanDown1;
 const role:Role=MUSEUM_CORE_ROLES[which],rows=[zLow,zHigh],xs=[x0,0,x1];
 const normal=new Vector3(-along,1,-dz).normalize().toArray();
 const positions=[],normals=[],uv=[],indices=[];
 for(const z of rows)for(const x of xs){
  // At the hinge use the same exact arithmetic in both surfaces. Three will
  // quantize both copies identically, preserving a hard crease not a gap.
  const ridge=f0+along*x,y=z===0?ridge:ridge+dz*z;
  positions.push(x,y,z);normals.push(...normal);uv.push((x-x0)/(x1-x0),(z-z0)/(z1-z0));
 }
 for(let i=0;i<2;i++)indices.push(i,3+i,4+i,i,4+i,1+i);
 const g=new BufferGeometry();
 g.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
 g.setAttribute('normal',new BufferAttribute(new Float32Array(normals),3));
 g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
 g.setIndex(new BufferAttribute(new Uint16Array(indices),1));
 g.computeBoundingBox();g.computeBoundingSphere();
 const m=new Mesh(g,material);m.name=role+' | open modeled roof interior';
 const horizontalWidth=x1-x0,halfDepth=zHigh-zLow,plan=horizontalWidth*halfDepth;
 m.userData={role,...cast(),sourcePlanLabel:109783,edgeAuthority:'none',overhang:false,trueRoofCornersNotRepresented:true,
  fixture:{
   axis:'X hinge / Y relative / Z cross-slope',vertices:6,triangles:4,
   segmentXLocalM:[x0,0,x1],crossRangeLocalM:[zLow,zHigh],
   splitIsTriangulationOnly:true,hasSideOrUndersideSurface:false,
   relativeHingeAtCenterY:f0,alongRisePerM:along,crossRisePerM:dz,
   pitchMagnitudeDegrees:Math.atan(Math.abs(dz))*180/Math.PI,
   acrossSlopeFallOverLocalClipM:halfDepth*Math.abs(dz),
   chartAreaM2:plan,slopeAreaM2:plan*Math.hypot(1,along,dz),
  }};
 return m;
}

/** Original frozen 68 m² horizontal support, two halves of the same museum
 * roof prediction. No function in this module positions it in the game,
 * supplies a nearby building, or generates a fit from source points. */
export function makeMairMuseumRoofCore(which:unknown=MUSEUM_ROOF_CORE,evidence:unknown=MUSEUM_CORE_SIGNATURE){
 if(which!==MUSEUM_ROOF_CORE||!valid(evidence))return;
 if(x0!==-6||x1!==2||z0!==-4||z1!==4.5||(x1-x0)*(z1-z0)!==68||
    S.planLabel!==109783||!S.independentNeighborAbsent||!S.pairedStudyHold)return;
 const material=new MeshStandardMaterial({color:0x686b69,roughness:.94,metalness:0,side:FrontSide,transparent:false,opacity:1});
 material.name='Neutral rough study finish (not observed present material)';
 const a=part(0,material),b=part(1,material),group=new Group();
 group.name='Museum locator 109783 | detached modeled 2020 inner roof core only';
 group.userData={...cast(),sourcePlanLabel:109783,currentGeometryClaim:false,
  pairWithNeighbor:false,independentNeighborAbsent:true,notActualMaterial:true,
  capNotVolume:true,receipt:MUSEUM_CORE_SIGNATURE.support,
  size:{widthAlongHingeM:x1-x0,horizontalDepthAcrossM:z1-z0,chartedAreaM2:S.enclosedPlanAreaM2},
  sharedHinge:{fromX:x0,toX:x1,signedZ:0,historicalRelativeCenterY:f0,slopeAlong:along},
  datum:S.yZeroMeaning,independentNearbyAsset:null};
 group.add(a,b);group.updateMatrixWorld(true);
 let gone=false;
 const dispose=()=>{if(gone)return;gone=true;group.removeFromParent();a.geometry.dispose();b.geometry.dispose();material.dispose();group.clear();};
 return {group,parts:[a,b] as const,dispose};
}

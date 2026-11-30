/** Independent stock-only diagnostic: no dependence on artist material/media. */
const TERMINAL='#include <dithering_fragment>';
const COMMON='#include <common>';
const exact=(s:string,a:string)=>s.indexOf(a)!==-1&&s.indexOf(a)===s.lastIndexOf(a);
export const ROAD_ROLE_LOW=[12,237,103] as const;
export const ROAD_ROLE_HIGH=[243,23,195] as const;
export function cityStockMarker(fragment:string){
 if(![TERMINAL,COMMON,'varying vec2 vRoadSurface,vRoadWorld;','flat in vec2 vCrossingStyle;',
  'float crossingAmount=0.;','float victoriaBlend='].every(k=>exact(fragment,k)))return;
 return fragment
 .replace(COMMON,COMMON+'\nuniform int cityOldMarker;')
 .replace(TERMINAL,TERMINAL+`
 if(cityOldMarker!=0&&abs(vRoadSurface.y-(64./127.))<.001&&vCrossingStyle.y<.5&&
    victoriaBlend<.001&&distance(vRoadWorld,cameraPosition.xz)<425.){
  gl_FragColor.rgb=(cityOldMarker==1?vec3(12.,237.,103.):vec3(243.,23.,195.))/255.;
 }`);
}

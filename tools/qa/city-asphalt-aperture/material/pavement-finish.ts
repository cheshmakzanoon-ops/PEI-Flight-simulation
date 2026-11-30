/** Detachable generic city road material. Not a source of individual patches,
 * specifications, lane paint, road width, elevation, or actual street care. */
export const CITY_PAVEMENT_GLSL=/* glsl */`
uniform float citySurfaceGain;
vec2 cityFade(float widthPixels,float spread,float masked){
 float inlay=(1.-smoothstep(6.0,18.0,widthPixels))*(1.-smoothstep(.55,1.10,spread));
 return vec2(inlay*masked,1.-smoothstep(.078,.39,widthPixels));
}
float citySealedArea(vec2 p,float footprint){
 // Derivative-limited antialiasing: individually diffuse asphalt repairs
 // read as coherent masses at flight scale, not narrow invented lane stripes.
 vec2 a=vec2(.934*p.x+.358*p.y,-.358*p.x+.934*p.y);
 vec2 b=vec2(.631*a.x,.836*a.y);
 float broad=roadNoise(b*.071);
 float sided=roadNoise(b*.27+vec2(3.92,17.55));
 float base=.72*broad+.28*sided;
 float softness=clamp(.05+footprint*.087,.05,.31);
 return smoothstep(.62-softness,.73+softness,base);
}
vec4 cityAsphalt(vec3 old,vec2 pos,vec2 rw,float footprint,float crossPx,float skip){
 // Existing paved interval excludes bridges, gravel, dirt, and explicit
 // special surfacing outside the class. Preserve original coverage.
 if(citySurfaceGain<=0.||skip>.001||rw.y<.22||rw.y>=.76||abs(rw.y-(84./127.))<.001)return vec4(old,0.);
 vec2 gain=cityFade(footprint,crossPx,clamp(citySurfaceGain,0.,1.));
 if(gain.x<=.0)return vec4(old,0.);
 float edge=abs(rw.x);
 float fatigue=roadNoise(pos*.038+vec2(42.78,18.32));
 float mutedGrain=roadNoise(pos*.241+vec2(18.7,0.37));
 float repairs=citySealedArea(pos,footprint);
 float boundaries=(1.-smoothstep(.12,.76,crossPx));
 float gutter=smoothstep(.77,.98,edge)*boundaries;
 // No paired grooves or fake parallel paint along the mapped lanes.
 float usePatch=smoothstep(.53,.82,.63*fatigue+.37*mutedGrain);
 float heterogeneousUse=usePatch*(.45+.55*smoothstep(.15,.86,edge))*boundaries;
 float fineMaterial=(roadNoise(pos*2.05)-.5)*gain.y;
 // Use the existing old seeded surface as pigment basis. Distinguish ink
 // dark road from relatively lighter aged shoulder without a new stripe.
 vec3 coherent=old*(.87+.125*(fatigue-.5)+.072*(mutedGrain-.5)+.096*fineMaterial);
 vec3 cementMix=coherent*vec3(.82,.85,.89);
 coherent=mix(coherent,cementMix,repairs*.68);
 coherent*=1.-(.032+.035*fatigue)*heterogeneousUse;
 coherent=mix(coherent,old*vec3(1.02,1.025,1.00),gutter*.41);
 return vec4(mix(old,coherent,gain.x),(.36+.35*repairs)*gain.x);
}
`;
export type CityPavementMaterialOptions={
 artisticPavers:boolean; authoredAsphaltPilot?:boolean;
};
const anchorCommon='#include <common>';
const anchorColour='#include <color_fragment>';
const anchorRough='#include <roughnessmap_fragment>';
const once=(s:string,x:string)=>s.indexOf(x)!==-1&&s.indexOf(x)===s.lastIndexOf(x);

export function cityPavementVariant(fragment:string,{artisticPavers,authoredAsphaltPilot}:CityPavementMaterialOptions){
 if(authoredAsphaltPilot)return;
 const regular='float px=length(fwidth(vRoadWorld));';
 const core='float edgePx=fwidth(vRoadSurface.x);';
 const rough='float roadPaveRough=.98;';
 const exits='#include <alphatest_fragment>';
 if(![anchorCommon,anchorColour,anchorRough,exits,regular,core,rough,'void main() {'].every(x=>once(fragment,x)))return;
 const hasCrossings=fragment.includes('flat in vec2 vCrossingStyle;');
 const ordinaryMask=artisticPavers?'victoriaBlend':'0.';
 const metal='#include <metalnessmap_fragment>';
 if(!once(fragment,metal)||artisticPavers&&!fragment.includes('if(victoriaBlend>.0001)'))return;
 if(fragment.includes('crossingAmount')&&(!hasCrossings||!once(fragment,'float crossingAmount=0.;')))return;
 const masking=hasCrossings?'max('+ordinaryMask+',step(.5,vCrossingStyle.y))':ordinaryMask;
 // Intentionally placed after the existing pavement and paver reflectance
 // so it is not silently overwritten when the original streamed map is ready.
 // The slope, shadows, classification, alpha and index positions are untouched.
 return fragment
 .replace('void main() {',CITY_PAVEMENT_GLSL+'\nvoid main() {')
 .replace(exits,`
  vec4 city=cityAsphalt(diffuseColor.rgb,vRoadWorld,vRoadSurface,px,edgePx,${masking});
  if(city.a>0.){
   float cityReach=1.-smoothstep(292.,425.,distance(vRoadWorld,cameraPosition.xz));
   if(cityReach>0.)diffuseColor.rgb=mix(diffuseColor.rgb,city.rgb,cityReach);
   city.a*=cityReach;
  }
  `+exits)
 .replace(metal,'if(city.a>0.)roughnessFactor=mix(roughnessFactor,max(.81,roughnessFactor-.047),city.a);\n'+metal);
}

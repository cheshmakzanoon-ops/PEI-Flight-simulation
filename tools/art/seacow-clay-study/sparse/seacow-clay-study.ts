/** Original red-clay till, detached Seacow Head east/SE-facing historical reach.
 * The holder must pin the existing submitted dry curtain; never use this
 * material to reclassify a bank, make water opaque, or invent a rock wall.
 */
export const SEACOW_TILL_STUDY=Object.freeze({
 route:'seacow-head-coast',
 terrainTile:'8-14',
 sourceCurtain:'-4,1',
 reference:'https://www.pc.gc.ca/apps/dfhd/page_hl_eng.aspx?id=16732',
 historicalSourceRecord:76706,
 geodeticBounds:[-63.80897680,46.31470210,-63.80544677,46.31549624],
});
export const seacowTillGLSL=/* glsl */`
 uniform vec4 scTillRect;
 uniform float scTillReady;

 // Ordinary floating-point metre coordinates around the signed art owner.
 float scTillHash(vec3 a){
  a=fract(a*vec3(.10383,.11903,.13732));
  a+=dot(a,a.zxy+19.456);
  return fract((a.x+a.y)*a.z);
 }
 float scTillNoise(vec3 q){
  vec3 i=floor(q),h=fract(q);
  h=h*h*(3.-2.*h);
  vec4 a=vec4(scTillHash(i),scTillHash(i+vec3(1.,0.,0.)),
              scTillHash(i+vec3(0.,1.,0.)),scTillHash(i+vec3(1.,1.,0.)));
  i.z+=1.;
  vec4 b=vec4(scTillHash(i),scTillHash(i+vec3(1.,0.,0.)),
              scTillHash(i+vec3(0.,1.,0.)),scTillHash(i+vec3(1.,1.,0.)));
  vec4 k=mix(a,b,h.z);
  return mix(mix(k.x,k.y,h.x),mix(k.z,k.w,h.x),h.y);
 }
 float scTillCoverage(vec3 worldPos,vec3 face,float d){
  vec2 fromLo=worldPos.xz-scTillRect.xy;
  vec2 fromHi=scTillRect.zw-worldPos.xz;
  float edge=min(min(fromLo.x,fromLo.y),min(fromHi.x,fromHi.y));
  return scTillReady*smoothstep(.3,9.4,edge)
    *smoothstep(1.30,2.24,worldPos.y)*(1.-smoothstep(.30,.59,abs(face.y)))
    *(1.-smoothstep(555.,960.,d));
 }
 vec3 scTillShade(vec3 worldPos,vec3 face,vec3 dx,vec3 dy,vec3 sunDir,float d){
  vec3 p=vec3(worldPos.x-scTillRect.x,worldPos.y,worldPos.z-scTillRect.y);
  const vec2 BANK_AXIS=vec2(.942,-.336);
  const vec2 BANK_SIDE=vec2(.336,.942);
  float along=dot(p.xz,BANK_AXIS),side=dot(p.xz,BANK_SIDE);
  // Natural gullies run down hill, with deflection and unequal lateral gaps.
  // Per-rill broadening is a shading cue, not a terrain or vegetation edit.
  float wind=scTillNoise(vec3(along*.26,p.y*.11,side*.17));
  float larger=scTillNoise(vec3(along*.073,p.y*.22,side*.107));
  float shifted=along+.31*(wind-.5)+.071*p.y+.36*(larger-.5);
  float channel=shifted/1.87,seed=floor(channel),cell=fract(channel);
  float split=scTillHash(vec3(seed,28.1,14.7));
  float count=.29+.38*split;
  float phase=abs(cell-count);
  float pAlong=max(abs(dot(dx.xz,BANK_AXIS)),abs(dot(dy.xz,BANK_AXIS)));
  float footprint=max(length(dx),length(dy));
  float visible=1.-smoothstep(.14,.88,footprint);
  float channelBlur=.069*pAlong;
  float scallop=(1.-smoothstep(.028,.123+channelBlur,phase))
    *smoothstep(.22,.77,wind+.24*(larger-.5))*visible;
  float leftShoulder=(1.-smoothstep(.031,.105+channelBlur,abs((cell-count)-.107)))
    *smoothstep(.44,.93,larger+.24*split)*visible;
  // Dome-shaped aggregates are irregularly distributed. Heavier rounded
  // inclusions vary from brick-red to cool grey, never bright white pinholes.
  const vec3 CL_FREQ=vec3(2.5,3.0,2.8);
  vec3 localDx=vec3(dot(dx.xz,BANK_AXIS),dx.y,dot(dx.xz,BANK_SIDE));
  vec3 localDy=vec3(dot(dy.xz,BANK_AXIS),dy.y,dot(dy.xz,BANK_SIDE));
  float clodScale=max(length(localDx*CL_FREQ),length(localDy*CL_FREQ));
  float clod=.5;
  float clodVisible=1.-smoothstep(.28,.79,clodScale);
  if(clodVisible>.001)
   clod=mix(.5,scTillNoise(vec3(along,p.y,side)*CL_FREQ),clodVisible);
  float fleck=scTillNoise(vec3(along*6.1+7.3,p.y*6.7+13.1,side*5.8+4.6));
  float nearGrain=(1.-smoothstep(.085,.36,footprint))*(1.-smoothstep(125.,380.,d));
  float clast=smoothstep(.69,.88,clod)*smoothstep(.42,.79,fleck)
    *smoothstep(.31,.67,larger)*nearGrain;
  float finePhase=(fleck-.5)*nearGrain;
  float materialPatch=.51*larger+.29*wind+.20*clod;
  vec3 clay=mix(vec3(.169,.068,.044),vec3(.309,.142,.091),
                smoothstep(.12,.91,materialPatch));
  float dampStreak=1.-smoothstep(1.60,3.55,p.y+larger*.77);
  vec3 damp=mix(vec3(.087,.043,.035),vec3(.158,.077,.055),wind);
  clay=mix(clay,damp,dampStreak*.46);
  clay=mix(clay,vec3(.17,.14,.118)*(1.+.26*(fleck-.48)),clast*.72);
  float lighting=.81+.24*clamp(dot(face,sunDir),0.,1.);
  // Face normal sign is fixed by the actual coast, never by the camera side.
  return clay*(lighting-.27*scallop+.11*leftShoulder+.22*finePhase);
 }`;

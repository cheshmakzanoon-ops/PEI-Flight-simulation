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
 // Analytic derivative of the same signed noise, for continuous screen
 // footprints even when ridge code runs only under a varying dry mask.
 vec4 scTillNoiseDifferential(vec3 q){
  vec3 i=floor(q),f=fract(q),h=f*f*(3.-2.*f),ds=6.*f*(1.-f);
  vec4 a=vec4(scTillHash(i),scTillHash(i+vec3(1.,0.,0.)),
              scTillHash(i+vec3(0.,1.,0.)),scTillHash(i+vec3(1.,1.,0.)));
  i.z+=1.;
  vec4 b=vec4(scTillHash(i),scTillHash(i+vec3(1.,0.,0.)),
              scTillHash(i+vec3(0.,1.,0.)),scTillHash(i+vec3(1.,1.,0.)));
  vec4 k=mix(a,b,h.z),z=b-a;
  float lo=mix(k.x,k.y,h.x),hi=mix(k.z,k.w,h.x);
  return vec4(mix(lo,hi,h.y),ds.x*mix(k.y-k.x,k.w-k.z,h.y),ds.y*(hi-lo),
   ds.z*mix(mix(z.x,z.y,h.x),mix(z.z,z.w,h.x),h.y));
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
  // Broad mottling plus a handful of broken, asymmetric runoff rills.
  // The old equally spaced vertical groove train is intentionally gone.
  vec3 local=vec3(along,p.y,side);
  vec3 localDx=vec3(dot(dx.xz,BANK_AXIS),dx.y,dot(dx.xz,BANK_SIDE));
  vec3 localDy=vec3(dot(dy.xz,BANK_AXIS),dy.y,dot(dy.xz,BANK_SIDE));
  const vec3 freqW=vec3(.23,.14,.12),freqL=vec3(.047,.147,.079),freqD=vec3(.11,.29,.101);
  vec4 wD=scTillNoiseDifferential(local*freqW),lD=scTillNoiseDifferential(local*freqL);
  vec4 dD=scTillNoiseDifferential(local*freqD+vec3(3.17,4.14,18.1));
  float wind=wD.x,larger=lD.x,drift=dD.x;
  float warped=along+1.41*(larger-.5)+.98*(drift-.5)+.069*p.y;
  vec3 warpG=vec3(1.,.069,0.)+1.41*lD.yzw*freqL+.98*dD.yzw*freqD;
  float grid=floor(warped/5.35);
  float footprint=max(length(dx),length(dy));
  float visible=1.-smoothstep(.29,1.28,footprint);
  float scallop=0., shoulder=0.;
  for(int j=-1;j<=1;j++){
   float cell=grid+float(j);
   float key=scTillHash(vec3(cell,26.37,8.42));
   float enabled=smoothstep(.35,.81,key);
   float h0=scTillHash(vec3(cell,14.7,55.21));
   float h1=scTillHash(vec3(cell,11.51,29.7));
   float x=(cell+.02+.97*h0)*5.35;
   // A pulse wanders, widens, and erodes out rather than reaching the
   // full top and base. Neighboring old quads share world-space centres.
   float center=x+(wind-.5)*(.21+.79*key)+.14*sin(p.y*.31+6.283*h1);
   float start=1.46+2.55*h1, end=start+1.45+4.31*h0;
   float cropped=smoothstep(start-.30,start+.80,p.y)*(1.-smoothstep(end-.87,end+.62,p.y));
   float lip=smoothstep(.20,.78,larger+.22*(h0-.5));
   float width=(.16+.42*h1+.20*drift)*(1.+.4*cropped);
   vec3 centerG=(.21+.79*key)*wD.yzw*freqW+vec3(0.,.0434*cos(p.y*.31+6.283*h1),0.);
   vec3 phaseGradient=warpG-centerG;
   float blur=.33*max(abs(dot(phaseGradient,localDx)),abs(dot(phaseGradient,localDy)));
   float shape=(1.-smoothstep(width*.19,width+blur,abs(warped-center)))
     *enabled*cropped*visible*lip;
   scallop=max(scallop,shape);
   shoulder=max(shoulder,(1.-smoothstep(width*.26,width+blur,abs(warped-center-width*.84)))
      *enabled*cropped*visible*max(0.,wind-.25));
  }
  // Dome-shaped aggregates are irregularly distributed. Heavier rounded
  // inclusions vary from brick-red to cool grey, never bright white pinholes.
  const vec3 CL_FREQ=vec3(2.5,3.0,2.8);
  float clodScale=max(length(localDx*CL_FREQ),length(localDy*CL_FREQ));
  float clod=.5;
  float clodVisible=1.-smoothstep(.28,.79,clodScale);
  if(clodVisible>.001)
   clod=mix(.5,scTillNoise(vec3(along,p.y,side)*CL_FREQ),clodVisible);
  float fleck=scTillNoise(vec3(along*6.1+7.3,p.y*6.7+13.1,side*5.8+4.6));
  vec3 fleckFreq=vec3(6.1,6.7,5.8);
  float fleckFoot=max(length(localDx*fleckFreq),length(localDy*fleckFreq));
  float nearGrain=(1.-smoothstep(.28,.72,fleckFoot))*(1.-smoothstep(125.,380.,d));
  float clast=smoothstep(.69,.88,clod)*smoothstep(.42,.79,fleck)
    *smoothstep(.31,.67,larger)*nearGrain;
  float finePhase=(fleck-.5)*nearGrain;
  float materialPatch=.56*larger+.29*wind+.15*clod;
  vec3 clay=mix(vec3(.201,.086,.057),vec3(.321,.153,.101),
                smoothstep(.12,.91,materialPatch));
  float dampStreak=1.-smoothstep(1.60,3.55,p.y+larger*.96);
  vec3 damp=mix(vec3(.087,.043,.035),vec3(.158,.077,.055),wind);
  clay=mix(clay,damp,dampStreak*(.19+.25*drift));
  clay=mix(clay,vec3(.17,.14,.118)*(1.+.26*(fleck-.48)),clast*.72);
  float lighting=.81+.24*clamp(dot(face,sunDir),0.,1.);
  // Face normal sign is fixed by the actual coast, never by the camera side.
  return clay*(lighting-.25*scallop+.12*shoulder+.22*finePhase);
 }`;

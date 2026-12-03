const BANK_VERTICES=8424;
export const detachedPavedWindows=Object.freeze([
  Object.freeze([1554,1564] as const), // Pond Street context, verified existing R owner
  Object.freeze([372,378] as const),  // Hebrew Avenue branch 12787, not 12823
  Object.freeze([746,754] as const),  // Belmont Crescent to known junction
]);
function unique(s:string,k:string,v:string){
 return s.split(k).length===2?s.replace(k,()=>v):undefined;
}
export function trialPavedSource(v:string,f:string,n:number){
 if(n!==BANK_VERTICES||v.includes('cohortPaved')||
    f.includes('cohortPaved')||!v.includes('attribute vec2 roadSurface;')||!f.includes('float roadNoise(vec2 p){')||
    !f.includes('float px=length(fwidth(vRoadWorld));')||!f.includes('vRoadSurface.y')||
    f.includes('vCrossingStyle'))return;
 const select=detachedPavedWindows.map(([a,b],i)=>`(gl_VertexID>=${a*3}&&gl_VertexID<${b*3})?${i+1}:`).join('')+'0';
 const head=unique(v,'#include <common>','#include <common>\nflat out int cohortPaved;');
 const vertex=head&&unique(head,'#include <begin_vertex>',`#include <begin_vertex>\ncohortPaved=${select};`);
 const J0='vec2(72571.355590,16008.307671)',J1='vec2(72607.434008,15960.508405)';
 const deck=`
 flat in int cohortPaved;
 uniform float cohortPavedGain;
 float roadNoise(vec2 p);
 vec3 cohortSurface(vec3 stock, vec2 q, float edge, float px) {
   vec2 origin=${J0};
   vec2 p=q-origin;
   vec2 join2=${J1}-origin;
   float atJoin=smoothstep(2.0,9.3,min(length(p),length(p-join2)));
   // A captured common prefix may end before the mapped road. Fade toward
   // the actual stock terminal cross-section instead of leaving an optical seam.
   if(cohortPaved==1)atJoin*=smoothstep(.04,9.1,
      dot(vec2(72719.3155,16008.308)-q,vec2(.8671,.4981)));
   if(cohortPaved==3)atJoin*=smoothstep(.04,9.1,
      dot(vec2(72615.8775,16046.1025)-q,vec2(.4172,.9088)));
   // The old pale rails are partly a palette contrast, not an input
   // lane/shoulder marking. Keep the original coverage; tint almost the
   // entire already-paved cross-section rather than drawing a dark core.
   float broad=roadNoise(p*.061+vec2(2.7,6.4))-.5;
   vec2 warp=6.9*vec2(broad,roadNoise(p*.052-vec2(8.3,4.4))-.5);
   vec2 rotated=mat2(.914,-.406,.406,.914)*(p+warp);
   float abrasion=roadNoise(rotated*.139+vec2(12.1,-8.3))-.5;
   float med=1.-smoothstep(1.25,4.1,px);
   float fine=1.-smoothstep(.15,.65,px);
   float across=1.-.36*smoothstep(.78,1.03,abs(edge)+.035*broad);
   float gain=.856+.196*broad+.142*med*abrasion+.047*fine*(roadNoise(p*1.51)-.5);
   float luma=dot(stock,vec3(.2126,.7152,.0722));
   vec3 mineral=mix(stock,luma*vec3(.987,1.003,1.018),.24)*gain;
   return mix(stock,mineral,clamp(cohortPavedGain,0.,1.)*across*atJoin*(1.-smoothstep(4.8,8.8,px)));
 }`;
 const prep=unique(f,'#include <common>','#include <common>'+deck);
 const fragment=prep&&unique(prep,'#include <roughnessmap_fragment>',
  `if(cohortPaved>0&&abs(vRoadSurface.y-64./127.)<.0015){
    diffuseColor.rgb=cohortSurface(diffuseColor.rgb,vRoadWorld,vRoadSurface.x,px);
   }\n   #include <roughnessmap_fragment>`);
 if(vertex&&fragment)return Object.freeze({vertex,fragment});
}

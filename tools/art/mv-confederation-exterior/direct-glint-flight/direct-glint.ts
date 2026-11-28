/** Tiny original direct-light receiver. No modelling, mounting or actual berth authority. */
export const stockSeaY=-.055;
export const stockSunWords=[-.5988930463790894,.7386347651481628,-.3094280958175659] as const;
export const rimReserveM=.022;
export const maxGlintReduction=.62;
export type GlintFootprint=Readonly<{
 edgeCount:number;crossingEdges:number;box:readonly number[];edges:readonly (readonly number[])[];
}>;
const ANCHOR='c+=vec3(.72,.61,.41)*glitter*(.32+.35*fade);';
const DERIV='float foamPixelM=length(fwidth(q));';
const HEAD='void main(){';
const exactly=(s:string,a:string)=>s.indexOf(a)!==-1&&s.indexOf(a)===s.lastIndexOf(a);
export function ferryGlintReceiverGLSL(a:GlintFootprint){
 const {edgeCount:N,crossingEdges:C,box,edges}=a;
 if(!(Number.isSafeInteger(N)&&N>=C&&N<=132&&Number.isSafeInteger(C)&&C>=3&&C<=120&&
   edges.length===N&&edges.every(e=>e.length===4&&e.every(Number.isFinite))&&
   box.length===4&&box.every(Number.isFinite)&&box[0]<box[2]&&box[1]<box[3]))return;
 for(let i=0;i<C;i++){
  const [x,z,a,b]=edges[i], [u,v]=edges[(i+1)%C];
  if(a!==u||b!==v||(a===x&&b===z))return;
 }
 return `
 uniform float peifgGain;
 uniform vec4 peifgFootBox;
 uniform vec2 peifgFootOrigin;
 uniform vec4 peifgFootEdge[${N}];
 float peifgDirect(float directSpecular,vec3 w,vec3 oldSun,float pixelM){
  // No new dark albedo/sky/reflection/light. No position or depth expression is touched.
  if(peifgGain!=1.||directSpecular<=0.||abs(w.y-(-.055))>.000015)return directSpecular;
  if(any(notEqual(oldSun,vec3(-.5988930463790894,.7386347651481628,-.3094280958175659))))return directSpecular;
  vec2 u=w.xz-peifgFootOrigin;
  vec2 fromMin=u-peifgFootBox.xy,fromMax=peifgFootBox.zw-u;
  if(min(min(fromMin.x,fromMin.y),min(fromMax.x,fromMax.y))<=.022)return directSpecular;
  bool inside=false;
  float d2=1.e9;
  for(int i=0;i<${N};i++){
   vec4 e=peifgFootEdge[i];vec2 a=e.xy,b=e.zw,d=b-a,v=u-a;
   if(i<${C}&&((a.y>u.y)!=(b.y>u.y))){
    float crossX=a.x+(u.y-a.y)*d.x/d.y;
    if(u.x<crossX)inside=!inside;
   }
   vec2 gap=v-d*clamp(dot(v,d)/max(dot(d,d),1.e-14),0.,1.);
   d2=min(d2,dot(gap,gap));
  }
  if(!inside||d2<=.022*.022)return directSpecular;
  // Inward-only filtering avoids printing an artificial hard shadow at the
  // contact edge and never grants a reflected/foam pixel outside the projection.
  float width=max(.075,.73*pixelM);
  float lightReduction=.62*smoothstep(.022,.022+width,sqrt(d2));
  return directSpecular*(1.-lightReduction);
 }
 `;
}

/** A source splice, not a source/owner permission: call only with independently
 * matched opaque ordinary sea, original profile, linked shader and packed hull packet.
 * Checks one exact pre-existing additive solar term and leaves foam/sky/mist untouched.
 */
export function adaptFerryGlint(fragment:string,sourceProof:{expected:string,cap:GlintFootprint}){
 if(sourceProof.expected!==fragment||fragment.includes('peifgDirect(')||
   ![HEAD,ANCHOR,DERIV,'#include <logdepthbuf_fragment>'].every(x=>exactly(fragment,x)))return;
 const g=ferryGlintReceiverGLSL(sourceProof.cap);if(!g)return;
 return fragment.replace(HEAD,g+'\n'+HEAD).replace(ANCHOR,
  'glitter=peifgDirect(glitter,p,sun,foamPixelM);\n '+ANCHOR);
}

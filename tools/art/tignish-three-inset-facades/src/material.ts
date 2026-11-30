/** One detachable source-inspired opaque wall program. Old scenery shader remains untouched. */
import {FrontSide,ShaderMaterial} from 'three';
export const vertex=/* glsl */`
 attribute float joineryRole;
 attribute vec3 color;
 varying vec3 locWorld, wallNormal, wallInk;
 varying vec2 chartM;
 varying float role;
 #include <common>
 #include <logdepthbuf_pars_vertex>
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  locWorld=p.xyz;wallNormal=mat3(modelMatrix)*normal;wallInk=color;chartM=uv;role=joineryRole;
  gl_Position=projectionMatrix*(viewMatrix*p);
  #include <logdepthbuf_vertex>
 }`;
export const fragment=/* glsl */`
 varying vec3 locWorld, wallNormal, wallInk;
 varying vec2 chartM;
 varying float role;
 #include <common>
 #include <logdepthbuf_pars_fragment>
 void main(){
  #include <logdepthbuf_fragment>
  vec3 N=normalize(wallNormal), sun=normalize(vec3(-.60,.74,-.31));
  vec3 eye=normalize(cameraPosition-locWorld);
  float d=distance(cameraPosition,locWorld);
  float localFootprint=fwidth(chartM.y);
  float light=clamp(dot(N,sun),0.,1.);
  vec3 tone=wallInk;
  if(role<.5){
   float course=fract(locWorld.y/.223);
   float filtered=1.-smoothstep(.066,.245,localFootprint);
   float lap=smoothstep(.04,.11,course)*(1.-smoothstep(.15,.23,course));
   float patina=sin(chartM.x*.84+locWorld.y*.18)*sin(chartM.y*.63+chartM.x*.29);
   tone*=1.+.035*patina-.048*filtered*lap;
  }else if(role>5.5){
   // A bounded opaque, cool reflection hint, not outdoor photo or glass blend.
   float skyWeight=.15+.24*pow(1.-clamp(dot(N,eye),0.,1.),2.);
   tone=mix(tone,tone*vec3(.96,1.10,1.19)+vec3(.017,.023,.028),skyWeight);
  }
  tone*=.61+.51*light;
  float mist=1.-exp(-d*.000022);
  gl_FragColor=vec4(mix(tone,vec3(.56,.68,.72),mist),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function makeTignishDepthMaterial(){
 return new ShaderMaterial({name:'Detached Tignish inward joinery',vertexShader:vertex,fragmentShader:fragment,side:FrontSide,
  transparent:false,depthTest:true,depthWrite:true,toneMapped:true,vertexColors:false});
}

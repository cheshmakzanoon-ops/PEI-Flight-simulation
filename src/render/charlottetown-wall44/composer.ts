import type {ShaderMaterial} from 'three';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';

/** Authored relief in the original Standard building color, log-depth and atmosphere path. */
const detail=`
  float role=qHomeFinish.x;
  float H=max(2.,qHomeFinish.z),y=uv2d.y;
  if(role<.5){
   float grain=mix(y,uv2d.x,qHomeFinish.w)/qHomeFinish.y;
   float resolved=1.-smoothstep(.48,1.75,fwidth(grain));
   float seam=band(grain,.03,.145),bevel=band(grain,.145,.215);
   float plinth=(1.-smoothstep(.31,1.11,y))*.14;
   float eave=smoothstep(H-.26,H-.085,y)*.085;
   float run=.017*sin(uv2d.x*.81+y*1.19)+.014*cos(wp.z*.167+wp.x*.09+y*.41);
   c*=1.+run-plinth-eave-resolved*(.115*seam-.034*bevel);
  }else if(role>4.5&&role<5.5){
   // Backed lites, not transparent rooms or reflections claiming actual interiors.
   float cosView=abs(dot(normalize(cameraPosition-wp),n));
   float grazing=pow(clamp(1.-cosView,0.,1.),3.0);
   c=mix(c,vec3(.124,.165,.185),.086+.22*grazing);
  }
`;
export function composeWallsOverReleasedCap(stock:ShaderMaterial){
 const once=(s:string,a:string,b:string)=>s.split(a).length===2?s.replace(a,b):undefined;
 const v=once(stock.vertexShader,' attribute float topFlag, facadeStyle;',
   ' attribute float topFlag, facadeStyle;\n attribute vec4 homeFinish;flat varying vec4 qHomeFinish;');
 const stage=v&&once(v,'void main(){ctownCapRole=', 'void main(){qHomeFinish=(gl_VertexID>=79632&&gl_VertexID<86778&&topFlag==0.&&facadeStyle==0.)?homeFinish:vec4(0.);ctownCapRole=');
 const f=once(stock.fragmentShader,' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;',
  ' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;\n flat varying vec4 qHomeFinish;');
 if(!stage||!f||!stock.uniforms.cap44Atlas||!stock.uniforms.cap44Gain||!stock.fragmentShader.includes('ctownCapRole>.5)c=textureGrad(cap44Atlas,st,dx,dy).rgb;'))return;
 const a=f.indexOf(' else if(roof<.5){\n  vec2 grid=uv2d/vec2(2.62,3.08);');
 if(a<0||f.indexOf('vec2 grid=uv2d/vec2(2.62,3.08);',a+80)>=0||
    !f.slice(a,a+990).includes('band(uv2d.y*4.5'))return;
 const result=forkLiveShaderUniforms(stock);
 result.name='Charlottetown /44: original grouped recesses';
 // Original district and atmospheric uniform words stay live, not snapshotted.
 result.uniforms=stock.uniforms;
 result.vertexShader=stage;
 result.fragmentShader=f.slice(0,a)+' else if(roof<.5&&qHomeFinish.z>=2.){\n'+detail+' }'+f.slice(a);
 return result;
}

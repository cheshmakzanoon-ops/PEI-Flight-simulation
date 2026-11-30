import type {MeshStandardMaterial} from 'three';
/** Original metre-based siding, with a footprint-aware grain fade.
 * No borrowed imagery, bump claims, new passes or lighting overrides. */
export function ordinaryWindowWallFinish(material:MeshStandardMaterial){
 const vCommon='#include <common>',vStage='#include <begin_vertex>',fColor='#include <color_fragment>',fRough='#include <roughnessmap_fragment>';
 const one=(s:string,p:string)=>s.split(p).length===2;
 material.onBeforeCompile=shader=>{
  if(!one(shader.vertexShader,vCommon)||!one(shader.vertexShader,vStage)||
     !one(shader.fragmentShader,vCommon)||!one(shader.fragmentShader,fColor)||!one(shader.fragmentShader,fRough))return;
  shader.vertexShader=shader.vertexShader
   .replace(vCommon,vCommon+'\nattribute vec4 lotFacadeChart; varying vec4 lotFacade;\n')
   .replace(vStage,vStage+'\nlotFacade=lotFacadeChart;');
  shader.fragmentShader=shader.fragmentShader
   .replace(fColor,fColor+`
   vec2 fac=lotFacade.xy;
   vec2 pix=max(vec2(0.0001),abs(dFdx(fac))+abs(dFdy(fac)));
   float clean=ordinaryLotNoise(fac*vec2(0.88,1.4));
   float weather=ordinaryLotNoise(fac*vec2(0.25,0.47))/2.0+0.5*clean;
   float joint=ordinaryLotBand(fac.y/0.138,pix.y/0.138,0.02,0.13);
   float rib=ordinaryLotBand(fac.x/0.19,pix.x/0.19,0.04,0.18);
   float wood=1.0-smoothstep(1.5,2.5,lotFacade.z);
   float upright=step(2.5,lotFacade.z);
   float detailing=(1.0-smoothstep(0.02,0.18,pix.y))*joint*wood+
      (1.0-smoothstep(0.03,0.25,pix.x))*rib*upright;
   float damp=1.0-smoothstep(0.22,1.10,fac.y);
   vec3 wear=mix(vec3(0.975,0.979,0.982),vec3(1.016,1.012,1.004),weather);
   if(lotFacade.w<0.5)diffuseColor.rgb*=wear*(1.0-0.115*detailing-0.105*damp);
   `)
   .replace(fRough,fRough+'\nif(lotFacade.w>1.5)roughnessFactor=0.56;')
   .replace(vCommon,vCommon+`
    varying vec4 lotFacade;
    float ordinaryLotArea(float p,float lo,float hi){
     return floor(p)*(hi-lo)+clamp(fract(p)-lo,0.,hi-lo);
    }
    float ordinaryLotBand(float p,float h,float lo,float hi){
     float w=max(h,0.0001);
     return (ordinaryLotArea(p+w*.5,lo,hi)-ordinaryLotArea(p-w*.5,lo,hi))/w;
    }
    float ordinaryLotHash(vec2 p){return fract(sin(dot(p,vec2(35.41,113.17)))*6197.235);}
    float ordinaryLotNoise(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(ordinaryLotHash(i),ordinaryLotHash(i+vec2(1,0)),f.x),
      mix(ordinaryLotHash(i+vec2(0,1)),ordinaryLotHash(i+vec2(1,1)),f.x),f.y);
    }
   `);
 };
 material.customProgramCacheKey=()=> 'pei-original-ordinary-lot-siding-v2-packed';
}

import * as T from 'three';import{leafVertex,leafFragment}from './original/stock-crown-program.ts';import{opaqueCoverageBlend}from './original/opaque-coverage-alpha.ts';import{ROOTS}from './camera.ts';import{GEN,SUN}from './atlas.ts';import type{privateChart}from './atlas.ts';
export const rootDecl='flat varying int localRoot;\n',assign='localRoot=gl_InstanceID+1;\n  ',before='gl_FragColor=vec4(lit,',deriv='void main(){';
export const frontCode=`flat varying int localRoot;
 uniform highp sampler2D ownColor,ownLabels,ownDepth,ownTie;
 uniform ivec2 cells,expectedEpoch;uniform int expectedGeneration;uniform vec2 cardDepth;
 vec4 privateTapBlend(vec2 raw,out int single,out int refused){
  single=0;refused=0;int r=localRoot,ci=r==1?cells.x:cells.y,ep=r==1?expectedEpoch.x:expectedEpoch.y;float d=r==1?cardDepth.x:cardDepth.y;
  if(ci<0||ci>1||r<1||r>2||!all(greaterThan(raw,vec2(0.)))||!all(lessThan(raw,vec2(1.))))return vec4(0.);
  vec2 p=vec2(ci*516+2,2)+512.*raw-.5;ivec2 lo=ivec2(floor(p));vec2 f=fract(p);vec4 sum=vec4(0.);int signedID=0;bool multi=false;
  for(int i=0;i<4;i++){ivec2 off=ivec2(i%2,i/2),xy=lo+off;float w=(off.x==0?1.-f.x:f.x)*(off.y==0?1.-f.y:f.y);if(w==0.)continue;
   ivec4 s=ivec4(floor(texelFetch(ownLabels,xy,0)*255.+.5));vec4 col=texelFetch(ownColor,xy,0);float z=texelFetch(ownDepth,xy,0).x;
   if(s.x!=r||s.y!=expectedGeneration||s.z!=ep||texelFetch(ownTie,xy,0).r>0.){refused=1;return vec4(0.);}
   if(s.w==0){if(any(notEqual(col,vec4(0.)))||z!=1.){refused=1;return vec4(0.);}continue;}
   float ray=3.6/(18.1-(2.*z-1.)*17.9);if(z<=0.||z>=1.||!(ray<d-.025)||col.a<=0.||any(greaterThan(col.rgb,vec3(col.a)))){refused=1;return vec4(0.);}
   if(signedID==0)signedID=s.w;else if(signedID!=s.w)multi=true;sum+=w*col;}
  if(!multi&&sum.a>=.99999)single=signedID;return sum;
 }
`;
export const body='int single=0,refused=0;vec4 loc=privateTapBlend(vUV,single,refused);if(loc.a>0.)lit=loc.rgb+lit*(1.-loc.a);\n ';
const dDecl='uniform int qaMode,qaSign,qaGroup;\n';
const paint=`\n if(qaMode!=0){
  bool yes=(qaMode==1&&localRoot==1)||(qaMode==2&&localRoot==2)||(qaMode==3&&loc.a>0.)||(qaMode==4&&single>0)||(qaMode==5&&refused!=0);
  if(yes){vec3 endpoint=vec3(1.,0.,1.);if(qaMode==4){int k=single>>(qaGroup*3);endpoint=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1));}gl_FragColor.rgb=qaSign==1?endpoint:vec3(1.)-endpoint;}
 }`;
export const liveV=rootDecl+leafVertex.replace('gl_Position=',assign+'gl_Position='),liveF=frontCode+leafFragment.replace(before,body+before),markF=dDecl+liveF.replace('#include <colorspace_fragment>','#include <colorspace_fragment>'+paint),
 oldMarkF=dDecl+rootDecl+leafFragment.replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n if((qaMode==1&&localRoot==1)||(qaMode==2&&localRoot==2))gl_FragColor.rgb=qaSign==1?vec3(1.,0.,1.):vec3(0.,1.,0.);');
export function frameCards(tex:T.Texture,atlas:ReturnType<typeof privateChart>){
 const base={canopy:{value:tex},canopySun:{value:SUN}},loc={ownColor:{value:atlas.rt.textures[0]},ownLabels:{value:atlas.rt.textures[1]},ownDepth:{value:atlas.rt.depthTexture},ownTie:{value:atlas.amb.texture},cells:{value:new T.Vector2()},expectedEpoch:{value:new T.Vector2()},expectedGeneration:{value:GEN},cardDepth:{value:new T.Vector2()}},qa={qaMode:{value:0},qaSign:{value:0},qaGroup:{value:0}};
 const m=(v:string,f:string,uniforms:T.ShaderMaterialParameters['uniforms'])=>new T.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms,side:T.DoubleSide,depthWrite:true,depthTest:true,alphaToCoverage:true,toneMapped:true,...opaqueCoverageBlend});
 const old=m(leafVertex,leafFragment,base),live=m(liveV,liveF,{...base,...loc}),oldMark=m(liveV,oldMarkF,{...base,...qa}),liveMark=m(liveV,markF,{...base,...loc,...qa});
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,.5,0,.5,.5,0,-.5,-.5,0,.5,-.5,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,0,1,0],2));g.setIndex([0,2,1,2,3,1]);g.setAttribute('stem',new T.InstancedBufferAttribute(new Float32Array(ROOTS.flatMap(x=>Array.from(x.stem))),3));g.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(ROOTS.flatMap(x=>[x.height,x.width,x.family,x.tone])),4));g.instanceCount=2;
 const mesh=new T.Mesh(g,old);mesh.frustumCulled=false;mesh.renderOrder=2;mesh.name='unchanged-two-card-carrier';
 function settings(cells:number[],ep:number[],mode=0,sign=0,group=0,gen=GEN){loc.cells.value.fromArray(cells);loc.expectedEpoch.value.fromArray(ep);loc.cardDepth.value.fromArray(atlas.ds());loc.expectedGeneration.value=gen;qa.qaMode.value=mode;qa.qaSign.value=sign;qa.qaGroup.value=group;for(const k of[live,liveMark,oldMark])k.uniformsNeedUpdate=true;}
 return{old,live,oldMark,liveMark,mesh,settings};
}

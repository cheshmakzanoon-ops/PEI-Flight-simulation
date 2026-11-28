import {ShaderMaterial, Vector3, FrontSide} from 'three';
/** Image-free original radiance. No decals, sky image, environment probes, host hooks or camera globals. */
export function createFerrySurface(direction?:Vector3){
 const sun=(direction??new Vector3(-.53,.79,-.30)).clone().normalize();
 return new ShaderMaterial({
  name:'Detached steel and glazing',
  side:FrontSide,transparent:false,depthWrite:true,depthTest:true,
  uniforms:{ferrySun:{value:sun},ferryProof:{value:0}},toneMapped:true,
  vertexShader:`
attribute vec3 pigment;
attribute float paintRole;
uniform vec3 ferrySun;
flat varying vec3 authoredLocalSun;
varying vec3 co, nLocal, nWorld, wLocal, wWorld;
flat varying int role;
void main(){
  co=pigment;nLocal=normal;wLocal=position;
  nWorld=transpose(mat3(viewMatrix))*normalMatrix*normal;
  #ifdef FERRY_STUDIO_MIRROR
  authoredLocalSun=transpose(mat3(modelMatrix))*vec3(ferrySun.x,-ferrySun.y,ferrySun.z);
  #else
  authoredLocalSun=transpose(mat3(modelMatrix))*ferrySun;
  #endif
  vec4 p=modelMatrix*vec4(position,1.);
  wWorld=p.xyz;role=int(paintRole+.5);
  gl_Position=projectionMatrix*viewMatrix*p;
}
`,
  fragmentShader:`
uniform vec3 ferrySun;
uniform float ferryProof;
flat varying vec3 authoredLocalSun;
#ifdef FERRY_STUDIO_WATER
uniform sampler2D ferryDisplayReflection;
uniform vec2 ferryDisplayFrame;
#endif
varying vec3 co, nLocal, nWorld, wLocal, wWorld;
flat varying int role;
float hash2(vec2 a){return fract(52.9829189*fract(dot(a,vec2(.06711056,.00583715))));}
float noise2(vec2 p){
  vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),
             mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);
}
float filtered(vec2 uv){
  float px=max(length(dFdx(uv)),length(dFdy(uv)));
  return (noise2(uv)-.5)*(1.-smoothstep(.22,1.8,px));
}
float above(float q,float edge){
  float px=max(.001,fwidth(q));
  return smoothstep(edge-px*.65,edge+px*.65,q);
}
float stripe(float v,float Lo,float Hi){return above(v,Lo)-above(v,Hi);}
// Analytic noise gradients, with the physical world-band blends softened at projected pixel size.
vec2 gradientNoise(vec2 p){
  vec2 cell=floor(p), t=fract(p), f=t*t*(3.-2.*t), d=6.*t*(1.-t);
  float a=hash2(cell), b=hash2(cell+vec2(1,0)), c=hash2(cell+vec2(0,1)), h=hash2(cell+vec2(1,1));
  vec2 grad=vec2(mix(b-a,h-c,f.y),mix(c-a,h-b,f.x))*d;
  float px=max(length(dFdx(p)),length(dFdy(p)));
  return grad*(1.-smoothstep(.33,1.34,px));
}
vec3 sea(vec3 at,vec3 e,vec3 s){
  vec2 uv=at.xz;
  vec2 v=uv+.77*vec2(filtered(uv*.084+3.49),filtered(uv*.098+17.1));
  mat2 turn=mat2(.884,.467,-.467,.884);
  vec2 a=gradientNoise(turn*v*vec2(.119,.266)+1.312);
  vec2 b=gradientNoise(v*vec2(.229,.196)+11.);
  vec2 c=gradientNoise(turn*v*vec2(.557,.705)+23.04);
  vec2 wave=transpose(turn)*(.079*a+.057*c)+.053*b;
  vec3 n=normalize(vec3(wave.x,1.,wave.y));
  vec3 r=reflect(-e,n);
  float f=.031+.79*pow(1.-max(0.,dot(e,n)),4.4);
  vec3 sky=mix(vec3(.55,.67,.74),vec3(.16,.32,.46),clamp(r.y,0.,1.));
  float haz=smoothstep(.72,1.,dot(r,s));
  float gloss=pow(max(dot(normalize(e+s),n),0.),89.);
  // Diffuse visual seat, not a measured seabed or a vessel wake.
  float central=1.-smoothstep(6.2,15.7,abs(at.x+.26*(s.x/s.y)));
  float narrow=1.-smoothstep(36.,56.,abs(at.z));
  float shadow=central*narrow;
  float waves=.010*filtered(v*.45)+.013*filtered(v*.12);
  vec3 deep=vec3(.023,.070,.104)*(1.-.44*shadow)+waves;
  vec3 colour=deep*(1.-f*.58)+sky*f*(.91+.17*haz)+gloss*vec3(.29,.29,.24)*(1.-shadow);
  #ifdef FERRY_STUDIO_WATER
  // Native detached workbench only. Reflection words were written by a separate draw of this exact same exterior.
  // Until active, the original mesh has neither a sampler nor any view dependencies beyond its standard camera.
  vec2 uvMirror=clamp(gl_FragCoord.xy/ferryDisplayFrame+wave*vec2(.038,.032),vec2(.01),vec2(.99));
  vec2 ff=(1.8+.69*length(fwidth(uvMirror)*ferryDisplayFrame))/ferryDisplayFrame;
  ff=min(ff,vec2(7.)/ferryDisplayFrame);
  vec4 image=.40*texture(ferryDisplayReflection,uvMirror)+.15*(
   texture(ferryDisplayReflection,uvMirror+vec2(ff.x,0.))+
   texture(ferryDisplayReflection,uvMirror-vec2(ff.x,0.))+
   texture(ferryDisplayReflection,uvMirror+vec2(0.,ff.y))+
   texture(ferryDisplayReflection,uvMirror-vec2(0.,ff.y)));
  float amount=clamp(.016+.84*f,0.,.35);
  colour=colour*(1.-amount*image.a)+2.*amount*image.rgb*vec3(.74,.88,.94);
  #endif
  return colour;
}
bool rayHouse(vec3 r,vec3 inv,vec3 lo,vec3 hi){
  vec3 a=(lo-r)*inv,b=(hi-r)*inv,m=min(a,b),M=max(a,b);
  return min(min(M.x,M.y),M.z)>max(.064,max(max(m.x,m.y),m.z));
}
bool deckShade(vec3 p,vec3 sun){
  vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),sun))/max(abs(sun),vec3(.0001));
  return rayHouse(p,inv,vec3(-8.37,6.67,-25.8),vec3(8.37,10.04,25.8)) ||
    rayHouse(p,inv,vec3(-6.43,10.38,-22.70),vec3(6.43,12.87,22.70)) ||
    rayHouse(p,inv,vec3(-5.78,13.23,-8.9),vec3(5.78,16.78,8.9)) ||
    rayHouse(p,inv,vec3(-7.8,17.57,-3.50),vec3(7.8,19.98,3.5));
}
float visibility(vec3 p,vec3 n){
  vec3 s=normalize(authoredLocalSun);
  if(role!=1&&role!=2&&role!=3&&role!=5)return 1.;
  if(dot(s,n)<.035)return 1.;
  vec3 q=p+.055*n;
  float g=deckShade(q,s)?.36:1.;
  float a=deckShade(q,s+vec3(.036,0.,-.022))?.36:1.;
  float b=deckShade(q,s+vec3(-.036,0.,.022))?.36:1.;
  return .44*g+.28*a+.28*b;
}
vec3 steelLight(vec3 base,vec3 n,vec3 e,vec3 s,float rough,float metal,float vis){
  float nl=max(dot(n,s),0.)*vis;
  float sky=.5+.5*n.y;
  vec3 h=normalize(s+e);
  float ndh=max(dot(n,h),0.);float nde=max(dot(n,e),0.);
  float fres=.035+.095*pow(1.-nde,5.);
  float spec=pow(ndh,mix(110.,10.,rough))*fres*(.18+nl)*(.45+metal);
  vec3 diffuse=base*(mix(vec3(.268,.308,.358),vec3(.495,.568,.664),sky)+nl*vec3(.83,.789,.681));
  return diffuse+vec3(spec*1.15,spec*1.06,spec*.91);
}
void main(){
  #ifdef FERRY_STUDIO_MIRROR
  if(wLocal.y<0.)discard;
  #endif
  if(ferryProof>.5){
    float flag=ferryProof>1.5?(role==10||role==11?1.:0.):(role==9?0.:1.);
    gl_FragColor=vec4(vec3(flag),1.);return;
  }
  vec3 n=normalize(nWorld),e=normalize(cameraPosition-wWorld),s=normalize(ferrySun),p=wLocal;
  #ifdef FERRY_STUDIO_MIRROR
  n.y=-n.y;e.y=-e.y; // Radiance evaluates in the real local sky; only the projection is mirrored.
  #endif
  vec3 a=co;
  float rough=.51,metal=.38;
  if(role==9){
    gl_FragColor=vec4(sea(p,e,s),1.);
  }else{
    float strip=0.;
    if(role==1){
      // Original visible broad livery proportions only; designed not to approximate the company mark.
      float side=smoothstep(.44,.90,abs(normalize(nLocal).x));
      float end=1.-above(abs(p.z)+.79*max(0.,p.y-5.25),40.28);
      float middle=above(abs(p.z),10.70);
      strip=(stripe(p.y,3.88,4.51)+stripe(p.y,4.83,5.80))*side*end*middle;
      float plate=filtered(vec2(p.z*.197+floor(p.y*.66)*.39,p.y*.59));
      float ridge=abs(fract(p.y*.335+.31)-.5);
      float pixel=fwidth(p.y*.335);
      float fillet=(1.-smoothstep(.008,.054+.64*pixel,ridge))*(1.-smoothstep(.07,.24,pixel));
      float span=smoothstep(2.9,4.1,p.y)*(1.-smoothstep(6.6,7.9,p.y))*side;
      float sill=exp(-abs(p.y-6.59)*8.)*side;
      a*=1.-.047*fillet*span-.076*sill;
      float seaworn=filtered(vec2(p.z*.35,p.y*.105))*(1.-smoothstep(2.94,7.1,p.y));
      float low=(1.-smoothstep(3.0,5.8,p.y))*(.15+.85*abs(normalize(nLocal).x));
      // Sparse vertical runoff/rust at the lower water-facing shoulder, not uniform grain.
      float stain=smoothstep(.18,.46,filtered(vec2(p.z*.24+3.,p.y*.073)))*
          smoothstep(.0,.29,filtered(vec2(p.z*.84,p.y*.05)));
      a*=1.+.075*plate+.084*seaworn-.025*low;
      a=mix(a,vec3(.32,.199,.133),stain*low*.26);
      a=mix(a,vec3(.042,.077,.144),clamp(strip,0.,1.));
      // Quiet closed plate line at the original authored rounded nose. The labelled raised study uses actual resolved depth.
      float cap=1.-smoothstep(.02,.12,abs(p.y-(4.48+.14*abs(p.x))));
      float sideJoint=1.-smoothstep(.026,.101+fwidth(p.z)*.34,abs(abs(p.z)-46.79));
      float ledge=.12*cap*smoothstep(51.7,54.6,abs(p.z))+
        .25*sideJoint*smoothstep(3.14,4.4,p.y)*(1.-smoothstep(7.97,8.49,p.y));
      a*=1.-ledge;
      rough=.57-.13*strip;
    }
    if(role==0||role==8){
      float scale=filtered(vec2(p.z*.14,p.y*.53));
      float residue=exp(-abs(p.y-.06)*4.2);
      float streak=filtered(vec2(p.z*.43,p.y*.13));
      a*=.94+.20*scale+.14*streak;
      a=mix(a,vec3(.117,.079,.055),residue*(.18+.21*scale));
      float joint=exp(-abs(p.y-1.55)*5.5)*(.018+.038*max(0.,abs(normalize(nLocal).x)));
      a*=1.-joint;
      rough=.47+.12*residue;
    }
    if(role==2){a*=1.+.11*filtered(p.xz*.41)+.08*filtered(p.xz*2.7);rough=.77;}
    if(role==3){rough=.43;metal=.52;}
    if(role==5){a*=.72+.11*max(0.,n.y);rough=.74;}
    if(role==6){rough=.45;metal=.67;}
    if(role==11){rough=.72;a*=.60+.24*max(0.,n.y);}
    if(role==10){rough=.58;a*=1.+.089*filtered(vec2(p.x*.41,p.z*.62));}
    if(role==7){a*=1.+.14*filtered(p.xz*.77);rough=.48;}
    vec3 col=steelLight(a,n,e,s,rough,metal,visibility(p,normalize(nLocal)));
    if(role==4){
      vec3 r=reflect(-e,n);
      float skyGrad=smoothstep(-.23,.72,r.y);
      vec3 reflection=mix(vec3(.038,.062,.079),vec3(.232,.321,.386),skyGrad);
      float fl=.121+.753*pow(1.-abs(dot(e,n)),4.);
      float grain=.025*filtered(p.xz*.81+p.y);
      col=mix(a*.32,reflection,fl)+grain;
      float sunMirror=pow(max(dot(r,s),0.),86.);
      col+=vec3(.33,.38,.38)*sunMirror;
    }
    // Minimal atmospheric perspective in the standalone camera enclosure, not a game fog override.
    float haze=1.-exp(-length(cameraPosition-wWorld)*.00026);
    #ifdef FERRY_STUDIO_MIRROR
    gl_FragColor=vec4(col*.5,1.);return; // linear, down-scaled into the private UNORM8 FBO
    #endif
    gl_FragColor=vec4(mix(col,vec3(.26,.38,.48),haze*.44),1.);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(role==9){
    float horizon=smoothstep(1050.,2240.,length(cameraPosition-wWorld));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.617,.714,.782),horizon);
  }
}
`
 });
}

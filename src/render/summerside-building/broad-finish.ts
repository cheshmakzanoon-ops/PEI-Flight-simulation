/** Original, detached sand/lime masonry and inboard closed glass at measured scale.
 * A stock derivative/fog/control-preserving onBeforeCompare hook, not a survey or a runtime hook. */
export type Arm='edited'|'roleA'|'roleB'|'detailsA'|'detailsB'|'oldScopeA'|'oldScopeB';
export type ShaderPair=Readonly<{v:string;f:string}>;
export const WORDS={fixed:[[38,212,187],[203,46,64]],wall:[[37,191,54],[206,54,196]],roof:[[60,86,211],[209,170,31]],
 collar:[[142,59,205],[105,206,49]],reveal:[[172,207,56],[43,59,201]],glass:[[234,142,37],[29,109,206]]}as const;
function one(t:string,c:string,replacement:string){
 const k=t.indexOf(c);if(k<0||t.indexOf(c,k+c.length)>=0)throw new Error('unexpected authored shader anchor: '+c);
 return t.slice(0,k)+replacement+t.slice(k+c.length);
}
function code(rgb:readonly number[]){return 'vec3('+rgb.map(x=>(x/255).toFixed(9)).join(',')+')';}
const stone=String.raw`
float bHash(vec2 p){vec3 f=fract(vec3(p.xyx)*vec3(.0973,.1039,.1331));f+=dot(f,f.yzx+28.746);return fract((f.x+f.y)*f.z);}
float bNoise(vec2 p){vec2 a=floor(p),h=fract(p);h=h*h*(3.-2.*h);return mix(mix(bHash(a),bHash(a+vec2(1,0)),h.x),
 mix(bHash(a+vec2(0,1)),bHash(a+vec2(1,1)),h.x),h.y);}
float bProfile(float y,float lo,float hi,float aa){
 return smoothstep(lo-aa,lo+aa,y)*(1.-smoothstep(hi-aa,hi+aa,y));
}
vec3 bAppearance(vec2 p,vec2 pane,ivec4 mask,ivec3 spec,vec3 n,vec3 world,vec3 eye){
 vec2 pixel=vec2(max(fwidth(p.x),.001),max(fwidth(p.y),.001));
 vec2 local=vec2(max(fwidth(pane.x),.0001),max(fwidth(pane.y),.0001));
 float z=clamp(pixel.y*.38,.025,.44);
 float q=bNoise(p*vec2(.20,.17)+vec2(9.65,13.31)),m=bNoise(p*vec2(.44,1.35)+vec2(32.91,7.01));
 float pFine=1.-smoothstep(.047,.24,max(pixel.x,pixel.y));
 float sand=(bNoise(p*vec2(8.8,14.3)+vec2(7.35,8.44))-.5)*pFine;
 vec3 lime=mask.y==3?vec3(.315,.328,.297):mask.y==1?vec3(.334,.294,.231):mask.y==0?vec3(.348,.309,.242):vec3(.379,.327,.251);
 vec3 foundation=mask.y==3?vec3(.209,.225,.198):vec3(.253,.205,.147);
 float sheltered=1.-smoothstep(5.11,6.56,p.y);
 if(mask.x==1){
  // Broad constructed storeys with a full mineral base; collar and glazing
  // boundaries are true geometry. No artificial windows in the visible body.
  vec3 wall=lime*(1.+.12*(q-.49)+.059*(m-.50)+.091*sand);
  vec3 base=foundation*(1.+.131*(q-.50)+.092*(m-.52)-.096*sheltered+.12*sand);
  float lowerFoundation=1.-smoothstep(6.41-z,6.69+z,p.y);
  float upper=smoothstep(9.91-z,10.47+z,p.y);
  vec3 low=wall*vec3(.907,.856,.784);
  float footingCap=bProfile(p.y,6.44,6.75,z)*.8;
  float stringTop=bProfile(p.y,10.15,10.43,z)*.87;
  float stringFace=bProfile(p.y,9.93,10.16,z)*.70;
  float oldRoofSeat=smoothstep(14.37-z,14.84+z,p.y);
  vec3 c=mix(low,wall,upper);
  c=mix(c,base,lowerFoundation);
  c=mix(c,wall*vec3(1.035,1.021,.971),footingCap*.56);
  c=mix(c,c*vec3(.77,.77,.75),stringFace*.58);
  c=mix(c,wall*vec3(1.13,1.09,1.03),stringTop*.58);
  return c*(1.-oldRoofSeat*.104);
 }
 if(mask.x==2){
  vec3 cut=mask.z==1?vec3(.379,.349,.298):vec3(.338,.287,.221);
  if(spec.z==1)cut=vec3(.393,.347,.263);
  return cut*(mask.w==1?1.05:mask.w==3?.91:.974)*(1.+.085*(m-.47)+.076*sand);
 }
 if(mask.x==3){
  vec3 acc=mask.z==1?vec3(.180,.177,.155):vec3(.168,.147,.122);
  if(mask.w==1)acc*=1.26;
  else if(mask.w==3)acc*=.84;
  return acc*(1.+.092*(m-.50));
 }
 // Inboard opaque glass, not a cut to the ground or a window photograph.
 // Filter whole pane reflections analytically enough to retain one grouped read.
 vec3 eyeRay=normalize(eye-world);
 float facing=clamp(dot(eyeRay,n),0.,1.);
 float grazing=pow(1.-facing,2.6);
 float id=float(spec.x);
 float streak=bNoise(vec2(floor(pane.x*float(spec.y))*.76+id*.658,pane.y*.65+1.7));
 float cloud=bNoise(vec2(pane.x*1.36+id*.291,pane.y*1.3+.81));
 float sheen=clamp(.29+.52*pane.y+.24*(cloud-.5)+.16*grazing,.14,.81);
 vec3 coolBelow=vec3(.112,.134,.132), skyTint=vec3(.210,.244,.258);
 if(mask.y==3){coolBelow*=vec3(.96,1.015,.991);skyTint*=vec3(.92,1.025,1.035);}
 if(spec.z==1){coolBelow=vec3(.131,.147,.147);skyTint=vec3(.217,.246,.248);}
 vec3 glass=mix(coolBelow,skyTint,sheen)*(1.+.12*(streak-.5));
 float crossbar=bProfile(pane.y,spec.z==1?.55:.514,spec.z==1?.595:.549,local.y*.54);
 float split=0.;
 if(spec.y==2)split=bProfile(pane.x,.476,.524,local.x*.5);
 if(spec.y==3)split=max(bProfile(pane.x,.31,.344,local.x*.48),bProfile(pane.x,.655,.691,local.x*.48));
 vec3 frames=vec3(.275,.269,.231);
 if(mask.z==1)frames=vec3(.273,.287,.258);
 return mix(glass,frames,.68*max(split,crossbar));
}
`;
export function facadeFinish(pair:ShaderPair,arm:Arm):ShaderPair{
 const render=arm==='edited',a=arm.endsWith('A')?0:1,details=arm.startsWith('details');
 const vert=one(pair.v,'void main(){',`
 attribute vec2 bUV,bLocal;attribute vec4 bLayer,bSpec;
 varying vec2 vB,vBP;flat out ivec4 vBG;flat out ivec3 vBA;
 void main(){vB=bUV;vBP=bLocal;vBG=ivec4(bLayer);vBA=ivec3(bSpec.xyz);`);
 let frag=one(pair.f,'void main(){',`varying vec2 vB,vBP;flat in ivec4 vBG;flat in ivec3 vBA;
 ${render?stone:''}void main(){`);
 if(render){
  frag=one(frag,'c*=.61+.51*k;',`
  // Only selected authored fragments. Stock color, UV, lighting, fog and original roof branches are untouched.
  if(vBG.x>0&&vBG.x<5) c=bAppearance(vB,vBP,vBG,vBA,n,wp,cameraPosition);
  c*=.61+.51*k;`);
 }else{
  const m=(key:keyof typeof WORDS)=>code(WORDS[key][a]);
  const marker=arm.startsWith('oldScope')?
    `gl_FragColor.rgb=${a?'vBG.x==6?vec3(.815686275,.184313725,.505882353):vec3(.282352941,.560784314,.615686275)':'vec3(.282352941,.560784314,.615686275)'};`:details?
    `if(vBG.x>=2&&vBG.x<=4){
       // six endpoint bits uniquely identify a cavity, preventing a blended
       // mixture of independent cavity IDs or RGB clear from decoding as pure.
       int id=vBA.x;
       gl_FragColor.rgb=vec3(float((id>>${a*3})&1),float((id>>${a*3+1})&1),float((id>>${a*3+2})&1));
     }else if(vBG.x==5){gl_FragColor.rgb=${m('roof')};}
     else if(vBG.x==1||vBG.x==6){gl_FragColor.rgb=${m('wall')};}
     else{gl_FragColor.rgb=${m('fixed')};}`:
    `if(vBG.x==5){gl_FragColor.rgb=${m('roof')};}
     else if(vBG.x==1||vBG.x==6){gl_FragColor.rgb=${m('wall')};}
     else if(vBG.x==2){gl_FragColor.rgb=${m('collar')};}
     else if(vBG.x==3){gl_FragColor.rgb=${m('reveal')};}
     else if(vBG.x==4){gl_FragColor.rgb=${m('glass')};}
     else{gl_FragColor.rgb=${m('fixed')};}`;
  frag=one(frag,'#include <colorspace_fragment>','#include <colorspace_fragment>\n'+marker);
 }
 return {v:vert,f:frag};
}

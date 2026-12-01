/** Original local exterior illustration. Never determines native admission. */
export const ATTR='olearyExteriorRow', PART='olearyExteriorPart';
export const FINISH='olearyExteriorFinish', PROFILE='olearyExteriorFooting', LIVE='olearyExteriorLive';
const VA=' attribute float topFlag, facadeStyle;';
const FA=' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const MAIN=' void main(){';
const LIGHT=' c*=.61+.51*k;';
const once=(s:string,k:string)=>s.split(k).length===2;
const extra=`
 flat varying highp int olRow,olPart;
 uniform highp sampler2D olearyExteriorFinish,olearyExteriorFooting;
 uniform float olearyExteriorLive;
 const vec3 olLuma=vec3(.2126,.7152,.0722);
 vec4 olFin(int i){return texelFetch(olearyExteriorFinish,ivec2(i,olRow),0);}
 vec4 olBase(int i){return texelFetch(olearyExteriorFooting,ivec2(i,olRow),0);}
 float olHash(vec2 q){
  vec3 p=fract(vec3(q.xyx)*vec3(.10421,.10233,.0977));
  p+=dot(p,p.yzx+33.23);return fract((p.x+p.y)*p.z);
 }
 float olNoise(vec2 q){
  vec2 i=floor(q),a=fract(q);a=a*a*(3.-2.*a);
  return mix(mix(olHash(i),olHash(i+vec2(1.,0.)),a.x),mix(olHash(i+vec2(0.,1.)),olHash(i+1.),a.x),a.y);
 }
 float olPeriodic(float t,float a,float b,float size){
  float px=max(.001,size),x=t-px*.5,y=t+px*.5;
  return ((floor(y)-floor(x))*(b-a)+clamp(fract(y)-a,0.,b-a)-clamp(fract(x)-a,0.,b-a))/px;
 }
 float olBox(vec2 p,vec4 b,vec2 e){
  return (smoothstep(b.x-e.x,b.x+e.x,p.x)-smoothstep(b.y-e.x,b.y+e.x,p.x))*
   (smoothstep(b.z-e.y,b.z+e.y,p.y)-smoothstep(b.w-e.y,b.w+e.y,p.y));
 }
 float olHair(float x,float width,float f){return 1.-smoothstep(max(.001,width-f),width+f,abs(x));}
 vec3 olGlass(vec3 eye,vec3 n,float seed,vec2 face,float sheltered){
  float v=dot(eye,n),angle=1.-clamp(abs(v),.0,1.);angle*=angle;
  float reflected=reflect(-eye,n).y;
  float broad=olNoise(face*vec2(.31,.55)+vec2(seed*19.,23.50));
  float narrow=olNoise(face*vec2(1.8,.7)+vec2(seed*31.,.24));
  vec3 inside=mix(vec3(.036,.049,.052),vec3(.071,.059,.049),broad*.69);
  vec3 landscape=mix(vec3(.065,.086,.095),vec3(.191,.228,.252),smoothstep(-.37,.56,reflected));
  float reflection=(.29+angle*.47+.12*broad)*mix(1.,.68,sheltered);
  return mix(inside,landscape,reflection)*(.90+.14*narrow);
 }
 vec3 olBack(vec3 n,vec3 eye,vec2 p,vec4 trim,float pigment,float pattern){
  vec3 timber=trim.rgb*(.63+.17*pigment+.09*pattern);
  if(olPart==1)return timber;
  if(olPart==2)return mix(timber*.36,timber*.58,pigment);
  if(olPart==3)return timber*(.58+.18*pigment);
  if(olPart==5)return mix(timber*.62,vec3(.225,.211,.184),.57+.07*pattern);
  if(olPart==6)return timber*(.36+.16*pigment);
  return olGlass(eye,n,pattern,p,.50);
 }
 vec3 olearyExterior(vec3 n,vec2 foot){
  vec4 h=olFin(0),e=olFin(1),o=olFin(2),body=olFin(3),trim=olFin(5);
  float u=uv2d.x-e.z,y=wp.y,ratio=clamp(u/h.x,0.,1.);
  vec2 p=vec2(u,y),g=max(foot*.54,vec2(.004));
  vec3 eye=normalize(cameraPosition-wp);
  float grain=olNoise(vec2(u*.67,y*.58)+vec2(o.z*18.34,21.1));
  float wash=olNoise(vec2(u*.27,y*.33)+vec2(o.z*59.,8.02));
  float face=abs(dot(eye,n));
  if(olPart>0)return olBack(n,eye,p,trim,grain,wash);
  if(face>.37&&max(foot.x,foot.y)<.674){
   vec2 cut=max(foot*.376-vec2(.034),vec2(.010));
   int count=int(olBase(0).y);
   for(int i=0;i<3;i++){
    if(i>=count)break;
    vec4 a=olBase(18+i);
    if(u>a.x+cut.x&&u<a.y-cut.x&&y>a.z+cut.y&&y<a.w-cut.y)discard;
   }
  }
  float cap=mix(e.x,e.y,ratio),t=ratio*16.;
  int a=min(15,int(floor(t)));
  float above=y-mix(olBase(a).x,olBase(a+1).x,t-float(a)),edge=min(u,h.x-u);
  float join=smoothstep(.065,1.42,edge);
  float mass=dot(tint,olLuma);
  bool brick=h.w<2.;
  vec3 pigment=brick?mix(vec3(.274,.110,.078),vec3(.435,.172,.102),wash):
   mix(vec3(.17,.101,.065),vec3(.31,.201,.143),wash);
  pigment*=clamp((mass*.993+.005)/max(.021,dot(pigment,olLuma)),.55,1.39);
  vec3 c=mix(tint,pigment,join*(brick?.71:.66));
  float shade=smoothstep(.13,.86,cap-y);
  // Weather reads at low flight as irregular quiet material colours,
  // never as huge bricks. Construction scale below resolves only nearby.
  c*=.81+.19*smoothstep(0.,3.8,uv2d.y);
  c*=1.+join*(.24*(wash-.5)+.16*(grain-.5)-.16*(1.-shade));
  float damp=(1.-smoothstep(.08,1.23,above))*olNoise(vec2(u*.33,above*.82)+vec2(62.,o.z));
  c*=1.-.14*damp*join;
  if(brick){
   float course=(y-cap)/.088+.28,ty=foot.y/.088, k=floor(course);
   float s=(u+e.z)/.222+.50*mod(k,2.),sx=foot.x/.222;
   float fine=1.-smoothstep(.47,1.62,max(ty,sx));
   float mortar=clamp(olPeriodic(course,.02,.151,ty)+olPeriodic(s,.02,.093,sx),0.,1.)*fine;
   vec3 lime=vec3(.32,.277,.22)*clamp(mass/.257,.46,1.15);
   c=mix(c,lime*.76,mortar*.44*join);
   c*=1.+fine*join*((olHash(vec2(floor(s),k)+o.z*14.)-.5)*.23-.06*olPeriodic(course,.15,.23,ty));
  }else{
   float course=(y-cap)/.166+.15,ty=foot.y/.166,k=floor(course);
   float pl=(u+e.z)/.192+mod(k,2.)*.5,sx=foot.x/.192;
   float fine=1.-smoothstep(.48,1.72,max(ty,sx));
   float lip=olPeriodic(course,.089,.18,ty)*fine,seam=olPeriodic(pl,.053,.098,sx)*fine;
   float aging=olNoise(vec2(u*.12,y*.68)+vec2(o.z*97.,6.));
   c*=1.+join*(.15*(aging-.5)-.23*lip-.11*seam+fine*.16*(olHash(vec2(floor(pl),k))-.5));
  }
  vec4 ground=olBase(17);
  float footBand=(1.-smoothstep(ground.a-.032-g.y,ground.a+.094+g.y,above))*smoothstep(-.05-g.y,.135+g.y,above);
  vec3 lower=mix(c*.76,ground.rgb*.55,.65)*(.89+.15*grain-.086*damp);
  c=mix(c,lower,join*.62*footBand);
  // Shaded wall under the current roof edge. No changed roof or outline.
  float eaveBand=(1.-smoothstep(.14+g.y,.262+g.y,cap-y))*join;
  c=mix(c,c*.71+trim.rgb*.035,eaveBand*.80);
  vec2 tilt=clamp(vec2(dot(eye.xz,o.xy),eye.y)/max(.27,face),vec2(-.74,-.63),vec2(.74,.63));
  int count=int(e.w);
  for(int i=0;i<10;i++){
   if(i>=count)break;
   vec4 b=olFin(6+2*i),d=olFin(7+2*i);
   float mt=olBox(p,b+vec4(-.06,.06,-.061,.057),g);
   if(mt<=.0005)continue;
   float faceTrim=olBox(p,b,g);
   vec4 within=b+vec4(.081,-.075,.115,-.091);
   vec2 back=p-tilt*d.y*1.01;
   float pane=olBox(back,within,g);
   float amount=0.;
   if(d.x==1.||d.x==4.)amount=olHair(back.x-mix(within.x,within.y,.51),.034,g.x);
   if(d.x>1.)amount=max(amount,olHair(back.y-mix(within.z,within.w,.503),.03,g.y));
   vec3 wood=trim.rgb*(.59+.12*grain+.069*d.z);
   vec3 lit=olGlass(eye,n,d.z,back,1.);
   vec3 cavity=mix(c*.43,mix(wood,lit,pane*(1.-amount*.91)),faceTrim);
   float sill=1.-smoothstep(b.z+.056-g.y,b.z+.056+g.y,y);
   cavity=mix(cavity,mix(wood,vec3(.215,.189,.160),.40),sill*.61);
   c=mix(c,cavity,mt);
  }
  return c;
 }
`;
export function composeOlearySkin(v:string,f:string){
 if(!once(v,VA)||!once(v,MAIN)||!once(f,FA)||!once(f,LIGHT)||v.includes(ATTR)||f.includes(LIVE))return;
 const vertex=v.replace(VA,VA+`
 attribute float olearyExteriorRow,olearyExteriorPart; flat varying highp int olRow,olPart;
 uniform float olearyExteriorLive;`)
  .replace(MAIN,MAIN+`olRow=topFlag==0.&&facadeStyle==0.?int(olearyExteriorRow):0;
  olPart=int(olearyExteriorPart);
  if(olPart>0&&olearyExteriorLive!=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  `);
 const fragment=f.replace(FA,FA+'\n'+extra).replace(LIGHT,`
  vec2 olFoot=fwidth(vec2(uv2d.x,wp.y));
  if(olPart>0&&olearyExteriorLive!=1.)discard;
  if(olearyExteriorLive==1.&&(olRow==1||olRow==2||olRow==5||olRow==6))c=olearyExterior(n,olFoot);
 `+LIGHT);
 return {vertex,fragment};
}

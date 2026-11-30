
 varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;
 #include <common>
 #include <logdepthbuf_pars_fragment>
 // Analytically integrate a repeated interval over the projected footprint of a pixel.
 // At street distance windows resolve; far away they still darken the average wall
 // instead of vanishing to a uniformly painted bright plane.
 float area(float p,float a,float b){return floor(p)*(b-a)+clamp(fract(p)-a,0.,b-a);}
 float band(float p,float a,float b){float w=max(fwidth(p),.001);return (area(p+w*.5,a,b)-area(p-w*.5,a,b))/w;}
 float warmWindowHash(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
 }
 
 
void harbourWalls(inout vec3 c,vec2 uv,vec3 wp,float style,float k,float fine){
 float home=step(.5,style)*(1.-step(1.5,style));
 float office=step(3.5,style), masonry=(1.-home)*(1.-step(4.5,style));
 vec2 bay=mix(vec2(2.8,3.17),vec2(2.24,2.68),home);
 bay=mix(bay,vec2(3.16,3.38),office);
 vec2 grid=uv/bay;
 float aperture=band(grid.x,mix(.25,.17,office),mix(.73,.84,office))*
    band(grid.y,mix(.32,.20,office),mix(.79,.84,office));
 float casing=band(grid.x,.20,.79)*band(grid.y,.25,.85);
 if(office>.5)casing=max(casing,band(grid.x,.13,.89)*band(grid.y,.17,.89));
 float upper=band(grid.y,.83,.94), vertical=band(grid.x,.48,.53);
 float glassDivider=vertical*aperture;
 float foundation=1.-smoothstep(.22,.66,uv.y);
 float ground=1.-smoothstep(bay.y*.80,bay.y*1.04,uv.y);
 float stoneCourse=band(uv.y*2.05,.0,.09), woodCourse=band(uv.y*5.1,.0,.16);
 float stoneStep=band((uv.x+.24*mod(floor(uv.y*2.05),2.))/.48,.0,.07);
 float wallVariation=.96+.08*warmWindowHash(floor(wp.xz*.31));
 c=mix(c,c*vec3(1.10,.99,.90),masonry*(.31+.38*step(2.5,style)));
 c*=wallVariation*(1.-fine*(home*.10*woodCourse+masonry*(.055+.040*step(2.5,style))*stoneCourse+
          masonry*.044*stoneStep));
 c=mix(c,c*vec3(.72,.76,.76),foundation*.68);
 c=mix(c,c*vec3(.85,.88,.89),casing*.8);
 if(office>.5)c*=1.-(.20+.12*step(4.5,style))*upper;
 vec3 skyGlass=mix(vec3(.035,.053,.058),vec3(.115,.147,.153),.36+.46*k);
 float occupied=smoothstep(.59,.87,warmWindowHash(floor(grid)+floor(wp.xz*.14)));
 skyGlass=mix(skyGlass,vec3(.18,.151,.104),occupied*.26*fine);
 c=mix(c,skyGlass,aperture*(.78+office*.12));
 c=mix(c,mix(vec3(.14,.14,.121),c,home*.47),glassDivider*.46*fine);
 float sill=band(grid.y,.27,.33)*band(grid.x,.19,.84);
 c+=mix(vec3(.038,.035,.026),vec3(.026,.035,.038),office)*sill*(.72+.28*fine);
 c*=1.-ground*(.09+.05*office);
}

 
 
 
 float farmNoise(vec2 x) {
  vec2 b=floor(x),t=fract(x);t=t*t*(3.-2.*t);
  return mix(mix(warmWindowHash(b),warmWindowHash(b+vec2(1,0)),t.x),
      mix(warmWindowHash(b+vec2(0,1)),warmWindowHash(b+vec2(1,1)),t.x),t.y);
 }
 void shadeFarm(inout vec3 c,vec2 uv,vec3 p,vec3 n,float type,float form,float k,float fine,float distanceM) {
  float wood=1.-step(7.5,type);
  if(form>3.5){
   float kinks=band(uv.x/2.1,.009,.035),wear=farmNoise(vec2(uv.x*.57,uv.y*.16));
   c*=mix(.87,1.09,wear)*(1.-.17*kinks);c+=vec3(.017,.018,.019)*k;return;
  }
  if(form>2.5){c*=.43;return;} // Under the inboard eave, not a lit undersurface.
  if(form>1.5){c*=.64+.24*k;return;}
  vec2 world=p.xz*.45;
  if(form< -2.5){
   float grain=farmNoise(vec2(uv.x*2.22,p.y*6.8)+world)*.64+farmNoise(world*1.8)*.36;
   c*=mix(.79,1.06,grain)*mix(.78,1.,smoothstep(.52,.89,uv.y));return;
  }
  if(form< -1.5){c*=.49+.16*k;return;}
  if(form<-.5) {
   float lamella=band(uv.y/.286,.075,.15),boards=band(uv.x*18.,.048,.139);
   float pair=band(uv.x,.492,.508)*wood;
   float trimShadow=(1.-smoothstep(.015,.038,min(uv.x,1.-uv.x)))*.31;
   float rails=(band(uv.y/3.17,.122,.155)+band(uv.y/3.17,.857,.891))*wood;
   float latch=band(uv.x,.467,.482)*band(uv.y/3.2,.276,.322)*wood;
   float drizzle=farmNoise(vec2(floor(uv.x*21.)*.831,p.y*.32));
   float sunBleach=farmNoise(vec2(uv.x*2.5,uv.y*.82)+vec2(.55,.57));
   c*=mix(.78,1.13,drizzle)*mix(.93,1.10,sunBleach)*
      (1.-fine*(.195*lamella*(1.-wood)+.18*boards*wood+.48*pair+trimShadow+.18*rails+.50*latch));
   return;
  }
  float farFine=1.-smoothstep(68.,440.,distanceM);
  if(form>.5){
   float pitch=mix(.597,.515,wood), seam=uv.x/pitch;
   float sheet=farmNoise(vec2(floor(seam)*.683,uv.y*.27));
   float dark=band(seam,.032,.089), lip=band(seam,.089,.156);
   float matte=farmNoise(uv*.65);
   float stains=(farmNoise(uv*vec2(.73,.369)+vec2(.9,1.27))*.66+farmNoise(uv*.89)*.34);
   float corrosion=smoothstep(.54,.84,stains)*mix(.42,.75,wood);
   float zinc=farmNoise(uv*2.1+vec2(0.,matte*.17));
   vec3 eye=normalize(cameraPosition-p),sun=normalize(vec3(-.60,.74,-.31));
   float sheen=pow(max(dot(normalize(eye+sun),n),0.),28.)*k;
   c*=mix(.95,1.04,sheet)*(1.-.145*dark*farFine)*mix(.83,1.16,stains)*mix(.94,1.07,zinc);
   c=mix(c,c*vec3(1.24,.80,.59),corrosion);
   c+=vec3(.053,.064,.073)*(lip*farFine+.71*sheen)*(1.-.51*matte);
   return;
  }
  float pitch=mix(.335,.237,wood), t=uv.x/pitch;
  float shadow=band(t,.04,.14), lip=band(t,.20,.29);
  float stack=farmNoise(vec2(floor(t)*.771+floor(world.x),uv.y*mix(.11,.48,wood)+world.y));
  float wear=farmNoise(vec2(uv.x*1.18,p.y*.32)+world*.42);
  float runoff=farmNoise(vec2(floor(uv.x/.82)*.479+world.x,p.y*.138+world.y));
  float skirt=1.-smoothstep(.67,1.27,uv.y);
  float streak=(.78+.22*runoff)*(.91+.17*wear);
  float grain=farmNoise(vec2(uv.x*21.7,p.y*1.8)+world);
  float plank=1.-farFine*(.135*shadow+.088*wood*band(uv.y/.271,.066,.105));
  c*=plank*streak*mix(.85,1.14,stack)*mix(1.,mix(.91,1.08,grain),farFine*wood);
  c+=vec3(.016,.018,.017)*lip*farFine;
  c=mix(c,mix(vec3(.104,.091,.070),vec3(.183,.166,.131),stack),skirt*.20);
 }

 
 float homeTurbulence(vec2 x) {
  vec2 a=floor(x),s=fract(x);s=s*s*(3.-2.*s);
  float ab=mix(warmWindowHash(a),warmWindowHash(a+vec2(1,0)),s.x);
  float cd=mix(warmWindowHash(a+vec2(0,1)),warmWindowHash(a+vec2(1,1)),s.x);
  return mix(ab,cd,s.y);
 }
 void shadeHome(inout vec3 c,vec2 uv,vec3 p,vec3 n,float kind,float form,float k,float d) {
  vec2 heat=p.xz*.203;
  if(form< -4.5)form=-1.;
  if(form>2.5){c*=.78+.17*k;return;}
  if(form>1.5){c*=.65;return;}
  if(form< -3.5){
   float rock=homeTurbulence(vec2(uv.x*11.5,uv.y*9.)+heat);
   float damp=homeTurbulence(vec2(uv.x*1.9,uv.y*3.2)+heat.yx);
   c*=mix(.70,1.20,rock)*mix(.81,1.08,damp);return;
  }
  if(form< -2.5){
   float jamb=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
   vec3 joinery=vec3(.33,.31,.27);
   float panels=(band(uv.x,.13,.15)+band(uv.x,.855,.875))*band(uv.y,.11,.91)
    +band(uv.x,.135,.86)*(band(uv.y,.11,.13)+band(uv.y,.57,.589)+band(uv.y,.895,.915));
   float handle=band(uv.x,.817,.851)*band(uv.y,.459,.497);
   c*=.63+.12*homeTurbulence(uv*9.+heat);
   c=mix(c,joinery,1.-smoothstep(.045,.072,jamb));
   c*=1.-.35*panels;c+=vec3(.10,.085,.058)*handle;return;
  }
  if(form< -1.5){c*=mix(.54,.82,uv.y);return;}
  if(form< -.5){
   vec3 eye=normalize(cameraPosition-p),ref=reflect(-eye,n);
   float f=.08+.64*pow(1.-clamp(abs(dot(eye,n)),0.,1.),5.);
   vec3 sky=mix(vec3(.21,.246,.224),vec3(.49,.66,.75),smoothstep(-.20,.61,ref.y));
   float horizon=1.-smoothstep(.015,.045,abs(ref.y+.075));
   vec3 lit=vec3(.037,.048,.049)*(1.-.27*horizon);
   float lace=band(uv.y,.126,.373)*smoothstep(.05,.17,uv.x)*(1.-smoothstep(.74,.93,uv.x));
   c=mix(lit,sky,f)+.05*vec3(.57,.61,.55)*lace;
   float rim=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
   float sill=1.-smoothstep(.054,.082,rim);
   float mull=band(uv.y,.472,.527)+band(uv.x,.489,.513)*step(kind,10.5);
   vec3 sash=vec3(.53,.493,.407)*(.76+.17*k);
   c=mix(c,sash,clamp(sill*.91+mull*.89,0.,1.));
   return;
  }
  float close=1.-smoothstep(45.,420.,d);
  if(form>.5){
   float row=uv.y/.177,slot=uv.x/.32+.52*mod(floor(row),2.);
   float kerf=band(slot,.014,.061),course=band(row,.03,.092);
   float patina=homeTurbulence(uv*.53+heat),stones=homeTurbulence(uv*19.0+heat*.91);
   float tabs=homeTurbulence(vec2(floor(slot),floor(row))*.688+heat);
   c*=mix(.77,1.15,patina)*mix(.84,1.15,tabs)*(1.-close*(.105*course+.08*kerf));
   c+=vec3(.015,.016,.017)*mix(.2,1.,stones)*close;
   return;
  }
  float board=uv.y/mix(.185,.154,step(kind,10.5));
  float lip=band(board,.10,.21),seam=band(board,.024,.106);
  float ripple=homeTurbulence(vec2(uv.x*1.25,uv.y*7.7)+heat);
  float aging=homeTurbulence(vec2(uv.x*1.62,uv.y*.49)+heat.yx);
  float skirting=1.-smoothstep(.69,1.56,uv.y);
  c*=mix(.89,1.06,aging)*mix(.95,1.06,ripple)*(1.-close*.18*seam-.10*skirting);
  c+=vec3(.031,.031,.028)*lip*close;
 }

 
void shadeHangar4(inout vec3 c,vec3 p,vec2 uv,float style,float dist){
 float closeUp=1.-smoothstep(38.,185.,dist);
 float fascia=1.-step(.45,abs(style-73.));
 float axis=p.x*.987-p.z*.161;
 float join=band(axis/(1.72+fascia*.19),.045,.061);
 float rib=band(axis/.27,.035,.122);
 float tone=warmWindowHash(vec2(floor(axis/1.79),11.0));
 float weather=sin(p.x*.073+p.z*.107)*sin(p.z*.18-p.x*.06);
 float base=(1.-smoothstep(.2,1.35,uv.y))*(1.-fascia);
 c*=.97+.048*weather-.21*base+closeUp*(.037*(tone-.5)-.18*join-.075*rib);
}

 
 
 
 

 flat in int tignishFinishRole;

uniform float tignishFinishGain;

float twInterval(float twX,float twDx,float twLo,float twHi){
 return clamp((area(twX+twDx*.5,twLo,twHi)-area(twX-twDx*.5,twLo,twHi))/twDx,0.,1.);
}
float twRect(vec2 twP,vec2 twDx,vec4 twAB){
 return twInterval(twP.x,twDx.x,twAB.x,twAB.z)*twInterval(twP.y,twDx.y,twAB.y,twAB.w);
}
vec3 twSiding(vec3 twStock,vec3 twTint,vec2 twUV,vec3 twWorld,vec3 twFoot,float twSun,int twId){
 vec4 twData=vec4(0.);
 vec3 twPigment=vec3(1.);
 if(twId==1){twData=vec4(23.61873435974121,0.203,1.61,1.0);twPigment=vec3(0.996,0.951,0.935);}
 if(twId==2){twData=vec4(25.242090225219727,0.225,3.08,0.96);twPigment=vec3(0.975,0.931,0.859);}
 if(twId==3){twData=vec4(23.43000030517578,0.184,5.88,1.05);twPigment=vec3(0.874,0.952,0.926);}
 if(twId==4){twData=vec4(21.942102432250977,0.244,4.21,0.99);twPigment=vec3(0.999,0.927,0.894);}
 if(twId==5){twData=vec4(21.63156509399414,0.194,0.57,0.93);twPigment=vec3(0.887,0.973,1.097);}
 float twAlong=dot(twWorld.xz-vec2(-63974.98046875,-52595.58984375),vec2(.162,.224));
 float twHigh=twUV.y;
 // Continuous gentler changes at scale; no per-frame/blinking grain or copied map.
 float twCloud=.5+.5*sin(twAlong+twData.z+twWorld.y*.191);
 float twWeather=.976+.047*(twCloud-.5)+.018*sin(twAlong*.33-twData.z);
 float twBase=1.-smoothstep(.21,1.49,twHigh);
 float twToe=1.-(.052+.062*twCloud)*twBase;
 vec3 twBody=twTint*twPigment*twWeather*twToe*(.824+.176*smoothstep(0.,3.8,twHigh));
 // True horizontal wall courses; the elevation phase is the existing same
 // old cap on each side of the same shell, rather than a ground slope.
 float twLap=twData.y;
 float twHeight=(twWorld.y-twData.x)/twLap;
 float twBandWidth=max(.004,twFoot.z/twLap);
 float twFade=1.-smoothstep(.26,.95,twBandWidth);
 float twLapLow=twInterval(twHeight,twBandWidth,.768,.938);
 float twLapEdge=twInterval(twHeight,twBandWidth,.046,.184);
 twBody*=1.+twFade*(.040*twLapEdge-.113*twLapLow);
 vec2 twP=twUV/vec2(2.62,3.08);
 vec2 twPixels=max(vec2(.004),twFoot.xy/vec2(2.62,3.08));
 float twCasing=twRect(twP,twPixels,vec4(0.205,0.247,0.755,0.803));
 float twPocket=twRect(twP,twPixels,vec4(0.248,0.286,0.712,0.764));
 float twSash=twRect(twP,twPixels,vec4(0.29,0.32,0.67,0.73));
 float twSplit=twRect(twP,twPixels,vec4(0.454,0.32,0.506,0.73));
 float twSill=twRect(twP,twPixels,vec4(0.213,0.252,0.747,0.289));
 // Subdued painted wood relief. The old pane centres and density remain;
 // bright trim never extends beyond the original stylized window chart.
 float twUp=smoothstep(2.80,4.60,twHigh);
 vec3 twTrim=twBody*(twData.w*(1.18+.09*twSun)+.059*twCloud)+vec3(.010,.010,.008);
 vec3 twPane=mix(vec3(.038,.051,.055),vec3(.073,.101,.108),.28+.51*twSun+.10*twCloud);
 twPane*=.94+.065*twUp+.085*twCloud;
 vec3 twResult=mix(twBody,twTrim,twCasing*(.88-.11*twUp));
 twResult=mix(twResult,twTrim*.48,twPocket*.78);
 twResult=mix(twResult,twPane,twSash*.88);
 twResult=mix(twResult,twTrim*.82,twSplit*.90);
 twResult=mix(twResult,twTrim*(1.01+.06*twSun),twSill*.69);
 float twDistant=1.-smoothstep(.77,2.15,max(twFoot.x,twFoot.y));
 vec3 twChange=clamp(twResult-twStock,vec3(-0.079),vec3(0.083));
 return twStock+twChange*(.91*twDistant*clamp(tignishFinishGain,0.,1.));
}
 void main(){
 #include <logdepthbuf_fragment>
 float d=distance(wp,cameraPosition),fine=1.-smoothstep(220.,1250.,d);
 vec3 twFoot=vec3(.004);
 if(tignishFinishGain>0.)twFoot=max(vec3(.004),vec3(fwidth(uv2d),fwidth(wp.y)));
 vec3 c=tint,n=normalize(normalW);
 
 if(roof>.5&&n.y<0.)n=-n;
 if(roof<.5&&!gl_FrontFacing)n=-n;
 
 float k=clamp(dot(n,normalize(vec3(-.60,.74,-.31))),0.,1.);
 
 if(facade>71.5&&facade<74.5){shadeHangar4(c,wp,uv2d,facade,d);}else
 
 
 
 
 if(facade>9.5){shadeHome(c,uv2d,wp,n,facade,roof,k,d);}
 else if(facade>6.5){shadeFarm(c,uv2d,wp,n,facade,roof,k,fine,d);}
 else if(roof<.5&&facade>5.5){
  // Neutral manufactured cladding for the one measured industrial shell;
  // no guessed windows, openings, branding or claim of actual material.
  vec2 local=wp.xz-vec2(73523.0,17073.0),basis=vec2(0.77707837,0.62940385);vec2 other=vec2(-basis.y,basis.x);
  
  float u=abs(dot(n.xz,basis))>.72?dot(local,other):dot(local,basis);
  float rib=band(u/.32,.06,.17),smallLip=band(u/.32,.17,.24);
  float panel=band(u/2.85,.03,.065),lap=band(uv2d.y/3.85,.055,.092);
  float crisp=1.-smoothstep(.055,.65,fwidth(u));
  float panelTone=warmWindowHash(vec2(floor(u/2.85),floor(uv2d.y/3.85)));
  float bottom=1.-smoothstep(.42,1.45,uv2d.y);
  vec3 steel=mix(vec3(.92,.98,1.02),vec3(1.02,.99,.94),panelTone);
  c*=mix(vec3(1.),steel,crisp)* (1.-fine*(.10*rib+.19*panel+.16*lap)-.16*bottom);
  c+=vec3(.026,.030,.031)*smallLip*fine;
  
 }else if(roof<.5&&facade>.5){harbourWalls(c,uv2d,wp,facade,k,fine);}
 else if(roof<.5){
  vec2 grid=uv2d/vec2(2.62,3.08);
  float glass=band(grid.x,.17,.79)*band(grid.y,.23,.82);
  float reveal=band(grid.y,.19,.24)*band(grid.x,.145,.815);
  float sill=band(grid.y,.81,.86)*band(grid.x,.135,.84);
  float mullion=band(grid.x,.465,.495)*band(grid.y,.25,.80);
  vec3 glassCol=mix(vec3(.030,.054,.062),vec3(.12,.17,.18),.35+.5*k);
  c=mix(c,glassCol,glass*.88);c*=1.-reveal*.24;c+=vec3(.028)*(sill+mullion);
  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);
  if(tignishFinishGain>0.&&tignishFinishRole>0&&roof<.5&&abs(facade)<.1&&abs(n.y)<.01)
   c=twSiding(c,tint,uv2d,wp,twFoot,k,tignishFinishRole);

 }else if(facade>5.5){
  vec2 local=wp.xz-vec2(73523.0,17073.0),basis=vec2(0.77707837,0.62940385);
  
  float u=dot(local,basis),v=dot(local,vec2(-basis.y,basis.x));
  float seam=band(u/1.15,.025,.056),lap=band(v/6.2+.5*mod(floor(u/1.15),2.),.05,.095);
  float polish=warmWindowHash(floor(vec2(u/2.5,v/7.)));
  c*=mix(.97,1.03,polish)*(1.-fine*(.18*seam+.07*lap));
  
 }else{c*=1.-.11*fine*band(uv2d.x*1.8,.0,.17);}
 
 c*=.61+.51*k;
 
 
 float mist=1.-exp(-d*.000022);gl_FragColor=vec4(mix(c,vec3(.56,.68,.72),mist),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }
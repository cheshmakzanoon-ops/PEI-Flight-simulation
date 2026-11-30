/** Original detached design: no semantic mapping, added aperture geometry or source photos. */
const VDECL=' attribute float topFlag, facadeStyle;';
const VASSIGN='wp=p.xyz;normalW=normal;uv2d=uv;tint=color;roof=topFlag;facade=facadeStyle;';
const FDECL=' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const MAIN=' void main(){';
const DERIV=' vec3 c=tint,n=normalize(normalW);';
const STOCK=' else if(roof<.5){\n  vec2 grid=uv2d/vec2(2.62,3.08);';
const EXIT='  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);';
const once=(s:string,k:string)=>s.indexOf(k)>=0&&s.indexOf(k)===s.lastIndexOf(k);
const DESIGN=/* glsl */`
uniform float peiEnvelopeLook;
float w2interval(float m,float px,float lo,float hi){
 float d=max(.009,px);
 return max(0., min(m+d*.5,hi)-max(m-d*.5,lo))/d;
}
float w2rect(vec2 p,vec2 dx,vec4 r){
 return w2interval(p.x,dx.x,r.x,r.z)*w2interval(p.y,dx.y,r.y,r.w);
}
float w2period(float p,float dx,float lo,float hi){
 float k=max(.009,dx);
 return clamp((area(p+k*.5,lo,hi)-area(p-k*.5,lo,hi))/k,0.,1.);
}
float w2seed(float x,float side){return warmWindowHash(vec2(x*73.91+side*5.82,side*11.03+x*147.3));}
vec3 w2choose(float p,vec3 a,vec3 b,vec3 c){
 return p<.333333?a:p<.666667?b:c;
}
void w2opening(inout vec3 c,vec2 p,vec2 dx,vec4 r,vec3 trim,vec3 dark,float k,float divider){
 vec4 inset=vec4(.108,.120,-.108,-.108);
 float casing=w2rect(p,dx,r+vec4(-.117,-.091,.117,.153));
 float reveal=w2rect(p,dx,r);
 float panes=w2rect(p,dx,r+inset);
 float lintel=w2rect(p,dx,vec4(r.x-.115,r.w-.023,r.z+.115,r.w+.158));
 float sill=w2rect(p,dx,vec4(r.x-.127,r.y-.136,r.z+.127,r.y+.033));
 float center=(r.x+r.z)*.5+divider;
 float rail=panes*w2interval(p.x,dx.x,center-.050,center+.055);
 c=mix(c,trim,casing*.91);
 c=mix(c,trim*.41,reveal*.84);
 c=mix(c,dark,panes*.93);
 c=mix(c,trim*.86,rail*.92);
 c=mix(c,trim*(.81+k*.29),max(lintel*.60,sill*.92));
}
void w2entry(inout vec3 c,vec2 p,vec2 dx,vec4 r,vec3 rail,vec3 wood,float k){
 float porch=w2rect(p,dx,r+vec4(-.30,-.12,.30,.21));
 float throat=w2rect(p,dx,r);
 float panel=w2rect(p,dx,r+vec4(.12,.028,-.12,-.13));
 float kick=w2rect(p,dx,vec4(r.x-.13,r.y-.04,r.z+.13,r.y+.11));
 float light=w2rect(p,dx,vec4(r.x+.19,r.w-.69,r.z-.19,r.w-.24));
 float panelFields=w2rect(p,dx,vec4(r.x+.24,r.y+.24,r.z-.24,r.w-.85));
 c=mix(c,rail*.66,porch*.66);
 c=mix(c,rail,throat*.84);
 c=mix(c,wood,panel*.97);
 c=mix(c,wood*(.69+.14*k),panelFields*.58);
 c=mix(c,vec3(.027,.062,.069),light*.92);
 c=mix(c,rail*(1.05+.12*k),kick*.83);
}
vec3 w2finish(vec3 original,vec3 tint,vec2 p,vec3 wp,vec2 dp,float py,vec3 n,float light,float dst,vec4 owner){
 float w=owner.x, cap=owner.y, token=owner.z;
 float seed=(floor(owner.w/1024.)+1.)/4098.;
 float wall=(mod(owner.w,1024.)+1.)/1026.;
 if(token<.5||token>7.5||dst>=812.||abs(n.y)>.006||w<2.75)return original;
 float primary=step(3.5,token),shape=token-primary*4.;
 float h=cap-(wp.y-p.y),top=wp.y-cap;
 if(h<2.4)return original;
 float fade=(1.-smoothstep(470.,812.,dst))*(1.-smoothstep(1.12,3.40,dp.x)), fine=1.-smoothstep(.16,.96,max(dp.x,dp.y));
 float shade=1.-smoothstep(.38,1.25,p.y);
 float trimK=.07+light*.57;
 float salt=w2seed(seed,1.);
 float malt=w2seed(seed,2.);
 float pace=w2seed(wall,5.);
 float hand=w2seed(wall,7.)<.5?-1.:1.;
 float fillet=1.-smoothstep(.08,.41,min(p.x,w-p.x));
 float eave=w2interval(top,py,-.34,-.055);
 float underside=w2interval(top,py,-.54,-.32);
 float cornerTone=(smoothstep(.06,.33,p.x)-smoothstep(w-.33,w-.06,p.x));
 vec3 body,edge,glass,base;
 if(shape<1.5){
  // Compact pitched envelope: lapped paint with broad wall mass, paired sash,
  // and a single invented doorway cue *only* on the described study front.
  vec3 pick=w2choose(salt,vec3(.23,.326,.252),vec3(.23,.331,.397),vec3(.51,.424,.304));
  body=mix(tint,pick,.60);
  edge=mix(body,vec3(.66,.617,.520),.66);
  base=mix(body*.64,vec3(.197,.210,.181),.37);
  glass=mix(vec3(.028,.057,.069),vec3(.066,.128,.143),light*.73+.14);
  float clap=w2period(p.y/.205,dp.y/.205,.80,.94);
  body*=1.-clap*fine*.095;
  float wide=smoothstep(4.50,8.4,w);
  float r0=.18+.042*malt, r1=.55+.105*pace;
  if(hand<0.){r0=1.-r0;r1=1.-r1;}
  float a=r0*w,b=r1*w;
  float u=clamp(w*.135,1.00,1.68), y=1.39+.05*malt;
  w2opening(body,p,dp,vec4(a-u*.50,y,a+u*.50,min(2.75,h-.55)),edge,glass,trimK,0.);
  if(w>5.35){
   if(primary>.5)w2entry(body,p,dp,vec4(b-.57,.61,b+.57,min(2.76,h-.56)),edge,
      w2choose(malt,vec3(.114,.161,.126),vec3(.094,.108,.168),vec3(.207,.091,.064)),trimK);
   else w2opening(body,p,dp,vec4(b-u*.46,y+.12,b+u*.46,min(2.86,h-.52)),edge,glass,trimK,0.);
  }
  if(h>4.45){
   float c=(.42+hand*(.077+.058*pace))*w, sy=max(3.26,h-1.70);
   float fro=clamp(w*.150,.775,1.39);
   w2opening(body,p,dp,vec4(c-fro*.50,sy,c+fro*.50,h-.47),edge,glass*.87,trimK,0.);
   if(w>8.35){
    float q=(.80+hand*.024)*w;
    w2opening(body,p,dp,vec4(q-fro*.41,sy+.095,q+fro*.41,h-.53),edge*.91,glass,trimK,0.);
   }
  }
  body=mix(body,base,shade*.77);
  body=mix(body,edge*.87,max(eave*.65,fillet*.71*wide));
  body*=1.-underside*.12;
 }else if(shape<2.5){
  // Low elongated mass: grouped upper sash, varied wider ground bays, and
  // an uninterrupted cap/string course instead of repeated identical floors.
  vec3 pick=w2choose(salt,vec3(.45,.314,.201),vec3(.37,.431,.360),vec3(.409,.295,.254));
  body=mix(tint,pick,.56);
  edge=mix(body,vec3(.64,.550,.418),.41);
  base=mix(body*.65,vec3(.20,.205,.16),.46);
  glass=mix(vec3(.034,.071,.078),vec3(.092,.132,.139),light*.58+.13);
  float plinth=w2interval(p.y,dp.y,.54,.76),course=w2interval(p.y,dp.y,3.33,3.57);
  body=mix(body,base,(1.-smoothstep(2.88,3.12,p.y))*.63);
  // Units are a graphical rhythm on each measured face, never party walls.
  float groups=clamp(floor(w/(4.6+pace*.75)+.40),1.,9.);
  float groupW=w/groups,pos=p.x/groupW;
  float bay=fract(pos),alternate=mod(floor(pos)+floor(wall*2.),2.);
  float bx=bay*groupW,inset=groupW*(.19+.05*alternate+.06*pace);
  float slope=groupW*(.65+.07*malt+.07*pace),upper=h-2.12;
  w2opening(body,vec2(bx,p.y),dp,vec4(inset,max(3.81,upper),slope,h-.66),edge,glass,trimK,hand*.038);
  if(h>7.45){
   float notch=w2period(pos,dp.x/groupW,.43,.61)*w2interval(p.y,dp.y,3.92,h-2.43);
   body=mix(body,glass*.93,notch*.78);
  }
  if(primary>.5&&(alternate<.5||groups<1.5&&pace>.62))w2entry(body,vec2(bx,p.y),dp,
    vec4(groupW*.40,.63,groupW*.70,2.84),edge,mix(base,vec3(.075,.110,.112),.60),trimK);
  else w2opening(body,vec2(bx,p.y),dp,vec4(groupW*.22,1.36,groupW*.74,2.70),edge*.83,glass,trimK,0.);
  body=mix(body,edge,max(course*.77,eave*.82));
  body=mix(body,base*.88,max(shade*.69,plinth*.52));
  body*=1.-(.14*underside+.06*fillet);
 }else{
  // Broad tall mass: visually weight the ground story and parapet, then
  // organize recessed groups separated by structural-looking wall piers.
  vec3 pick=w2choose(salt,vec3(.42,.335,.255),vec3(.328,.394,.411),vec3(.403,.333,.267));
  body=mix(tint,pick,.57);
  base=mix(body*.62,vec3(.173,.198,.191),.50);
  edge=mix(body,vec3(.58,.555,.506),.49);
  glass=mix(vec3(.025,.048,.058),vec3(.059,.096,.113),light*.65+.13);
  float lintel=clamp(h*.244,3.82,4.43),parapet=clamp(h*.098,1.06,1.7);
  float cornice=w2interval(top,py,-parapet*.86,-parapet*.54);
  float ground=1.-smoothstep(lintel-.24,lintel+.24,p.y);
  body=mix(body,base,ground*.78);
  float gr=clamp(floor(w/(4.32+pace*.64)+.31),1.,20.);
  float gw=w/gr,x=(p.x/gw+.055*hand),u=fract(x),bay=mod(floor(x),2.);
  float storyN=clamp(floor((h-lintel-parapet)/3.23+.3),2.,8.);
  float story=(h-lintel-parapet)/storyN;
  float vertical=(p.y-lintel)/max(2.15,story);
  float up=w2interval(p.y,dp.y,lintel+.46,h-parapet+.04);
  float panel=w2period(x,dp.x/gw,.20,.80)*up;
  float relief=w2period(x,dp.x/gw,.27,.76)*up;
  float paneY=w2period(vertical,dp.y/max(2.15,story),.30,.80);
  float pane=w2period(x,dp.x/gw,.315,.685)*paneY*up;
  float pair=w2period(x,dp.x/gw,.476,.525)*paneY*up;
  float sill=w2period(vertical,dp.y/max(2.15,story),.24,.32)*w2period(x,dp.x/gw,.245,.757)*up;
  float head=w2period(vertical,dp.y/max(2.15,story),.76,.84)*panel;
  body=mix(body,body*vec3(.75,.77,.75),panel*.91);
  body=mix(body,edge*.65,relief*.39);
  body=mix(body,glass,pane*.95);
  body=mix(body,edge*.66,max(pair*.93,max(sill*.81,head*.49)));
  float q=.57+hand*.11;
  if(primary>.5&&abs(x-(floor(gr*.5)+q))<.55)
   w2entry(body,vec2(u*gw,p.y),dp,vec4(gw*.19,.64,gw*.82,lintel-.42),edge,mix(base,glass,.55),trimK);
  else w2opening(body,vec2(u*gw,p.y),dp,vec4(gw*.22,1.32,gw*(.73-.07*bay),lintel-.59),edge*.73,glass,trimK,0.);
  float belt=w2interval(p.y,dp.y,lintel-.077,lintel+.23);
  body=mix(body,edge,max(belt*.88,max(eave*.84,cornice*.89)));
  body*=1.-(.12*shade+.07*fillet);
 }
 // Large-scale bounded pigment variation, baked nowhere; no extra material/shadow.
 float mineral=warmWindowHash(vec2(seed*131.0,77.3));
 float mineralWave=.037*sin(p.x*.43+seed*5.28)*sin(wp.y*.31+malt*4.33);
 body*=clamp(.98+.091*(mineral-.5)+mineralWave,.89,1.071);
 float edgeFeather=smoothstep(.04,.235,p.x)* (1.-smoothstep(w-.235,w-.04,p.x));
 // The local toe and taper preserve stock raster silhouette and old rendering of caps.
 float strength=fade*(.89+.07*cornerTone)*(.81+.19*edgeFeather);
 return mix(original,max(vec3(0.),body),strength*clamp(peiEnvelopeLook,0.,1.));
}
`;
export function attachWallV2(vertexShader:string,fragmentShader:string){
 if(vertexShader.includes('owShellLane')||fragmentShader.includes('uniform float peiEnvelopeLook;')||
  ![VDECL,VASSIGN].every(k=>once(vertexShader,k))||![FDECL,MAIN,DERIV,STOCK,EXIT].every(k=>once(fragmentShader,k)))return;
 return {vertexShader:vertexShader.replace(VDECL,VDECL+'\n attribute vec4 owShellLane;flat varying vec4 w2shell;')
                     .replace(VASSIGN,VASSIGN+'w2shell=owShellLane;'),
  fragmentShader:fragmentShader.replace(FDECL,FDECL+'\n flat varying vec4 w2shell;')
    .replace(MAIN,DESIGN+MAIN)
    .replace(DERIV,' vec2 w2foot=max(vec2(.009),vec2(fwidth(uv2d.x),fwidth(uv2d.y)));float w2Y=max(.009,fwidth(wp.y));\n'+DERIV)
    .replace(EXIT,EXIT+'\n  if(peiEnvelopeLook>0.&&abs(facade)<.1&&w2shell.z>.5)c=w2finish(c,tint,uv2d,wp,w2foot,w2Y,normalize(normalW),k,d,w2shell);')};
}

// These four GLSL fragments retain exactly the two reviewed Souris silhouettes.
export const programPins={
 "parent": [
  "1bbb55fd89277c6aa23eae0c5540c3ed5527daaf325f785e7dcb10b160070ebb",
  "8865fbe6a0fee3e4a4c4fc853c0842e683f1f292b55da20e62e251b058bf03e9"
 ],
 "roadside": [
  "25aa1298d9fd7621d9b64edfcf6166dc93f38c155fb507816e07cfa30f9f322a",
  "aa058d7b7260ad51471a4d9347fb431c7a47f39db3c07532dde5211003b5859f"
 ]
} as const;
export const assignment = `peiWall=0;peiWindow=vec2(0.);if(gl_VertexID>=5523&&gl_VertexID<5529){peiWall=1;peiWindow=vec2(dot(position.xz-vec2(1043.318725586,853.494812012),vec2(-0.987640551,0.156735898)),position.y); }if(gl_VertexID>=5529&&gl_VertexID<5535){peiWall=2;peiWindow=vec2(dot(position.xz-vec2(1037.715087891,854.384094238),vec2(-0.872298771,0.488973265)),position.y); }if(gl_VertexID>=5535&&gl_VertexID<5541){peiWall=3;peiWindow=vec2(dot(position.xz-vec2(1032.955810547,857.051940918),vec2(-0.082039522,-0.996629077)),position.y); }if(gl_VertexID>=7953&&gl_VertexID<7959){peiWall=4;peiWindow=vec2(dot(position.xz-vec2(1048.308349609,888.732849121),vec2(-0.822397404,0.568913446)),position.y); }if(gl_VertexID>=7959&&gl_VertexID<7965){peiWall=5;peiWindow=vec2(dot(position.xz-vec2(1036.256591797,897.069946289),vec2(-0.568228540,-0.822870784)),position.y); }`;
export const helpers = `
  flat in highp int peiWall; varying highp vec2 peiWindow;
  uniform float srsRoadsideV3On;
  vec2 peid(vec2 p,vec4 q){return min(p-q.xy,q.zw-p);}
  float peiFeather(vec2 p,vec4 q,vec2 s){
   // Station-aware smooth analytic coverage for the perimeter of the
   // generated opening; no additional printed window regions.
   vec2 d=peid(p,q);vec2 f=max(vec2(.056),s*.63);
   vec2 v=smoothstep(-f-vec2(.07,.055),f+vec2(.15,.16),d);
   return v.x*v.y;
  }
  float warmWindowHash(vec2 p);
  float peiWeather(vec2 p){
   vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
   return mix(mix(warmWindowHash(i),warmWindowHash(i+vec2(1.,0.)),a.x),
              mix(warmWindowHash(i+vec2(0.,1.)),warmWindowHash(i+vec2(1.)),a.x),a.y);
  }`;
export const siding = `
  // Evaluate derivatives before ownership branches; outside stays stock.
  vec2 ww=fwidth(peiWindow);
  bool eligible=srsRoadsideV3On==1.&&peiWall>0&&dot(normalW,cameraPosition-wp)>0.;
  if(eligible){
   bool cut=false;
   vec2 guard=max(vec2(.021),ww*.54);
   float foot=0.,eave=0.,contour=0.,tall=0.;
   vec3 authored=tint;vec2 rq;
   
   if(peiWall==1){
    float t=clamp(peiWindow.x/5.673762270,0.,1.);
    foot=mix(24.387931824,24.251453400,t);
    eave=mix(30.092109680,30.092109680,t);
    authored=mix(tint,vec3(0.459000000,0.363000000,0.253000000),0.420000000);
    tall=1.;
    
   rq=peid(peiWindow,vec4(1.498405890,26.157058411,3.948405890,27.957058411));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(1.498405890,26.157058411,3.948405890,27.957058411),ww));
   rq=peid(peiWindow,vec4(2.061881135,28.513048439,3.611881135,29.652109680));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(2.061881135,28.513048439,3.611881135,29.652109680),ww));
   }
   else if(peiWall==2){
    float t=clamp(peiWindow.x/5.456017480,0.,1.);
    foot=mix(24.251453400,24.095195770,t);
    eave=mix(30.092109680,30.092109680,t);
    authored=mix(tint,vec3(0.459000000,0.363000000,0.253000000),0.420000000);
    tall=1.;
    
   rq=peid(peiWindow,vec4(1.772568915,26.043081962,3.792568915,27.783081962));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(1.772568915,26.043081962,3.792568915,27.783081962),ww));
   }
   else if(peiWall==3){
    float t=clamp(peiWindow.x/16.842051582,0.,1.);
    foot=mix(24.095195770,24.420238495,t);
    eave=mix(30.092109680,30.092109680,t);
    authored=mix(tint,vec3(0.459000000,0.363000000,0.253000000),0.420000000);
    tall=1.;
    
   rq=peid(peiWindow,vec4(1.479728253,25.977335092,3.909728253,27.707335092));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(1.479728253,25.977335092,3.909728253,27.707335092),ww));
   rq=peid(peiWindow,vec4(5.391030891,26.090530281,8.251030891,27.860530281));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(5.391030891,26.090530281,8.251030891,27.860530281),ww));
   rq=peid(peiWindow,vec4(11.349170480,26.207809415,13.779170480,27.947809415));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(11.349170480,26.207809415,13.779170480,27.947809415),ww));
   rq=peid(peiWindow,vec4(6.051030891,28.457792677,7.591030891,29.637792677));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(6.051030891,28.457792677,7.591030891,29.637792677),ww));
   rq=peid(peiWindow,vec4(12.091011512,28.546493987,13.711011512,29.652109680));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(12.091011512,28.546493987,13.711011512,29.652109680),ww));
   }
   else if(peiWall==4){
    float t=clamp(peiWindow.x/14.654421024,0.,1.);
    foot=mix(23.749441147,23.320400238,t);
    eave=mix(28.084062576,28.084062576,t);
    authored=mix(tint,vec3(0.275000000,0.340000000,0.352000000),0.490000000);
    tall=0.;
    
   rq=peid(peiWindow,vec4(1.569156310,25.464829355,4.439156310,27.184829355));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(1.569156310,25.464829355,4.439156310,27.184829355),ww));
   rq=peid(peiWindow,vec4(6.832188722,25.390580408,8.672188722,26.990580408));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(6.832188722,25.390580408,8.672188722,26.990580408),ww));
   rq=peid(peiWindow,vec4(10.616463346,25.239949175,13.006463346,26.899949175));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(10.616463346,25.239949175,13.006463346,26.899949175),ww));
   }
   else if(peiWall==5){
    float t=clamp(peiWindow.x/10.537004636,0.,1.);
    foot=mix(23.320400238,23.377513885,t);
    eave=mix(28.084062576,28.084062576,t);
    authored=mix(tint,vec3(0.275000000,0.340000000,0.352000000),0.490000000);
    tall=0.;
    
   rq=peid(peiWindow,vec4(1.466733094,25.186634631,3.506733094,26.806634631));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(1.466733094,25.186634631,3.506733094,26.806634631),ww));
   rq=peid(peiWindow,vec4(6.043051263,25.174410843,8.793051263,26.814410843));
   cut=cut || all(greaterThan(rq,guard));
   contour=max(contour,peiFeather(peiWindow,vec4(6.043051263,25.174410843,8.793051263,26.814410843),ww));
   }
   if(cut)discard;
   float fy=peiWindow.y-foot,yy=clamp(fy/max(.2,eave-foot),0.,1.);
   float lower=1.-smoothstep(mix(.12,.30,tall),mix(.29,.54,tall),yy);
   float seam=1.-smoothstep(mix(.34,.53,tall),mix(.53,.69,tall),yy);
   float contact=1.-smoothstep(.28,1.01,fy);
   float underside=1.-smoothstep(.21,.89,eave-peiWindow.y);
   float age=peiWeather(vec2(wp.x*.108+wp.z*.037,peiWindow.y*.245+float(peiWall)*3.5));
   float boardStep=mix(.195,.180,tall);
   float lap=band(fy/boardStep,.012,.069)*(1.-smoothstep(.15,.70,ww.y/boardStep));
   float coarseButQuiet=(age-.5)*.031;
   // Taller straw and shallow mineral forms have different tonal hierarchy.
   vec3 boards=authored*(.984+coarseButQuiet-.042*lap*fine-.139*underside-.121*lower-.056*seam);
   vec3 sock=boards*mix(vec3(.62,.67,.70),vec3(.72,.69,.59),tall);
   c=mix(boards,sock,.58*contact);
   // Shade old wall fragments right beside a real geometric aperture.
   c=mix(c,c*mix(vec3(.49,.55,.58),vec3(.56,.52,.46),tall),contour*.75);
`;
export const joinery = `
  float role=peiV3Join.z,y=peiV3Join.y,x=peiV3Join.x,K=peiV3House==1?1.:2.;
  if(role<.5){
   float lapse=band(y/mix(.179,.202,step(1.5,K)),.015,.082);
   float age=warmWindowHash(floor(vec2(wp.x*.22+wp.z*.076,y*.43+K*9.)));
   float damp=1.-smoothstep(.12,.62,y);
   float eave=peiV3House==1?30.09210968:28.08406258;
   float field=1.-smoothstep(.07,.51,eave-wp.y);
   c*= (0.98+.057*age)*(1.-.08*lapse*fine)*(1.-.084*field);
   c=mix(c,c*vec3(.65,.66,.62),damp*.49);
  }else if(role<1.5){
   c*=.82+min(.128,.28*peiV3Join.w)+.10*k;
  }else if(role<2.5){
   c*=.84+.13*k;
  }else{
   vec3 V=normalize(cameraPosition-wp);
   float g=1.-clamp(dot(V,n),0.,1.);
   float head=smoothstep(.4,4.3,peiV3Join.y);
   float softSky=.15+.16*g+.09*head;
   vec3 dimGlass=peiV3House==1?vec3(.105,.149,.164):vec3(.108,.153,.183);
   c=mix(c,dimGlass,softSky);
  }
`;

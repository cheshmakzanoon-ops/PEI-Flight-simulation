/* Original representational matte surfaces. UV arbitrary stock wall metres.
   aa is computed from world-Y and U before any divergent branch. */
const vec3 pfaSwatches[8]=vec3[8](@SWATCHES@);
float pfaBox(float x,float aa,float lo,float hi){
 return clamp((min(x+aa*.5,hi)-max(x-aa*.5,lo))/aa,0.,1.);
}
float pfaSlot(float x,float aa,float center,float radius){
 return pfaBox(x,aa,center-radius,center+radius);
}
float pfaIntegral(float x,float lo,float hi){
 return floor(x)*(hi-lo)+clamp(fract(x)-lo,0.,hi-lo);
}
float pfaPeriodic(float x,float aa,float lo,float hi){
 return clamp((pfaIntegral(x+.5*aa,lo,hi)-pfaIntegral(x-.5*aa,lo,hi))/aa,0.,1.);
}
float pfaLongWindow(float x,float aa,float pitch,float thickness,float ex){
 float j=(x-ex)/pitch,b=aa/pitch;
 return pfaPeriodic(j,b,.18,.42+thickness)+pfaPeriodic(j,b,.57,.76+thickness);
}
vec3 pfaFinish(vec3 stock,vec4 lane,vec2 xy,vec2 aa){
 float W=lane.x*.0125,H=lane.y*.0125;
 int code=int(lane.w),kind=code/512,i=(code/64)%8,variant=code%64;
 bool home=kind<=2, row=kind==3, school=kind==5;
 float bias=(variant%2==0?0.:1.),x=xy.x,y=xy.y-(lane.z*.0125-8.);
 float pad=min(W*.20,home?.54:school?1.17:.82);
 float end=pfaBox(x,aa.x,pad,W-pad);
 float xGlass,xFrame,yGlass,yFrame,xPair=0.;
 float detailPitch=home?.18:row?.215:school?.25:.20;
 if(home){
  float a=W*(.27+.062*bias),b=W*(.68+.047*bias);
  float r=min(W*.105,kind==1?.76:.865);
  if(W<4.45){
   a=W*(.46+.06*bias);
   xGlass=pfaSlot(x,aa.x,a,r);
   xFrame=pfaSlot(x,aa.x,a,r+.20);
  }else{
   xGlass=pfaSlot(x,aa.x,a,r)+pfaSlot(x,aa.x,b,r*.82);
   xFrame=pfaSlot(x,aa.x,a,r+.19)+pfaSlot(x,aa.x,b,r*.82+.19);
  }
  float cy=clamp(.30*H+.26,1.00,2.42),ry=clamp(.17*H,.57,1.04);
  float up=smoothstep(4.55,6.4,H)*(kind==1?.91:.64);
  yGlass=pfaSlot(y,aa.y,cy,ry)+up*pfaSlot(y,aa.y,max(cy+ry+1.01,.72*H),.49);
  yFrame=pfaSlot(y,aa.y,cy,ry+.175)+up*pfaSlot(y,aa.y,max(cy+ry+1.01,.72*H),.665);
 }else{
  float usable=max(1.75,W-2.*pad);
  float pitch=usable/clamp(floor(usable/(row?5.88:school?7.80:5.63)+.5),1.,school?24.:17.);
  float a=(x-pad)/pitch,ax=aa.x/pitch;
  if(school){
   xGlass=pfaPeriodic(a,ax,.13,.78);
   xFrame=pfaPeriodic(a,ax,.091,.821);
  }else{
   float thickness=row?.025:.060;
   xGlass=pfaLongWindow(x,aa.x,pitch,thickness,pad);
   xFrame=pfaPeriodic(a,ax,.138,.465+thickness)+pfaPeriodic(a,ax,.525,.803+thickness);
  }
  xPair=pfaPeriodic(a,ax,.03,.10)+pfaPeriodic(a,ax,.83,.93);
  float ped=school?max(.96,min(1.56,H*.258)):.66;
  float body=max(1.4,H-ped-.53);
  float bands=clamp(floor(body/(row?2.68:school?4.2:3.42)+.45),1.,school?3.:6.);
  float dy=body/bands;
  float q=(y-ped)/dy,fy=aa.y/dy;
  float bodyMask=pfaBox(y,aa.y,ped,H-.53);
  yGlass=pfaPeriodic(q,fy,school?.33:.29,school?.635:.70)*bodyMask;
  yFrame=pfaPeriodic(q,fy,school?.271:.222,school?.697:.763)*bodyMask;
 }
 float frames=clamp(xFrame*yFrame*end,0.,1.);
 float glass=clamp(xGlass*yGlass*end,0.,frames);
 // Subdivisions are original art and not claimed floor or aperture locations.
 vec3 pigment=school?mix(pfaSwatches[2],pfaSwatches[5],float(i%2)*.78):
  kind==4?mix(pfaSwatches[i],pfaSwatches[7],.37):pfaSwatches[i];
 vec3 paint=mix(stock,pigment,school?.60:kind==4?.53:.64);
 float plinth=pfaBox(y,aa.y,-8.,min(.54,H*.135));
 float crown=pfaSlot(y,aa.y,H-.16,home?.13:.19);
 float underside=pfaSlot(y,aa.y,H-.48,home?.18:.21);
 float detailAA=1.-smoothstep(.095,.64,aa.y);
 float lap=pfaPeriodic(y/detailPitch,aa.y/detailPitch,.02,.19)*detailAA;
 float exterior=1.-frames;
 paint*=1.-.15*plinth-.10*underside-(school?.035:.083)*lap-.090*xPair*end;
 paint=mix(paint,mix(paint,vec3(.58,.565,.48),.44),.72*crown);
 vec3 trim=mix(paint,vec3(.58,.565,.515),home?.44:school?.28:.37);
 // A shaded reveal and a matte blue-grey centre. Neither is transparent.
 vec3 recess=mix(paint,vec3(.050,.074,.083),home?.73:school?.69:.72);
 float sill=pfaSlot(y,aa.y,clamp(.30*H+.26,1.,2.42)-clamp(.17*H,.57,1.04)-.115,.120);
 trim=mix(trim,paint*.80,.34+.22*sill);
 return paint*exterior+trim*(frames-glass)+recess*glass;
}

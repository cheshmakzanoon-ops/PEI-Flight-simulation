/** Illustrative gray membrane; no measured roofing claim.
 * Broad weather tones, intermittent short joints, and two restrained repairs.
 * It uses only the old shader's existing lighting/tint and no added texture. */
export const roofFinishGLSL=`
float peiRoofH(vec2 v){
 vec3 q=fract(v.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.61);return fract((q.x+q.y)*q.z);
}
float peiRoofN(vec2 p){
 vec2 i=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(peiRoofH(i),peiRoofH(i+vec2(1.,0.)),b.x),mix(peiRoofH(i+vec2(0.,1.)),peiRoofH(i+vec2(1.,1.)),b.x),b.y);
}
float peiRoofEdge(vec2 p){
 float r=150.;
 for(int i=0;i<6;i++){
  vec2 a=peiRoofEdgeA[i],b=peiRoofEdgeB[i]-a,v=p-a;
  r=min(r,length(v-b*clamp(dot(v,b)/dot(b,b),0.,1.)));
 }
 return r;
}
vec3 peiExactRoofTone(vec2 p,vec2 dx,vec2 dy){
 vec2 q=abs(dx)+abs(dy);float d=max(q.x,q.y);
 float x=p.x/1.21+.09,xf=clamp(q.x/1.21,.023,.50);
 float along=(1.-smoothstep(.018-xf*.72,.018+xf*.72,abs(fract(x+.5)-.5)))*(1.-smoothstep(.10,.47,xf));
 float y=p.y/7.85+peiRoofH(vec2(floor(x),12.1))*.39,yf=clamp(q.y/7.85,.006,.21);
 float across=(1.-smoothstep(.007-yf,.007+yf,abs(fract(y+.5)-.5)))*(1.-smoothstep(.045,.17,yf))*(1.-along*.65);
 float age=peiRoofN(p*vec2(.193,.075)+vec2(.39,4.21)),mottle=peiRoofN(p*vec2(.366,.175)+vec2(6.36,3.71));
 float res=1.-smoothstep(.91,3.60,d),mineral=peiRoofN(p*vec2(.239,.163)+vec2(13.3,1.5));
 float rim=(1.-smoothstep(.35,1.80,peiRoofEdge(p)))*smoothstep(.14,.83,mineral);
 float roll=(peiRoofN(vec2(floor(x)*.483,2.1))-.5)*.066*(1.-smoothstep(.18,.50,xf));
 vec2 a=abs(p-vec2(20.56,10.04))-vec2(1.86,3.02),b=abs(p-vec2(5.64,14.60))-vec2(1.22,1.49);
 float pixel=max(.026,d*.76),ad=max(a.x,a.y);
 float repair=(1.-smoothstep(-pixel,pixel,ad))*(.78+.19*mottle);
 float olRoofPaleRepair=(1.-smoothstep(-pixel,pixel,max(b.x,b.y)))*(.88+.09*age);
 float edge=(1.-smoothstep(.012-pixel,.012+pixel,abs(ad)))*(1.-smoothstep(.17,.62,d));
 float c=1.+.285*(age-.5)*res+.125*(mottle-.5)*res+roll-.105*rim
      -.079*along*(.55+.60*age)-.085*across-.089*repair+.080*olRoofPaleRepair-.059*edge;
 return c*mix(vec3(1.),vec3(1.025,1.005,.971),rim*.48)*mix(vec3(1.),vec3(.976,.994,1.015),repair*.52);
}
`;

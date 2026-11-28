import {ShaderMaterial,Vector3,FrontSide} from 'three';
/** Original photos supply cues only; all colour and filtered micro-surface is authored here. */
export function makeRangeSurface(sun?:Vector3){
 const direction=(sun??new Vector3(-.64,.67,.36)).clone().normalize();
 return new ShaderMaterial({
  name:'Original range-pair shingles, paint and dormant glass',
  side:FrontSide,transparent:false,toneMapped:true,depthTest:true,depthWrite:true,
  uniforms:{rangeSun:{value:direction},rangeProof:{value:0}},
  vertexShader:`
attribute vec3 pigment;
attribute vec3 grainPoint;
attribute float paintRole,rangeOwner;
varying vec3 W,L,N,R,colour;
flat varying int part,owner;
void main(){
  W=(modelMatrix*vec4(position,1.)).xyz;
  L=grainPoint;R=normal;N=transpose(mat3(viewMatrix))*normalMatrix*normal;
  colour=pigment;part=int(paintRole+.5);owner=int(rangeOwner+.5);
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
}
`,
  fragmentShader:`
uniform vec3 rangeSun;
uniform float rangeProof;
varying vec3 W,L,N,R,colour;
flat varying int part,owner;
float H(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float noise2(vec2 p){
  vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(H(q),H(q+vec2(1,0)),f.x),mix(H(q+vec2(0,1)),H(q+vec2(1,1)),f.x),f.y);
}
float filterNoise(vec2 p){
  return (noise2(p)-.5)*(1.-smoothstep(.16,1.11,max(length(dFdx(p)),length(dFdy(p)))));
}
float courses(vec2 p,float weight){
  float fy=max(.001,fwidth(p.y)),fx=max(.001,fwidth(p.x));
  float row=floor(p.y),u0=p.x+.49*mod(row,2.)+.16*(H(vec2(row,1.35))-.5);
  float k=floor(u0),at=fract(u0);
  float rowSeat=.035*(H(vec2(k,row))-.5);
  float y=abs(fract(p.y+rowSeat+.5)-.5);
  float ledge=(1.-smoothstep(.023,.115+min(fy,.16),y))*(1.-smoothstep(.20,.67,fy));
  float seam=(1.-smoothstep(.014,.065+min(fx,.14),min(at,1.-at)))*(1.-smoothstep(.19,.63,fx));
  float age=(H(vec2(k,row))-.5)*(1.-smoothstep(.25,.88,max(fx,fy)));
  return 1.+weight*(.097*age-.135*ledge-.044*seam);
}
vec2 halfSpace(vec2 t,float intercept,float grade){
  if(abs(grade)<.000001)return intercept<=0.?t:vec2(1.,0.);
  float q=-intercept/grade;
  return grade>0.?vec2(t.x,min(q,t.y)):vec2(max(t.x,q),t.y);
}
// Actual closed linear shaft envelopes, intersecting the 2D projection of the local sun.
// Only the detached floor sees this proxy; it is not a displacement, landscape or released shadow.
float shedReach(vec2 v,vec2 seat,vec2 sun,float y,float h,vec2 a,vec2 b){
  vec2 k=v-seat+sun*y,d=sun*h,m=b-a,t=vec2(0.,1.);
  t=halfSpace(t, k.x-a.x, d.x-m.x); t=halfSpace(t,-k.x-a.x,-d.x-m.x);
  t=halfSpace(t, k.y-a.y, d.y-m.y); t=halfSpace(t,-k.y-a.y,-d.y-m.y);
  return t.y>=t.x?1.:0.;
}
float studioShade(vec2 q,vec2 s){
  const vec2 F=vec2(-4.27,.41),R=vec2(4.10,-.32);
  float x=shedReach(q,F,s,.25,2.29,vec2(2.303,2.075),vec2(1.946,1.901));
  x=max(x,shedReach(q,F+vec2(0.,.89),s,3.58,1.40,vec2(.623),vec2(.623)));
  x=max(x,shedReach(q,R,s,.139,5.707,vec2(2.575),vec2(1.070)));
  x=max(x,shedReach(q,R,s,5.846,1.18,vec2(1.070),vec2(1.011)));
  x=max(x,shedReach(q,R,s,7.10,1.42,vec2(1.008),vec2(1.008)));
  return x;
}
void main(){
  if(rangeProof>.5){
    bool b=rangeProof>2.5?owner>0:owner==int(rangeProof+.5);
    gl_FragColor=vec4(vec3(b?1.:0.),1.);return;
  }
  vec3 n=normalize(N),ln=normalize(R),s=normalize(rangeSun),e=normalize(cameraPosition-W);
  vec3 a=colour;
  float rough=.68, lam=max(0.,dot(n,s));
  float axial=abs(ln.x)>.55?L.z:L.x;
  if(part==0||part==5){
    float glossOnFrame=part==5?0.33:1.;
    a*=courses(vec2(axial*5.13+29.*float(owner),L.y*7.93),glossOnFrame);
    float grains=.038*filterNoise(vec2(axial*4.08,L.y*.81))+.047*filterNoise(vec2(axial*.75,L.y*.53)+3.0);
    float wet=(1.-smoothstep(.26,.83,L.y))*(.12+.16*filterNoise(vec2(axial*1.82,L.y*1.43)));
    a*=1.+grains-wet*(part==5?.38:.52);
    // More local occlusion where the documented rear shaft actually passes under the projecting gallery.
    if(owner==2)a*=1.-.105*exp(-abs(L.y-5.75)*8.)*(1.-smoothstep(.32,.64,n.y));
    rough=part==0?.78:.55;
  }
  if(part==1){
    a*=1.+.19*filterNoise(vec2(axial*3.02,L.y*1.01))+.085*filterNoise(L.xz*1.34+L.y*.71);
    rough=.53;
  }
  if(part==2){
    vec2 q=vec2(abs(ln.x)>.4?L.z:L.x,abs(ln.x)>.4?abs(L.x):abs(L.z));
    a*=courses(q*vec2(6.38,7.41),1.19);
    a*=1.+.22*filterNoise(q*vec2(2.16,1.84))+.22*filterNoise(q*vec2(.62,.77)+3.);
    a=mix(a,vec3(.105,.040,.029),.165+.21*max(0.,-filterNoise(q*vec2(.59,.53)+9.)));
    rough=.78;
  }
  if(part==3||part==9){a*=.85+.12*filterNoise(L.xz*2.67+L.y);rough=.82;}
  if(part==6){
    a*=1.+.15*filterNoise(vec2(L.x*1.63,L.z*.75));rough=.49;
  }
  if(part==7){
    a*=.86+.11*filterNoise(L.xz*5.1+L.y*3.)-.10*filterNoise(L.xz*.73);
    a*=.94-.08*(1.-smoothstep(.025,.26,L.y));
    rough=.90;
  }
  if(part==8){a*=1.+.085*filterNoise(L.xz*18.1+L.y);rough=.36;}
  if(part==10){
    vec2 v=W.xz;
    float broad=.18*filterNoise(v*.102)+.18*filterNoise(v*.35);
    float near=.11*filterNoise(v*2.7)+.066*filterNoise(v*3.9);
    a*=1.+broad+near;
    vec2 si=s.xz/max(s.y,.28);
    vec2 px=fwidth(v);
    vec2 fa=max(px*.85,.086)+.021*length(v)*.04;
    float shadow=0.;
    vec2 extent=vec2(7.2,3.9)+abs(si)*8.55;
    if(all(lessThan(abs(v),extent)))shadow=.44*studioShade(v,si)+.14*(
      studioShade(v+vec2(fa.x,fa.y),si)+studioShade(v+vec2(-fa.x,fa.y),si)+
      studioShade(v+vec2(fa.x,-fa.y),si)+studioShade(v-vec2(fa.x,fa.y),si));
    a*=1.-.37*shadow;
  }
  float horizon=max(-.18,n.y)*.5+.5;
  vec3 h=normalize(e+s);
  float spec=pow(max(0.,dot(n,h)),mix(97.,10.,rough))*.064*(.18+lam);
  vec3 col=a*(mix(vec3(.295,.323,.397),vec3(.594,.634,.693),horizon)+lam*vec3(.83,.757,.654))+spec;
  if(part==4){
    vec3 r=reflect(-e,n);
    float view=abs(dot(e,n)),g=pow(1.-view,4.1);
    float up=smoothstep(-.20,.56,r.y);
    vec3 reflected=mix(vec3(.065,.096,.109),vec3(.362,.450,.503),up);
    float vagueCloud=filterNoise(r.xz*2.6+r.y*1.81);
    float sill=.72+.28*smoothstep(-.02,.78,r.y);
    float wave=.091*vagueCloud;
    float recess=.022*filterNoise(vec2(axial*2.84,L.y*1.72));
    col=mix(a*.43,reflected*sill,.29+.56*g)+wave+recess+vec3(.077,.080,.069)*pow(max(dot(r,s),0.),115.);
  }
  float airy=1.-exp(-length(cameraPosition-W)*.00045);
  if(part==10)airy=1.-exp(-length(cameraPosition-W)*.0016);
  col=mix(col,vec3(.242,.322,.392),airy*.45);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(part==10){
    float haze=smoothstep(250.,700.,length(cameraPosition-W));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.557,.704,.806),haze);
  }
}
`
 });
}

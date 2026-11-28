/** Image-free authored bank shading, on the exact same geometry in either case.
 * World-metre screen filters, no scene inputs and no displacement.
 */
import {Mesh,ShaderMaterial,Vector3} from 'three';
import {makeBankFixtureGeometry} from './bank-geometry.ts';
export const bankVertex=`
attribute vec2 bankLocal;
attribute float bankRole;
varying vec3 qAt,qNorm;
varying vec2 qLocal;
flat varying float qRole;
void main(){
  vec4 world=modelMatrix*vec4(position,1.0);
  qAt=world.xyz;
  qNorm=normalize(mat3(modelMatrix)*normal);
  qRole=bankRole;
  qLocal=bankLocal;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
export const bankFragment=`
uniform vec3 bankSun;
uniform float bankGain,bankProof;
varying vec3 qAt,qNorm;
varying vec2 qLocal;
flat varying float qRole;

// Value + exact gradient inside a cubic interpolant.
vec2 jqHash(vec2 p){
  vec3 x=fract(p.xyx*vec3(.1031,.11369,.13787));
  x+=dot(x,x.yzx+19.19);
  return fract((x.xx+x.yz)*x.zy);
}
vec3 jqNoise(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f),d=6.0*f*(1.0-f);
  float a=jqHash(i).x,b=jqHash(i+vec2(1.,0.)).x;
  float c=jqHash(i+vec2(0.,1.)).x,e=jqHash(i+vec2(1.,1.)).x;
  return vec3(mix(mix(a,b,u.x),mix(c,e,u.x),u.y),
    d.x*mix(b-a,e-c,u.y),d.y*mix(c-a,e-b,u.x));
}
float jqWidth(vec2 dx,vec2 dy){
  // Largest singular value of the world-metre sample Jacobian, metres/pixel.
  float a=dot(dx,dx),b=dot(dy,dy),d=dot(dx,dy);
  return sqrt(max(0.,.5*(a+b+sqrt((a-b)*(a-b)+4.*d*d))));
}
float jqResolved(float span,float mpp){return 1.0-smoothstep(.21,.52,mpp/max(.0001,span));}
vec3 jqLayer(vec2 p,vec2 scale,vec2 salt,float mpp){
  float k=jqResolved(1.0/max(scale.x,scale.y),mpp);
  vec3 m=jqNoise(p*scale+salt);
  return vec3((m.x-.5)*k,m.yz*scale*k);
}
vec3 jqSky(vec3 v){
  float h=clamp(v.y,0.,1.);
  vec3 col=mix(vec3(.395,.527,.574),vec3(.114,.334,.586),pow(h,.53));
  float sunP=pow(max(0.,dot(v,bankSun)),23.);
  vec2 c=v.xz/max(.18,h+.19);
  float n=jqNoise(c*1.38+vec2(1.4,-1.26)).x*.69+
    jqNoise(c*3.21+vec2(8.09,.72)).x*.31;
  float cy=smoothstep(.48,.83,n)*smoothstep(.002,.087,h);
  return mix(col,vec3(.53,.569,.606)+sunP*.081,cy*.49)+sunP*vec3(.058,.038,.008);
}
vec3 jqEarth(vec3 base,vec3 n,vec3 v,float wet,float detailOccl){
  float d=max(0.,dot(n,bankSun));
  vec3 hemis=mix(vec3(.337,.28,.239),vec3(.497,.572,.669),smoothstep(-.08,.84,n.y));
  vec3 h=normalize(bankSun+v);
  float spec=pow(max(0.,dot(n,h)),mix(9.,28.,wet));
  return base*(hemis+d*vec3(.755,.665,.553))*detailOccl
    +spec * mix(.0032,.021,wet)*(.62+.38*d)*vec3(.91,.97,1.0);
}
vec3 jqBevelChips(vec2 p,float mpp){
  // Quasi-random brick-jittered half-space pieces, no atlas or literal material image.
  // Constrain every piece inside its own cell; the boundary has zero coverage.
  vec3 outC=vec3(0.);
  for(int li=0;li<2;++li){
    float width=li==0?.64:.261, height=li==0?.38:.154;
    float res=jqResolved(height,mpp);
    if(res<.00005)continue;
    vec2 u=p/vec2(width,height)+vec2(float(li)*6.1,3.3);
    u.x+=fract(floor(u.y)*.618034);
    vec2 k=floor(u),j=jqHash(k+vec2(34.1,float(li)*33.));
    if(j.x>(li==0?.36:.49))continue;
    vec2 j2=jqHash(k+vec2(93.1,-27.));
    vec2 cent=mix(vec2(.29),vec2(.71),j2);
    vec2 xy=fract(u)-cent;
    float th=(j.y-.5)*.76;
    mat2 B=mat2(cos(th),sin(th),-sin(th),cos(th));
    vec2 r=B*xy;
    float w=.094+.102*j2.x,h=.071+.125*j2.y;
    vec4 side=vec4(abs(r.x)/w,abs(r.y)/h,
       abs(r.x*.64+r.y*.67)/(.78*w+.54*h),
       abs(r.x*.82-r.y*.56)/(.75*w+.56*h));
    float poly=max(max(side.x,side.y),max(side.z,side.w));
    float blur=.055+.29*mpp/height;
    float emb=1.0-smoothstep(.83-blur,1.0+blur,poly);
    float core=1.0-smoothstep(.58-blur,.82+blur,poly);
    float bevel=emb-core;
    float pgment=mix(-.18,.18,j2.x);
    outC+=vec3(emb*pgment+bevel*(r.y>0.?-.055:.044), bevel*sign(r.x)*.11,bevel*sign(r.y)*.14)*res;
  }
  return outC;
}
vec4 jqFaultedFace(vec2 p, vec2 m, vec2 sampleSalt, float centerSpan, float mpp){
  // Local, partially buried facets. Positional jitter is bounded to [.24,.76], not a
  // Voronoi diagram supersampled from images. Only the nearby edge controls the response.
  float fade=jqResolved(centerSpan,mpp);
  if(fade<.00005)return vec4(0.);
  vec2 u=p/m+sampleSalt,b=floor(u),r=fract(u);
  vec2 i1=vec2(0.),i2=vec2(0.),d1=vec2(0.),d2=vec2(0.);
  float f1=100.,f2=100.;
  for(int j=-1;j<=1;++j)for(int i=-1;i<=1;++i){
    vec2 offset=vec2(float(i),float(j));
    vec2 cell=b+offset;
    vec2 delta=offset+.24+.52*jqHash(cell+vec2(10.6,71.3))-r;
    float dist=dot(delta,delta);
    if(dist<f1){
      f2=f1;d2=d1;i2=i1; f1=dist;d1=delta;i1=cell;
    }else if(dist<f2){
      f2=dist;d2=delta;i2=cell;
    }
  }
  vec2 toward=(d1-d2)/m;
  float sz=max(length(toward),.001);
  float distM=(f2-f1)/sz*.5;
  vec2 dM=toward/sz;
  vec2 joint=jqHash(min(i1,i2)*1.307+max(i1,i2)*.63+vec2(41.56,38.3));
  vec2 seed=jqHash(i1+vec2(23.3,15.7));
  // Thin edges taper into the same nearby scar and fade from true metres into pixels.
  float bevel=(.095+.13*joint.y)*centerSpan;
  float blur=mpp*.73;
  float crackM=(.023+.07*joint.x)*centerSpan;
  float shift=clamp(distM/max(.001,bevel+blur),0.,1.);
  float core=smoothstep(0.,bevel+blur,distM);
  float r1=smoothstep(crackM*.31,max(.001,crackM+blur),distM);
  float wedge=shift*(1.-shift)*6./max(.001,bevel+blur);
  float lengthCue=jqNoise((p+sampleSalt)*vec2(.56,1.1)).x;
  float show=(.32+.68*smoothstep(.22,.75,lengthCue))*smoothstep(.24,.71,joint.x);
  float rill=(1.-r1)*show*crackM/max(crackM+blur*.65,.001);
  vec2 plane=(jqHash(i1+vec2(83.4,52.9))-.5)*vec2(.37,.47);
  float depth=(.040+.045*seed.y)*centerSpan;
  vec2 g=plane*core+(.32+.68*show)*dM*(depth*wedge);
  float rockTint=(seed.x-.5)*.15*core;
  float dustTint=(joint.y-.5)*.06*(1.-core);
  return fade*vec4(rockTint+dustTint-.155*rill,rill,g);
}
vec3 jqBank(vec3 p,vec2 uv,vec3 n,vec3 v,float mpp){
  // Shared neutral bulk grade (not simulator stock). The candidate modifies only bank.
  float transition=smoothstep(.03,.87,uv.x);
  float ordinaryWet=(1.0-transition)*.68;
  vec3 oldBase=mix(vec3(.122,.059,.038),vec3(.253,.132,.090),transition);
  if(bankGain<.00001)return jqEarth(oldBase,n,v,ordinaryWet,1.);
  vec2 coord=p.xy;
  vec3 body=jqLayer(coord,vec2(.105,.327),vec2(11.3,63.1),mpp);
  vec3 node=jqLayer(coord,vec2(.23,.53),vec2(-16.7,8.6),mpp);
  vec3 damp=jqLayer(vec2(p.x,uv.x),vec2(.37,1.22),vec2(96.12,3.01),mpp);
  vec3 streak=jqLayer(coord,vec2(.58,.22),vec2(5.14,-58.21),mpp);
  float toeH=.257+.78*streak.x+.27*node.x;
  float seamFade=.093+.35*mpp;
  float toe=(1.0-smoothstep(toeH-seamFade,toeH+seamFade,uv.x))*
    clamp(.68+.62*damp.x+.35*body.x,0.,1.);
  float contactPat=clamp(.38+1.20*node.x+.98*streak.x+.57*body.x,0.,1.);
  float upper=contactPat*(1.-smoothstep(.055,.34+.20*contactPat,uv.y+.41*node.x));
  // Intermittent chipped lenses where firm material survives. Texture-only relief, not measured geology.
  float remnant=smoothstep(-.26,.44,.56*streak.x+.53*body.x+.34*node.x+.16);
  vec2 pA=vec2(coord.x+.28*body.x+.25*streak.x,coord.y+.32*node.x+.16*body.x+.046*coord.x);
  vec2 pB=vec2(coord.x-.18*node.x,coord.y-.17*streak.x-.056*coord.x);
  vec4 broad=jqFaultedFace(pA,vec2(1.88,.61),vec2(3.9,17.52),.81,mpp);
  vec4 small=jqFaultedFace(pB,vec2(.57,.293),vec2(-15.1,21.2),.33,mpp);
  vec4 firm=broad*(.23+.77*remnant);
  vec4 loose=small*(.73-.45*remnant);
  vec3 fineN=jqLayer(coord,vec2(4.1,1.34),vec2(14.97,99.32),mpp);
  vec3 midN=jqLayer(coord,vec2(1.38,.61),vec2(-24.13,2.70),mpp);
  vec3 crum=jqLayer(coord,vec2(4.11,6.28),vec2(39.41,12.80),mpp);
  vec3 pore=jqLayer(coord,vec2(16.4,20.2),vec2(74.59,40.2),mpp);
  vec3 chip=jqBevelChips(coord+vec2(.104*node.x,-.070*body.x),mpp);
  float rill=.162*node.x+.092*body.x+.106*midN.x+.119*fineN.x+.126*crum.x+.099*pore.x;
  float tone=rill+.71*firm.x+.74*loose.x+.75*chip.x;
  float hue=clamp(.44+.71*body.x-.28*node.x+.21*midN.x+.32*firm.x,0.,1.);
  vec3 ferric=mix(vec3(.250,.095,.057),vec3(.314,.164,.107),hue);
  ferric*=1.+tone;
  ferric=mix(ferric,vec3(.096,.043,.029)*(1.+1.28*tone),toe*.78);
  ferric=mix(ferric,vec3(.124,.085,.049)*(1.+tone),upper*.83);
  vec2 g=body.yz*.14+node.yz*.17+midN.yz*.095+fineN.yz*.055+crum.yz*.035+pore.yz*.008
    +firm.zw*.73+loose.zw*.54+chip.yz*.81;
  vec3 along=normalize(vec3(n.z,0.,-n.x));
  vec3 climb=normalize(cross(n,along));
  vec3 normal=normalize(n-along*g.x-climb*g.y);
  float bark=clamp(.5+1.46*(body.x+.66*node.x),0.,1.);
  float organic=(1.-smoothstep(.027,.26+.16*bark,uv.y))
    *smoothstep(.43,.83,bark+.4*crum.x+.3*damp.x);
  ferric=mix(ferric,vec3(.119,.106,.051)*(1.+.55*crum.x+.31*body.x),organic*.63);
  float ao=clamp(.992+.09*node.x+.157*midN.x+.104*fineN.x+crum.x*.134
    -.201*firm.y-.177*loose.y+.12*chip.x-.081*upper-.055*toe
    -.090*max(0.,-n.y)*(.46+.54*remnant),.73,1.08);
  vec3 made=jqEarth(ferric,normal,v,toe,ao);
  vec3 neutral=jqEarth(oldBase,n,v,ordinaryWet,1.);
  return mix(neutral,made,clamp(bankGain,0.,1.));
}
void main(){
  // Derivatives evaluated before any role branch; each role contributes the old depth.
  float faceMpp=jqWidth(dFdx(qAt.xy),dFdy(qAt.xy));
  float flatMpp=jqWidth(dFdx(qAt.xz),dFdy(qAt.xz));
  if(bankProof!=0.){
    bool lit=qRole==bankProof-1.;
    if(bankProof==6.) lit=qRole==3. && qLocal.x<=.16;
    if(bankProof==7.) lit=qRole==3. && qLocal.x>=.82 && qLocal.y>=.68;
    gl_FragColor=vec4(vec3(lit?1.:0.),1.);return;
  }
  vec3 v=normalize(cameraPosition-qAt);
  float ray=distance(qAt,cameraPosition);
  vec3 n=normalize(qNorm);
  vec3 col;
  if(qRole==0.){
    col=jqSky(-v);
  }else if(qRole==1.){
    vec2 p=qAt.xz;
    vec3 m=jqLayer(p,vec2(1.08,1.37),vec2(41.4,91.3),flatMpp);
    vec3 o=jqLayer(p,vec2(.316,.71),vec2(9.6,2.1),flatMpp);
    vec3 a=jqLayer(p,vec2(.071,.26),vec2(51.4,-7.08),flatMpp);
    vec3 nw=normalize(vec3(-(m.y*.058+o.y*.10+a.y*.40),1.,-(m.z*.051+o.z*.081+a.z*.34)));
    vec3 r=reflect(-v,nw);
    float fre=.035+.93*pow(1.-clamp(dot(v,nw),0.,1.),4.6);
    col=mix(vec3(.062,.131,.151)*(1.+.20*a.x+.24*o.x),jqSky(r),fre);
    float glint=pow(max(0.,dot(nw,normalize(bankSun+v))),133.);
    col+=glint*.13*vec3(.91,.90,.77);
  }else if(qRole==2.){
    vec2 p=qAt.xz;
    float coarse=jqLayer(p,vec2(.27,.54),vec2(41.3,1.42),flatMpp).x;
    float grit=jqLayer(p,vec2(7.1,6.5),vec2(1.28,31.3),flatMpp).x;
    float damp=smoothstep(.32,.91,qLocal.y-.27*coarse);
    vec3 c=mix(vec3(.324,.214,.147),vec3(.142,.082,.051),damp);
    col=jqEarth(c*(1.+.31*coarse+.27*grit),n,v,damp,.998);
  }else if(qRole==3.){
    col=jqBank(qAt,qLocal,n,v,faceMpp);
  }else{
    vec2 p=qAt.xz;
    float mott=jqLayer(p,vec2(.101,.149),vec2(3.1,1.1),flatMpp).x;
    float tuft=jqLayer(p,vec2(.72,.58),vec2(5.6,20.1),flatMpp).x;
    float stubble=jqLayer(p,vec2(10.97,8.12),vec2(1.23,28.4),flatMpp).x;
    float edge=1.-smoothstep(.16,1.8,qLocal.x+.9*tuft+.31*mott);
    vec3 grass=mix(vec3(.100,.119,.053),vec3(.179,.167,.072),clamp(.41+.91*mott+.32*tuft,0.,1.));
    grass=mix(grass,vec3(.145,.103,.045),edge*.39);
    col=jqEarth(grass*(1.+.28*tuft+.22*stubble),n,v,0.,1.);
  }
  if(qRole>0.){
    float fog=1.-exp(-ray*.00052);
    col=mix(col,vec3(.381,.479,.507),fog);
  }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makeWoodBankStudy(sun=new Vector3(-.59,.66,.47)){
  if(!(sun.lengthSq()>0)||![sun.x,sun.y,sun.z].every(Number.isFinite))throw new Error('finite light required');
  const geometry=makeBankFixtureGeometry();
  const material=new ShaderMaterial({
    name:'Detached rust sandstone/damp-earth banks, neutral by default',
    uniforms:{bankGain:{value:0},bankProof:{value:0},bankSun:{value:sun.clone().normalize()}},
    vertexShader:bankVertex,fragmentShader:bankFragment,depthTest:true,depthWrite:true,
    fog:false,lights:false,transparent:false,vertexColors:false,toneMapped:true,
  });
  const mesh=new Mesh(geometry,material);mesh.name='Detached coastal-bank study and scene rig';
  mesh.frustumCulled=false;
  return {mesh,material,geometry,setGain(g:number){
    if(!(g===0||g===1))throw new Error('detached comparison accepts only 0 or 1');
    material.uniforms.bankGain!.value=g;
  },dispose(){geometry.dispose();material.dispose();}};
}

/**
 * Parkdale stock-envelope material study. Original procedural finish, not a
 * current facade survey: geometry comes from the existing scene; the map
 * identifies broad building roles only. No actual openings are positioned.
 */
export type Role='school'|'apartments'|'residential';
export type Face={start:number;count:6;metric:readonly [number,number,number,number,number];};
export type ClassSpan={role:Role|'commercial';treatment:boolean;faces:readonly Face[]};
type Vec3=readonly [number,number,number];
type Rhythm={mode:0|1|2;coursesM:number;bayM:number;glass:number;substrate:Vec3};
const gram:Record<Role,Rhythm>={
 school:{mode:0,coursesM:.15,bayM:5.85,glass:.54,substrate:[.405,.253,.176]},
 apartments:{mode:1,coursesM:.25,bayM:4.24,glass:.49,substrate:[.355,.376,.368]},
 residential:{mode:2,coursesM:.18,bayM:5.96,glass:.40,substrate:[.394,.346,.277]}
};
const markerDeclarations='\nflat out int peiParkdaleFace;\n';
const fragmentMain=' void main(){';
const vertexMain=' void main(){vec4 p=modelMatrix*vec4(position,1.);';
const oldGeneric='  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);';
const beforeShade=' vec3 c=tint,n=normalize(normalW);';
const unique=(s:string,x:string)=>s.indexOf(x)>=0&&s.indexOf(x)===s.lastIndexOf(x);
export type ParkdalePlan={
 walls:readonly [number,number,number][];
 bands:Float32Array;
 styles:Float32Array;
 tint:Float32Array;
};
export function makeParkdalePlan(owners:readonly ClassSpan[]):ParkdalePlan|undefined{
 const walls:[number,number,number][]=[];
 const slots:number[]=[],styles:number[]=[],tint:number[]=[];
 const used=new Set<Role>();
 const drawn=new Set<number>();
 for(const row of owners){
  if(!row.treatment){if(row.role!=='commercial')return;continue;}
  if(row.role==='commercial'||used.has(row.role)||row.faces.length<4)return;
  used.add(row.role);
  const {mode,substrate,coursesM,bayM,glass}=gram[row.role];
  for(const f of row.faces){
   const m=f.metric,[w,lo,hi,loB,hiB]=m;
   if(!Number.isSafeInteger(f.start)||f.start<0||f.start%3!==0||f.count!==6||!m.every(Number.isFinite)||w<=0||
     Math.min(hi-lo,hiB-loB)<3||drawn.has(f.start)||drawn.has(f.start+3))return;
   drawn.add(f.start);drawn.add(f.start+3);
   const i=slots.length/4;
   const rhythm=Math.min(w,Math.max(bayM*.825, w/Math.max(1,Math.round(w/bayM))));
   walls.push([f.start,f.start+6,i]);
   slots.push(lo,hi,loB,hiB);styles.push(mode,w,rhythm,coursesM);
   tint.push(...substrate,glass);
   // grammar separates long factory/classroom-like blocks from small
   // blank returns; the chosen baseline triangles themselves stay exact.
  }
 }
 if(used.size!==3)return;
 return {walls:walls.sort((a,b)=>a[0]-b[0]),bands:Float32Array.from(slots),styles:Float32Array.from(styles),tint:Float32Array.from(tint)};
}
export function parkdaleSources(v0:string,f0:string,plan:ParkdalePlan){
 if(!unique(v0,vertexMain)||![fragmentMain,oldGeneric,beforeShade].every(x=>unique(f0,x))||
   !plan.walls.length||[plan.bands,plan.styles,plan.tint].some(a=>a.length!==plan.walls.length*4))return;
 const blocks:{s:number;e:number;i:number}[]=[];
 for(const [s,e,i] of plan.walls){
  const a=blocks.at(-1);
  if(a&&a.e===s&&a.i+(a.e-a.s)/6===i)a.e=e;
  else blocks.push({s,e,i});
 }
 const code=blocks.map(({s,e,i})=>' if(gl_VertexID>='+s+'&&gl_VertexID<'+e+')return '+i+'+(gl_VertexID-'+s+')/6;').join('\n');
 const v=v0.replace(vertexMain,markerDeclarations+'int peiParkdaleRole(){\n'+code+
  '\n return -1;\n}'+vertexMain+'peiParkdaleFace=peiParkdaleRole();');
 const count=plan.walls.length;
 const body=/* glsl */`
flat in int peiParkdaleFace;
uniform vec4 peiParkdaleBand[${count}],peiParkdaleStyle[${count}],peiParkdaleBase[${count}];
uniform float peiParkdaleGain;
float pkIntegral(float x,float w,float lo,float hi){
 return (area(x+w*.5,lo,hi)-area(x-w*.5,lo,hi))/w;
}
float pkFinite(float x,float d,float lo,float hi){
 return max(0.,min(x+d*.5,hi)-max(x-d*.5,lo))/d;
}
float pkSmoothNoise(vec2 at){
 vec2 p=floor(at),q=fract(at);q=q*q*(3.-2.*q);
 return mix(mix(warmWindowHash(p),warmWindowHash(p+vec2(1,0)),q.x),
            mix(warmWindowHash(p+vec2(0,1)),warmWindowHash(p+vec2(1,1)),q.x),q.y);
}
float pkLevel(float relative,float size,float d,float lo,float hi){
 return pkFinite(relative,d,lo*size,hi*size);
}
vec3 pkFinish(vec3 stock,vec3 seed,vec2 uv,vec3 world,float dist,float direct,vec2 px,int lane){
 vec4 metric=peiParkdaleBand[lane],detail=peiParkdaleStyle[lane],paint=peiParkdaleBase[lane];
 float kind=detail.x,W=detail.y, rhythm=detail.z, course=detail.w;
 float fracU=clamp(uv.x/W,0.,1.);
 vec2 bounds=mix(metric.xy,metric.zw,fracU);
 float lo=world.y-bounds.x,head=bounds.y-world.y;
 float gain=peiParkdaleGain*smoothstep(.014,.15,min(lo,head))*smoothstep(.015,.18,min(uv.x,W-uv.x));
 gain*=1.-smoothstep(575.,1190.,dist);
 if(gain<=0.)return stock;
 float size=bounds.y-bounds.x, H=world.y-min(metric.x,metric.z);
 vec2 deriv=max(px,vec2(.004));
 float apertures=smoothstep(2.3,4.6,W);
 float horizontal=uv.x/rhythm, pxGroup=max(.001,deriv.x/rhythm);
 float materialNoise=pkSmoothNoise(vec2(uv.x*.57,H*.69)+vec2(float(lane)*.47,5.71))-.5;
 float weather=pkSmoothNoise(vec2(uv.x*.12,H*.15)+vec2(float(lane)*.812,8.))- .5;
 float joint=pkIntegral(H/course,max(.003,deriv.y/course),.82,.96);
 float lip=pkIntegral(H/course,max(.003,deriv.y/course),.72,.82);
 float detailed=1.-smoothstep(.065,.42,deriv.y);
 vec3 surface=mix(paint.rgb,seed,.32);
 float plinth=1.-smoothstep(.36,1.02,lo);
 float eave=1.-smoothstep(.06,.49,head);
 surface*=.98+materialNoise*.095+weather*.21-.24*plinth-.145*eave;
 if(kind<.5){
  // Long, staggered civic wing: original warm masonry and horizontal
  // ribbon inset become a single site-scale reading, not square pixels.
  // Short returns are deliberately blank.
  float pier=1.-pkIntegral(horizontal,pxGroup,.15,.82);
  float bandA=pkLevel(lo,size,deriv.y,.24,.38),bandB=pkLevel(lo,size,deriv.y,.61,.74);
  float floorBand=pkLevel(lo,size,deriv.y,.185,.205)+pkLevel(lo,size,deriv.y,.556,.574);
  float sunk=(bandA+bandB)*(1.-pier)*apertures;
  float sill=pkLevel(lo,size,deriv.y,.218,.242)+pkLevel(lo,size,deriv.y,.584,.608);
  float perp=pkIntegral((uv.x+course*mod(floor(H/course),2.))/(course*2.7),max(.003,deriv.x/(course*2.7)),.88,.98);
  surface-=vec3(.032,.023,.016)*(joint+perp*.31)*detailed;
  surface+=vec3(.10,.085,.060)*(floorBand*.68+sill*(1.-pier)*.38)*apertures;
  vec3 glass=mix(vec3(.080,.121,.143),vec3(.165,.209,.218),.25+.54*direct);
  surface=mix(surface,glass,sunk*paint.a);
 }else if(kind<1.5){
  // Apartments read as paired vertical bays, with sheltered slate-colour
  // centre stems and a foundation. No balconies or guessed street doors.
  float a=pkIntegral(horizontal,pxGroup,.23,.41),b=pkIntegral(horizontal,pxGroup,.52,.71);
  float i=pkIntegral(horizontal,pxGroup,.12,.83);
  float bandA=pkLevel(lo,size,deriv.y,.24,.42),bandB=pkLevel(lo,size,deriv.y,.56,.76);
  float ledge=pkLevel(lo,size,deriv.y,.211,.231)+pkLevel(lo,size,deriv.y,.53,.55);
  surface*=1.-detailed*(joint*.112-lip*.058)-apertures*i*.09;
  surface+=vec3(.071,.081,.070)*ledge*i*apertures;
  vec3 glass=mix(vec3(.075,.114,.143),vec3(.149,.181,.189),direct*.67);
  surface=mix(surface,glass,paint.a*(a+b)*(bandA+bandB)*apertures);
 }else{
  // A generic mapped residential envelope, not a detached house claim.
  // Scaled painted laps, wide blank corner returns and uneven soft stain.
  float visualBay=uv.x/rhythm;
  // Group accents with an original broad panel and wide blank returns, not
  // another pair of repeated floor stripes or surveyed glazed openings.
  float returnEdge=pkLevel(min(uv.x,W-uv.x),W,deriv.x,.016,.051);
  float boardFace=pkIntegral(visualBay,pxGroup,.16,.77);
  float skirt=pkLevel(lo,size,deriv.y,.12,.158);
  float cap=pkLevel(lo,size,deriv.y,.615,.645);
  float middle=pkLevel(lo,size,deriv.y,.49,.61)*boardFace;
  surface*=1.+detailed*(lip*.11-joint*.16)+weather*.055;
  surface+=vec3(.13,.11,.083)*(skirt*.56+returnEdge*.44+cap*boardFace*.66)*apertures;
  surface=mix(surface,surface*vec3(.76,.80,.86),middle*paint.a*apertures);
 }
 return mix(stock,max(surface,vec3(.025)),clamp(gain,0.,1.));
}
`;
 const f=f0.replace(fragmentMain,body+fragmentMain).replace(beforeShade,
  ' vec2 peiParkdalePixel=vec2(fwidth(uv2d.x),fwidth(wp.y));\n'+beforeShade)
  .replace(oldGeneric,oldGeneric+
    '\n  if(peiParkdaleGain>0.&&peiParkdaleFace>=0&&d<1190.)c=pkFinish(c,tint,uv2d,wp,d,k,peiParkdalePixel,peiParkdaleFace);');
 return {vertexShader:v,fragmentShader:f};
}

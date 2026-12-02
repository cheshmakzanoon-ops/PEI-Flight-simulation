/** Detached original pigment study. No mounting API, artwork payload, new geometry,
 * authored openings, sampled photo, roof or topology editing. */
export type Stages = Readonly<{vertex:string;fragment:string}>;
export const SCOPE = Object.freeze({
  qr: "q03330", sourceOrdinal: 428, wholeDraw: 38067,
  releasedOwner: Object.freeze([27543,27585]),
  walls: Object.freeze([Object.freeze([27543,27549]),Object.freeze([27561,27567])]),
  roof: Object.freeze([27567,27579]),
  gables: Object.freeze([27579,27585]),
});
const VAR = 'varying vec3 tint,wp,normalW;varying float roof,facade;';
const GEO = 'gl_Position=projectionMatrix*viewMatrix*p;';
const PRINT = `  c=mix(c,glassCol,glass*.88);c*=1.-reveal*.24;c+=vec3(.028)*(sill+mullion);
  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);`;
const special = `
// Borrow only the six old corners per pre-pinned quad. Never change the closed wall or any UV interval.
if((ruTimberMode==1||ruTimberMode==2)&&ruTimberRole>0&&roof==0.&&facade==0.){
  float u=uv2d.x,h=uv2d.y,under=4.872357845306397-wp.y;
  vec2 w=wp.xz-vec2(-7160.,4980.);
  float fp=max(fwidth(h),.001);
  // Broad muted timber weather; not image sampling. Every term is continuous in the world
  // (1–8m domains). Realistic <=22cm lap spacing fades below resolution with no steady albedo shift.
  float slow=sin(dot(w,vec2(.240,.290))+.43*sin(dot(w,vec2(.104,-.142))));
  float side=sin(dot(w,vec2(-.438,.220))+.32*slow);
  float channels=sin(dot(w,vec2(.547,.370))+.40*slow);
  float lap=(band(wp.y/.221,.012,.073)-.061)*(1.-smoothstep(.075,.300,fp));
  float loss=.983+.034*slow+.021*side;
  vec3 bare=mix(vec3(.430,.345,.251),vec3(.484,.390,.278),.46+.37*slow);
  vec3 salt=mix(vec3(.398,.350,.285),vec3(.466,.418,.350),.50+.35*side);
  vec3 timber=mix(bare,salt,.23+.13*channels);
  float toe=1.-smoothstep(.22,.84+.55*fp,h);
  float eave=1.-smoothstep(.11,.54+.56*fp,under);
  vec3 skin=timber*(loss-.053*lap-.102*toe-.096*eave)-
     vec3(.0055,.005,.0040)*(.5+.5*channels)*exp(-max(0.,under)*.83);
  // Only the original antialiased stock print band. Upper repeats are quieted, NOT moved or
  // replaced by a new aperture. Aperiodic broad glass contrast groups are artistic, not a survey.
  float oneBand=1.-smoothstep(2.60-.32*fp,3.14+.32*fp,h);
  float fc=.10+fwidth(u);
  float g=ruTimberRole==1?
   max(smoothstep(1.4-fc,4.4+fc,u)*(1.-smoothstep(7.7-fc,11.2+fc,u)),
       smoothstep(13.7-fc,17.2+fc,u)*(1.-smoothstep(22.-fc,25.7+fc,u))) :
   .56+.44*smoothstep(1.4-fc,3.1+fc,u)*(1.-smoothstep(6.1-fc,7.1+fc,u));
  float preserve=ruTimberMode==1?.66:.20+.53*g;
  vec3 eye=normalize(cameraPosition-wp);
  float sky=smoothstep(-.22,.60,reflect(-eye,n).y);
  vec3 softGlass=mix(vec3(.112,.135,.145),vec3(.203,.228,.233),.25+.61*sky);
  vec3 finish=mix(skin,softGlass,glass*preserve*oneBand);
  finish=mix(finish,skin*.84,reveal*oneBand*preserve*.42);
  finish+=vec3(.024,.021,.016)*(sill+.53*mullion)*oneBand*preserve*.74;
  // E0 and E3 share one corner, no seam there. Blend only their opposite, stock-neighbor ends.
  float edge=ruTimberRole==1?
    1.-smoothstep(26.75,28.329790115356445,u) :
    smoothstep(0.,1.18,u);
  vec3 old=c;
  ${PRINT.replace('c=mix(c,glassCol,glass*.88);c*=1.-reveal*.24;c+=vec3(.028)*(sill+mullion);','old=mix(old,glassCol,glass*.88);old*=1.-reveal*.24;old+=vec3(.028)*(sill+mullion);')
     .replace('c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);','old*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);old*=.81+.19*smoothstep(0.,3.8,uv2d.y);')}
  c=mix(old,finish,edge);
}else{
${PRINT}
}`;
const once=(s:string,tag:string,add:string)=>s.split(tag).length===2?s.replace(tag,()=>add):null;
/** Compose a gain-zero/soft/grouped study limited by literal gl_VertexID on the reviewed Q38067 draw.
 * Caller is the detached replay only, verifying actual native stock source hash, all six old arrays and target Y/normal/topology. */
export function timber428(a:Stages,n:number){
 if(n!==SCOPE.wholeDraw||/ruTimber(?:Mode|Role)/.test(a.vertex+a.fragment))return;
 const v=once(a.vertex,VAR,VAR+'\nflat out highp int ruTimberRole;');
 const f=once(a.fragment,VAR,VAR+'\nflat in highp int ruTimberRole;uniform highp int ruTimberMode;');
 const stock=`ruTimberRole=0;
if(gl_VertexID>=27543&&gl_VertexID<27549)ruTimberRole=1;
if(gl_VertexID>=27561&&gl_VertexID<27567)ruTimberRole=2;
`;
 const vertex=v&&once(v,GEO,stock+GEO),fragment=f&&once(f,PRINT,special);
 return vertex&&fragment?{vertex,fragment}:undefined;
}

/** Strict surgery on the literal current stock building shader. Only the
 * detached authored wall actor carries this fork. */
const HEAD='varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const POSITION='facade=facadeStyle;gl_Position=';
const BEGIN='float k=clamp(dot(n,normalize(vec3(-.60,.74,-.31))),0.,1.);';
const END='float mist=1.-exp(-d*.000022);gl_FragColor=vec4(mix(c,vec3(.56,.68,.72),mist),1.);';
const tag='queensWallGain';
const has=(s:string,mark:string)=>s.split(mark).length===2;
export function composeQueensWalls(vertex:string,fragment:string){
 if(vertex.includes(tag)||fragment.includes(tag)||!has(vertex,HEAD)||!has(fragment,HEAD)||!has(vertex,POSITION)||
  !has(fragment,BEGIN)||!has(fragment,END)||!fragment.includes('#include <tonemapping_fragment>')||
  fragment.indexOf(BEGIN)>fragment.indexOf(END)||!vertex.includes('#include <logdepthbuf_vertex>'))return;
 const vary='\n varying vec4 qpWall;varying float qpSubject;';
 const v=vertex.replace(HEAD,HEAD+vary+'\n attribute vec4 edgeMaterial;attribute float wallSubject;')
  .replace(POSITION,'facade=facadeStyle;qpWall=edgeMaterial;qpSubject=wallSubject;gl_Position=');
 const f=fragment.replace(HEAD,HEAD+vary+'\n uniform float '+tag+';').replace(BEGIN,BEGIN+`
 if(queensWallGain>.99){
  float role=floor(qpWall.z+.5),who=floor(qpSubject+.5),s=qpWall.x,h=qpWall.y;
  // Derived illustrative plaster/siding scale. Real cut-out panes and
  // reveals are geometry, rather than another procedural window decal.
  float line=band(h*mix(3.10,5.95,step(2.5,who)*(1.-step(3.5,who))),.025,.125);
  float seam=band(s*.65+.33*mod(floor(h*.48),2.),.025,.08);
  float diffuseGrid=warmWindowHash(floor(vec2(s*.76,h*.57)+who*17.));
  float skirt=1.-smoothstep(.43,1.20,h);
  if(role<.5){
   c*=.87+diffuseGrid*.23;
   c*=1.-fine*(.075*line+.035*seam);
   c=mix(c,c*vec3(.70,.69,.66),.62*skirt);
  }else if(role<1.5){
   c*=.83+.12*min(1.,6.*qpWall.w)+.07*k;
  }else if(role<2.5){
   c*=.93+.10*k;
  }else{
   vec3 eye=normalize(cameraPosition-wp);
   float oblique=1.-clamp(dot(eye,n),0.,1.);
   float strip=smoothstep(.35,.79,fract(h*.71+s*.06));
   c=mix(c,vec3(.120,.172,.185),.19+.32*oblique+.09*strip);
   c*=.91+.09*warmWindowHash(floor(vec2(s*.38,h*.39)+who*11.));
  }
  c*=.61+.51*k;
 }else{
 `).replace(END,'}\n '+END);
 return {vertex:v,fragment:f};
}
export const QUEENS_WALL_GAIN=tag;

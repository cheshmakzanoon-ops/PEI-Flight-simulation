/** Optional stock-N112 diffuse splice for the physical core only.
 * No new textures, layer, auto enable, terrain relight or shader attribution. */
const live='p=w.xyz;vuv=uv;gl_Position=projectionMatrix*viewMatrix*w;';
const stage='col=stationGround(col,p.xz,coast);';
const main=' void main(){';
const tail='gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);';
function insert(x:string,k:string,l:string,before=false){
 const n=x.indexOf(k);if(n<0||n!==x.lastIndexOf(k))throw new Error('old receiver shader ABI differs');
 const i=n+(before?0:k.length);return x.slice(0,i)+'\n'+l+'\n'+x.slice(i);
}
const s=(a:number,b:number,t:number)=>{const q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q);};
export function strength(y:number,u:number,role:number,foot:number,gain:number){
 if( role!==1||gain<=0||Math.abs(y)>=15||u<0||u>=1)return 0;
 return Math.min(1,gain)*s(-15,-11.4,y)*(1-s(11.4,15,y))*(1-s(.46,1,u))*(1-s(.77,1.52,foot));
}
export function graftPhysicalShoulder(v:string,f:string){
 if((v+f).includes('ksShoulder')||!v.includes(live)||!f.includes(stage)||!f.includes(tail)||
    f.includes('kvGain')||!f.includes('vec2 cover=texture2D(coverMap,vuv).rg;'))return;
 return {
  vertexShader:insert(insert(v,main,'attribute vec3 shoulderChart;varying vec3 ksShoulder;',true),live,'ksShoulder=shoulderChart;'),
  fragmentShader:insert(insert(insert(f,main,'varying vec3 ksShoulder;uniform float ksShoulderGain;',true),main,`
 float ksFoot=0.;
 if(ksShoulderGain>0.)ksFoot=max(length(dFdx(p.xz)),length(dFdy(p.xz)));
`),stage,`
 if(ksShoulderGain>0.&&ksShoulder.z>.5&&coast>=204.&&ksShoulder.y<1.&&abs(ksShoulder.x)<15.){
  float t=ksShoulder.y,z=ksShoulder.x;
  float e=smoothstep(-15.,-11.4,z)*(1.-smoothstep(11.4,15.,z))*(1.-smoothstep(.46,1.,t));
  float a=clamp(ksShoulderGain,0.,1.)*e*(1.-smoothstep(.77,1.52,ksFoot));
  // The raised grading, contact and edge shape are in the typed physical
  // mesh. This keeps old texture radiance dominant and does not paint a
  // separate line on the original floor. The exact toe returns old color.
  if(a>0.){
   float k=.5+.5*sin(1.83*z+.73*t)*sin(.51*z+1.61*t);
   vec3 compact=col*mix(vec3(.981,.946,.884),vec3(1.039,1.001,.965),k);
   col=mix(col,compact,.66*a);
  }
 }
`)
 };
}

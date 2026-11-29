import * as T from 'three';

/** Original measured-gallery exterior for Victoria's Leards Front/Palmers Rear.
 * Y values are local to the artwork's plinth; this is not an operating aid. */
type P=readonly [number,number,number];
const C={clap:0xe8e4d7,ivory:0xf1eadd,shadow:0xc9c6b9,flashing:0xb7b1a0,
 paint:0xb22625,bright:0xc4382d,dark:0x862421,crease:0x612625,roof:0x9b302b,
 pane:0x253b41,pale:0x799292,black:0x382f2e,metal:0x705949,wood:0x766958,foot:0x9c9584};
const TAU=2*Math.PI;
class Pack{
 private pos:number[]=[];private norm:number[]=[];private col:number[]=[];private role:number[]=[];
 private tags=new Map<string,[number,number]>();
 mark(id:string,start:number){this.tags.set(id,[start,this.count]);}get count(){return this.pos.length/3;}
 tri(a:P,b:P,c:P,hint:P,color:number,role=0){
  const u=new T.Vector3(...b).sub(new T.Vector3(...a)),v=new T.Vector3(...c).sub(new T.Vector3(...a)),n=u.cross(v);
  if(n.lengthSq()<1e-13)throw Error('Degenerate authored triangle');n.normalize();
  if(n.dot(new T.Vector3(...hint))<0){const p=b;b=c;c=p;n.negate();}
  const rgb=new T.Color(color);
  for(const p of [a,b,c]){this.pos.push(...p);this.norm.push(n.x,n.y,n.z);this.col.push(rgb.r,rgb.g,rgb.b);this.role.push(role);}
 }
 quad(a:P,b:P,c:P,d:P,dir:P,color:number,role=0){this.tri(a,b,c,dir,color,role);this.tri(a,c,d,dir,color,role);}
 face3(g:T.BufferGeometry,m:T.Matrix4,color:number,role=0){
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),nm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3(),vn=new T.Vector3(),co=new T.Color(color);
  for(let k=0;k<(g.index?.count??p.count);k++){const i=g.index?g.index.getX(k):k;v.fromBufferAttribute(p,i).applyMatrix4(m);vn.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();
   this.pos.push(v.x,v.y,v.z);this.norm.push(vn.x,vn.y,vn.z);this.col.push(co.r,co.g,co.b);this.role.push(role);}
  g.dispose();
 }
 beam(a:P,b:P,r:number,color:number,sides=6){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),line=B.clone().sub(A),l=line.length();if(l<.0001)return;
  const m=new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),line.normalize()),new T.Vector3(1,1,1));
  this.face3(new T.CylinderGeometry(r,r,l,sides,1,false),m,color);
 }
 join(mat:T.Material,name:string){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.col,3));g.setAttribute('vicRole',new T.Float32BufferAttribute(this.role,1));
  g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.userData.victoriaRoles=Object.fromEntries(this.tags);return m;
 }
}
const frame=(s:number,u:number,y:number,d:number):P=>{
 switch(s&3){case 0:return [u,y,d];case 1:return [d,y,-u];case 2:return[-u,y,-d];default:return[-d,y,u];}
};
function prism(b:Pack,s:number,x:number,y:number,z:number,w:number,h:number,d:number,col:number){
 const a=y-h/2,c=y+h/2,lo=z-d/2,hi=z+d/2,L=x-w/2,R=x+w/2,F=(u:number,t:number,v:number)=>frame(s,u,t,v),n=(ax:number,ay:number,az:number)=>frame(s,ax,ay,az);
 b.quad(F(L,a,hi),F(R,a,hi),F(R,c,hi),F(L,c,hi),n(0,0,1),col);
 b.quad(F(R,a,lo),F(L,a,lo),F(L,c,lo),F(R,c,lo),n(0,0,-1),col);
 b.quad(F(R,a,hi),F(R,a,lo),F(R,c,lo),F(R,c,hi),n(1,0,0),col);
 b.quad(F(L,a,lo),F(L,a,hi),F(L,c,hi),F(L,c,lo),n(-1,0,0),col);
 b.quad(F(L,c,hi),F(R,c,hi),F(R,c,lo),F(L,c,lo),[0,1,0],col);
 b.quad(F(L,a,lo),F(R,a,lo),F(R,a,hi),F(L,a,hi),[0,-1,0],col);
}
const quadFr=(b:Pack,y0:number,h0:number,y1:number,h1:number,col:number,role=0)=>{
 for(let i=0;i<4;i++)b.quad(frame(i,-h0,y0,h0),frame(i,h0,y0,h0),frame(i,h1,y1,h1),frame(i,-h1,y1,h1),frame(i,0,0,1),col,role);
};
const wall=(y:number)=>2.54+(1.53-2.54)*Math.max(0,Math.min(1,(y-.15)/(6.96-.15)));
function wallPanel(b:Pack,s:number,x:number,y0:number,w:number,h:number,out:number,col:number){
 const u=x-w/2,v=x+w/2,y1=y0+h;b.quad(frame(s,u,y0,wall(y0)+out),frame(s,v,y0,wall(y0)+out),frame(s,v,y1,wall(y1)+out),frame(s,u,y1,wall(y1)+out),frame(s,0,0,1),col);
}
function sash(b:Pack,s:number,x:number,y:number,w:number,h:number,close:boolean){
 wallPanel(b,s,x,y-.055,w+.15,h+.12,.016,C.shadow);
 wallPanel(b,s,x,y,w,h,.028,C.paint);wallPanel(b,s,x,y+.075,w-.15,h-.15,.041,C.ivory);
 wallPanel(b,s,x,y+.105,w-.207,h-.215,.050,C.pane);
 const hoodY=y+h+.031;prism(b,s,x,hoodY,wall(hoodY)+.088,w+.21,.104,.207,C.dark);
 prism(b,s,x,hoodY+.052,wall(hoodY)+.107,w+.25,.035,.229,C.bright);
 prism(b,s,x,y+.023,wall(y)+.070,w+.09,.07,.14,C.dark);
 if(close){wallPanel(b,s,x,y+h*.48,w-.19,.041,.056,C.ivory);wallPanel(b,s,x-.012,y+.12,.026,h-.23,.056,C.shadow);}
}
function entry(b:Pack,s:number,close:boolean){
 const w=1.26,top=2.12,d=2.64; b.quad(frame(s,-w/2,.02,d),frame(s,w/2,.02,d),frame(s,w/2,top,d),frame(s,-w/2,top,d),frame(s,0,0,1),C.paint);
 for(const [ss,c]of [[-1,C.ivory],[1,C.shadow]]){const x=ss*w/2;b.quad(frame(s,x,.02,wall(.02)),frame(s,x,.02,d),frame(s,x,top,d),frame(s,x,top,wall(top)),frame(s,ss,0,0),c);}
 for(const k of [-1,1]){prism(b,s,k*(w/2+.067),1.09,d+.013,.125,2.18,.112,C.ivory);
  prism(b,s,k*.29,1.08,d+.024,.495,1.96,.040,C.bright);
  if(close){
   // Narrow pale stiles + single mid rail of the two-tone museum entrance, not four generic raised panels.
   for(const e of [-1,1])prism(b,s,k*.29+e*.248,1.07,d+.053,.071,1.96,.025,C.ivory);
   prism(b,s,k*.29,.81,d+.057,.50,.15,.024,C.ivory);prism(b,s,k*.29,.19,d+.056,.50,.19,.025,C.ivory);
  }}
 prism(b,s,0,1.06,d+.059,.045,2.06,.051,C.ivory);prism(b,s,0,top,d+.067,1.53,.114,.142,C.ivory);
 const lb=frame(s,-.92,2.16,d+.065),rb=frame(s,.92,2.16,d+.065),peak=frame(s,0,2.605,d+.065);
 b.tri(lb,rb,peak,frame(s,0,0,1),C.ivory);b.tri(frame(s,-.63,2.235,d+.071),frame(s,.63,2.235,d+.071),frame(s,0,2.525,d+.071),frame(s,0,0,1),C.paint);
 for(const k of [-1,1])b.quad(frame(s,k*1.00,2.15,d+.135),frame(s,0,2.646,d+.135),frame(s,0,2.646,wall(2.64)-.04),frame(s,k*1.00,2.15,wall(2.15)-.04),[0,1,0],C.dark);
 if(close){for(const k of [-1,1])prism(b,s,k*.09,1.04,d+.10,.022,.09,.046,C.metal);}
}
function band(b:Pack,N:number,y0:number,r0:number,y1:number,r1:number,col:number,role=0){
 const shape=(i:number,r:number,y:number):P=>[Math.sin((i-.5)*TAU/N)*r,y,Math.cos((i-.5)*TAU/N)*r];
 for(let i=0;i<N;i++){const a=i*TAU/N;b.quad(shape(i,r0,y0),shape(i+1,r0,y0),shape(i+1,r1,y1),shape(i,r1,y1),[Math.sin(a),.001,Math.cos(a)],col,role);}
}
function lantern(b:Pack,near:boolean){
 const N=8,r=1.075,roof=1.165;const local=(i:number,u:number,y:number,d:number):P=>{const a=TAU*i/N;return [Math.cos(a)*u+Math.sin(a)*d,y,-Math.sin(a)*u+Math.cos(a)*d];};
 band(b,N,8.185,r+.07,8.29,r+.07,C.dark);band(b,N,8.29,r,9.01,r,C.paint,3);band(b,N,9.01,r+.020,9.07,r+.020,C.dark);
 band(b,N,9.07,r,10.12,r,C.paint,3);band(b,N,10.12,r+.018,10.33,r+.018,C.dark,3);
 const t=r*Math.sin(Math.PI/N),d=r*Math.cos(Math.PI/N)+.006;
 for(let i=0;i<N;i++){
  // Several plates of the actual drum are painted metal rather than a glass cage.
  if([0,2,3,5,7].includes(i)){const w=t*.81,lo=9.14,hi=10.08;
   b.quad(local(i,-w,lo,d),local(i,w,lo,d),local(i,w,hi,d),local(i,-w,hi,d),local(i,0,0,1),C.pane,2);
   if(near){const j=local(i,-w+.025,lo+.023,d+.002),k=local(i,-w+.025,hi-.015,d+.002);b.beam(j,k,.014,C.dark,5);}
  }
  if(near&&[4,6].includes(i)){
   // Original angular maple daymark, never a navigation light or photograph.
   const leaf:[number,number][]=[[0,-.210],[.011,-.112],[.131,-.133],[.104,-.085],[.233,.009],[.193,.028],[.210,.097],[.137,.075],[.129,.124],[.057,.044],[.082,.197],[.040,.162],[.001,.255],[-.042,.161],[-.079,.191],[-.061,.044],[-.131,.123],[-.139,.074],[-.212,.098],[-.196,.026],[-.232,.006],[-.104,-.084],[-.131,-.134],[-.013,-.113],[-.011,-.208]];
   const outline=leaf.map(([x,y])=>new T.Vector2(x,y));
   for(const [a,c,e]of T.ShapeUtils.triangulateShape(outline,[]))b.tri(local(i,leaf[a][0],9.62+leaf[a][1],d+.011),local(i,leaf[c][0],9.62+leaf[c][1],d+.011),local(i,leaf[e][0],9.62+leaf[e][1],d+.011),local(i,0,0,1),C.ivory);
  }
  if(near){for(const yy of [8.45,9.02,10.21])b.beam(local(i,-t,yy,d),local(i,t,yy,d),.012,C.dark,5); b.beam(local(i,t-.012,8.33,d),local(i,t-.012,10.25,d),.012,C.dark,5);}
 }
 band(b,N,10.30,roof,10.37,roof,C.crease);band(b,N,10.37,roof,10.66,.145,C.roof,3);
 band(b,12,10.66,.145,10.69,.152,C.dark);band(b,12,10.69,.12,10.87,.10,C.paint);band(b,12,10.87,.10,10.96,.15,C.bright);
 band(b,12,10.96,.15,11.035,.124,C.paint);band(b,12,11.035,.124,11.10,.018,C.dark);band(b,8,11.10,.023,11.15,.002,C.crease);
}
/** Coarse angular silhouette for a lighthouse narrower than ~12 pixels:
 * the running game needs neither individual fasteners nor door rails at this size. */
function distanceExterior(){
 const b=new Pack();let k=0;
 quadFr(b,-.29,2.55,.15,2.54,C.foot);quadFr(b,.15,2.54,6.96,1.53,C.clap);b.mark('original cedar taper',k);k=b.count;
 quadFr(b,6.96,1.53,7.53,1.68,C.ivory);quadFr(b,7.53,1.68,8.05,2.19,C.ivory);quadFr(b,8.05,2.19,8.264,2.256,C.ivory);
 b.quad([-2.256,8.264,-2.256],[-2.256,8.264,2.256],[2.256,8.264,2.256],[2.256,8.264,-2.256],[0,1,0],C.flashing);b.mark('flared cornice and raised platform',k);k=b.count;
 for(let s=0;s<4;s++){const y=8.264,r=2.105,dy=.035;
  for(const h of [y+.41,y+.82])b.quad(frame(s,-r,h-dy,r),frame(s,r,h-dy,r),frame(s,r,h+dy,r),frame(s,-r,h+dy,r),frame(s,0,0,1),C.dark);
  for(const dx of [-r,0,r])b.quad(frame(s,dx-.029,y,r),frame(s,dx+.029,y,r),frame(s,dx+.029,y+.82,r),frame(s,dx-.029,y+.82,r),frame(s,0,0,1),C.paint);
 }b.mark('pipe gallery',k);k=b.count;
 band(b,8,8.20,1.095,10.32,1.095,C.paint);band(b,8,10.32,1.165,10.37,1.165,C.crease);band(b,8,10.37,1.165,10.66,.145,C.roof);
 band(b,6,10.66,.13,10.97,.12,C.paint);band(b,6,10.97,.12,11.15,.003,C.dark);b.mark('lantern',k);k=b.count;
 for(const j of [0,2,3]){wallPanel(b,j,0,5.44,.70,1.23,.025,C.dark);wallPanel(b,j,0,5.53,.46,1.05,.042,C.pane);}
 wallPanel(b,3,0,.03,1.3,2.11,.043,C.paint);
 b.tri(frame(3,-.94,2.1,2.65),frame(3,.94,2.1,2.65),frame(3,0,2.62,2.65),frame(3,0,0,1),C.dark);
 b.mark('pediment and sash',k);return b.join(material(false),'Victoria Seaport Museum · distance silhouette');
}
export function buildVictoriaExterior(near:boolean){
 if(!near)return distanceExterior();
 const b=new Pack();let start=b.count;
 quadFr(b,-.29,2.56,.12,2.56,C.foot);quadFr(b,.12,2.56,.185,2.54,C.shadow);quadFr(b,.185,wall(.185),6.96,wall(6.96),C.clap,1);
 for(let i=0;i<4;i++){const widths=.061;for(const k of [-1,1])b.quad(frame(i,k*(wall(.18)-widths),.18,wall(.18)+.004),frame(i,k*wall(.18),.18,wall(.18)+.004),frame(i,k*wall(6.96),6.96,wall(6.96)+.004),frame(i,k*(wall(6.96)-widths),6.96,wall(6.96)+.004),frame(i,0,0,1),C.ivory);}
 b.mark('original cedar taper',start);start=b.count;
 // Concave parabolic cornice: datum-supported platform Z11.314 minus historical local apron ~3.05.
 const rings:[[number,number],...[number,number][]]=[[6.95,1.53],[7.035,1.55],[7.15,1.56],[7.31,1.595],[7.51,1.675],[7.71,1.793],[7.88,1.94],[8.015,2.112],[8.065,2.215]];
 for(let i=1;i<rings.length;i++)quadFr(b,rings[i-1][0],rings[i-1][1],rings[i][0],rings[i][1],i===2?C.shadow:C.ivory);
 quadFr(b,8.065,2.215,8.112,2.270,C.shadow);quadFr(b,8.112,2.270,8.166,2.272,C.ivory);quadFr(b,8.166,2.272,8.205,2.242,C.flashing);
 quadFr(b,8.205,2.242,8.264,2.256,C.ivory);b.quad([-2.256,8.264,-2.256],[-2.256,8.264,2.256],[2.256,8.264,2.256],[2.256,8.264,-2.256],[0,1,0],C.flashing);
 b.mark('flared cornice and raised platform',start);start=b.count;
 for(let s=0;s<4;s++){const y=8.264,r=2.105;for(const x of [-r,0])b.beam(frame(s,x,y,r),frame(s,x,y+.82,r),near?.025:.034,C.paint,near?7:4);
  for(const yy of [y+.41,y+.82])b.beam(frame(s,-r,yy,r),frame(s,r,yy,r),near?.021:.030,C.paint,near?7:4);}
 b.mark('pipe gallery',start);start=b.count;lantern(b,near);b.mark('lantern',start);start=b.count;
 // West-side entrance and sash; neighbouring low sash are generally interpreted from dated views.
 entry(b,3,near);sash(b,3,0,5.45,.65,1.18,near);sash(b,0,0,5.45,.65,1.18,near);sash(b,0,.46,.73,.63,1.19,near);sash(b,2,0,5.45,.65,1.18,near);
 b.mark('pediment and sash',start);return b.join(material(near),'Victoria Seaport Museum · '+(near?'exterior':'distance silhouette'));
}
function material(near:boolean){
 const m=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.78,metalness:.025});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vVictoriaWorld;')
   .replace('#include <project_vertex>','#include <project_vertex>\nvVictoriaWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vVictoriaWorld;')
   .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.56,.68,.72),1.-exp(-distance(cameraPosition,vVictoriaWorld)*.000022));\n#include <tonemapping_fragment>');
  if(!near)return;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float vicRole; varying vec3 vVic; varying float vVR;')
 .replace('#include <begin_vertex>','#include <begin_vertex>\nvVic=position;vVR=vicRole;');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vVic; varying float vVR;
 float vicNoise(vec2 p){return fract(sin(dot(p,vec2(13.711,29.333)))*3107.853);}
 `).replace('#include <color_fragment>',`#include <color_fragment>
 if(vVR>.5 && vVR<1.5){
  float a=abs(vVic.x)>abs(vVic.z)?vVic.z:vVic.x;
  float fy=vVic.y/.112, row=floor(fy), fp=fwidth(fy);
  float coverage=1.-smoothstep(.26,.90,fp),line=1.-smoothstep(.018,max(.055,fp*.73),abs(fract(fy+.5)-.5));
  float bx=a/.155+vicNoise(vec2(row,21.7))*.84,tile=floor(bx),sx=fwidth(a/.155);
  float crack=(1.-smoothstep(.015,max(.069,sx*.72),abs(fract(bx+.5)-.5)))*(1.-smoothstep(.22,.88,sx));
  float grain=(vicNoise(vec2(tile,row))-.5)*.025;
  diffuseColor.rgb*=1.+coverage*(grain-line*.16-crack*.052);
 }else if(vVR>1.5 && vVR<2.5){diffuseColor.rgb*=.92+.08*smoothstep(9.08,10.11,vVic.y);}
 `);};
 m.customProgramCacheKey=()=>near?'pei-victoria-paint-v1':'pei-victoria-distance-v1';return m;
}

import * as T from 'three';

const C={white:0xd9d9ca,cream:0xe0ded2,basal:0x9a9c90,grey:0x777b78,black:0x22282a,
 red:0x873827,panel:0xc2c6ba,glass:0x393534,roof:0x78352c,iron:0x454848,flashing:0x77776a} as const;
type P=[number,number,number];
const weak=(h:number)=>1.2-.49*T.MathUtils.clamp(h/3.11,0,1);

function packet(){
 const pos:number[]=[],n:number[]=[],rgb:number[]=[],tag:number[]=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),expected=new T.Vector3();
 function tris(p:P,q:P,r:P,normal:P,color:number,role=0){
  a.fromArray(p);b.fromArray(q).sub(a);c.fromArray(r).sub(a);b.cross(c);
  if(b.dot(expected.fromArray(normal))<0)[q,r]=[r,q];
  b.fromArray(q).sub(a).cross(c.fromArray(r).sub(a)).normalize();
  const col=new T.Color(color);
  for(const t of [p,q,r]){pos.push(...t);n.push(b.x,b.y,b.z);rgb.push(col.r,col.g,col.b);tag.push(role);}
 }
 function quad(p:P,q:P,r:P,s:P,normal:P,c:number,role=0){tris(p,q,r,normal,c,role);tris(p,r,s,normal,c,role);}
 function take(g:T.BufferGeometry,color:number,role=0){
  const ng=g.index?g.toNonIndexed():g,r=ng.getAttribute('position'),normal=ng.getAttribute('normal');
  for(let j=0;j<r.count;j+=3){
   const p=(k:number)=>[r.getX(j+k),r.getY(j+k),r.getZ(j+k)] as P;
   tris(p(0),p(1),p(2),[normal.getX(j),normal.getY(j),normal.getZ(j)],color,role);
  }
  if(ng!==g)ng.dispose();
  g.dispose();
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,role=0){
  take(new T.BoxGeometry(w,h,d).translate(x,y,z),color,role);
 }
 function mesh(near:boolean){
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['normal',n,3],['color',rgb,3],['wrightMaterial',tag,1]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.computeBoundingBox();g.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.84,metalness:.02});
  mat.onBeforeCompile=s=>{
   // Same faint linear world mist as the Victoria museum, including the far tier.
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWrightsWorld;')
    .replace('#include <project_vertex>','#include <project_vertex>\nvWrightsWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWrightsWorld;')
    .replace('#include <tonemapping_fragment>',
      'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.56,.68,.72),1.-exp(-distance(cameraPosition,vWrightsWorld)*.000022));\n#include <tonemapping_fragment>');
   if(!near)return;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float wrightMaterial; varying vec4 vWright;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nvWright=vec4(position,wrightMaterial);');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec4 vWright;
    float drift(vec2 p){return fract(sin(dot(p,vec2(61.7,91.3)))*41737.21);}
   `).replace('#include <color_fragment>',`#include <color_fragment>
     float role=vWright.w;
     if(role>.5&&role<1.5){
      float h=vWright.y/.108,w=fwidth(h),k=floor(h);
      float u=abs(vWright.x)>abs(vWright.z)?vWright.z:vWright.x;
      float b=u/.161+.67*drift(vec2(k,13.));
      float joint=(1.-smoothstep(.011,.065+fwidth(b)*.55,abs(fract(b)-.5)))*(1.-smoothstep(.19,.80,fwidth(b)));
      float edge=1.-smoothstep(.011,.067+w*.51,abs(fract(h+.5)-.5));
      float age=.91+.12*clamp(vWright.y/.49,0.,1.);
      float hue=drift(vec2(floor(b),k))-.5;
      diffuseColor.rgb*=age+(1.-smoothstep(.20,.80,w))*(.067*hue-.14*edge-.052*joint);
     }
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     if(vWright.w>1.5&&vWright.w<2.5)roughnessFactor=.38;
    `);
  };
  mat.customProgramCacheKey=()=>near?'pauls-bluff-cedar-v1':'pauls-bluff-range-distance-v1';
  const o=new T.Mesh(g,mat);o.name='Wrights Front Range · '+(near?'cedar tower':'distance');return o;
 }
 return {tris,quad,take,box,mesh};
}

/** Layered, self-authored wood exterior based on the heritage photograph
 * and official height. No beacon or artificial operating aid. */
export function createWrightsFrontTower(near:boolean){
 const p=packet();
 const corner=(j:number,s:number,y:number):P=>{
  switch(j&3){case 0:return[-s,y,s];case 1:return[s,y,s];case 2:return[s,y,-s];default:return[-s,y,-s];}
 };
 const wall=(a:number,aw:number,b:number,bw:number,color:number,role=0)=>{
  const outward:P[]=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]];
  for(let j=0;j<4;j++)p.quad(corner(j,aw,a),corner(j+1,aw,a),corner(j+1,bw,b),corner(j,bw,b),outward[j],color,role);
 };
 const sill=near?.087:.066;
 wall(-.22,1.19,sill,1.205,C.basal);
 // Seal the shallow ledge between the skirt and tapered structure. The real
 // camera can approach its corners, so don't leave a see-through trim gap.
 for(let j=0;j<4;j++)p.quad(corner(j,1.205,sill),corner(j+1,1.205,sill),
  corner(j+1,weak(sill),sill),corner(j,weak(sill),sill),[0,1,0],C.basal);
 p.quad(corner(3,1.19,-.22),corner(2,1.19,-.22),corner(1,1.19,-.22),corner(0,1.19,-.22),[0,-1,0],C.basal);
 wall(sill,weak(sill),3.11,.71,C.white,1);
 wall(3.10,.739,3.169,.815,C.cream);
 wall(3.168,.817,3.213,.807,C.flashing);
 for(let j=0;j<4;j++)p.tris(corner(j,.814,3.210),corner(j+1,.814,3.210),[0,3.462,0],[0,1,0],C.roof);
 const x=.0,y=2.742;
 const proud=(h:number)=>weak(h)+.019;
 const flat=(x:number,h:number,w:number,he:number,lift:number,color:number,role=0)=>{
  const yl=h-he*.5,yh=h+he*.5,xl=x-w*.5,xh=x+w*.5;
  p.quad([xl,yl,proud(yl)+lift],[xh,yl,proud(yl)+lift],[xh,yh,proud(yh)+lift],[xl,yh,proud(yh)+lift],[0,0,1],color,role);
 };
 flat(x,y,.747,.707,.011,C.red);
 flat(x,y,.554,.540,.019,C.iron);
 flat(x,y,.510,.495,.023,C.glass,2);
 flat(0,.984,.884,1.788,.020,C.cream);
 flat(0,.994,.759,1.661,.023,C.panel);
 const e=.485,ys=1.813,yt=1.966,zf=1.071,zb=proud(yt)+.041;
 p.quad([-e,ys,zf],[e,ys,zf],[e,yt,zb],[-e,yt,zb],[0,1,0],C.roof);
 p.quad([-e,ys-.032,zf],[e,ys-.032,zf],[e,ys,zf],[-e,ys,zf],[0,0,1],C.iron);
 if(near){
  for(const sign of [-1,1]){
   p.tris([sign*e,ys-.023,zf],[sign*e,ys,zf],[sign*e,yt,zb],[sign,0,0],C.red);
   flat(sign*.422,.99,.038,1.756,.027,C.white);
   flat(sign*.321,.997,.017,1.555,.028,C.cream);
  }
  for(let i=0;i<7;i++)flat(.007,.566+i*.022,.214,.006,.033,C.grey);
  p.box(-.314,1.064,proud(1.064)+.062,.051,.051,.045,C.iron);
  for(const q of [.31,1.65])p.box(-.395,q,proud(q)+.051,.058,.077,.021,C.grey);
  for(const q of [2.43,3.055])flat(0,q,.677,.039,.031,C.red);
 }
 p.take(new T.CylinderGeometry(.062,.073,.187,near?10:5).translate(0,3.544,0),C.iron);
 p.take(new T.CylinderGeometry(.093,.087,.041,near?10:5).translate(0,3.654,0),C.iron);
 p.take(new T.ConeGeometry(.035,.029,near?8:4).translate(0,3.676,0),C.black);
 return p.mesh(near);
}

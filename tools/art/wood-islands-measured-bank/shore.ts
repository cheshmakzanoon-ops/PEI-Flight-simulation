import * as T from 'three';
type XY=[number,number];
type ShapePacket={oldCamera:{viewMatrix:number[];projectionMatrix:number[]};seaY:number;
 signedSubset:{size:XY;origin:XY;extent:XY};nativeScopePolygonXZ:XY[]};
const input=await fetch('./shape.json').then(r=>r.json()) as ShapePacket;
const load=(n:string)=>fetch('./'+n+'.bin').then(r=>{if(!r.ok)throw new Error(n);return r.arrayBuffer()});
const ids=['old-p','old-e','old-wall','dated-p','dated-e','signed-subregion'];
const [op,oi,wall,np,ni,ms]=await Promise.all(ids.map(load));
const renderer=new T.WebGLRenderer({canvas:document.querySelector<HTMLCanvasElement>('#shore')!,antialias:true,alpha:false,preserveDrawingBuffer:true,logarithmicDepthBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(1200,760);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
const simple=new T.Scene();simple.background=new T.Color('#c0d2d8');
const active=new T.PerspectiveCamera();
const nativeView=new T.Matrix4().fromArray(input.oldCamera.viewMatrix),nativeProjection=new T.Matrix4().fromArray(input.oldCamera.projectionMatrix);
const fixed=new T.PerspectiveCamera();fixed.matrixAutoUpdate=false;fixed.matrixWorldAutoUpdate=false;
fixed.matrixWorldInverse.copy(nativeView);fixed.matrixWorld.copy(nativeView).invert();
fixed.matrix.copy(fixed.matrixWorld);fixed.projectionMatrix.copy(nativeProjection);fixed.projectionMatrixInverse.copy(nativeProjection).invert();
fixed.position.setFromMatrixPosition(fixed.matrixWorld);
const sceneSea=Number(input.seaY);
const size=input.signedSubset.size,tex=new T.DataTexture(new Uint8Array(ms),size[0],size[1],T.RedFormat);
tex.colorSpace=T.NoColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
const polygon=input.nativeScopePolygonXZ.map(p=>new T.Vector2(...p));
const nativeMask=()=>({mask:{value:tex},maskStart:{value:new T.Vector2(...input.signedSubset.origin)},maskSize:{value:new T.Vector2(...input.signedSubset.extent)},poly:{value:polygon},kind:{value:0},seaY:{value:sceneSea}});
const vs=`
 varying vec3 p;
 #include <common>
 #include <logdepthbuf_pars_vertex>
 void main(){
  vec4 w=modelMatrix*vec4(position,1.); p=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
  #include <logdepthbuf_vertex>
 }`;
const fs=`
 varying vec3 p;
 uniform sampler2D mask;uniform vec2 maskStart,maskSize,poly[4];uniform float kind,seaY;
 #include <common>
 #include <logdepthbuf_pars_fragment>
 float cross2(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
 float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
 float grain(vec2 q){
  vec2 f=fract(q),g=f*f*(3.-2.*f),i=floor(q);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),g.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),g.x),g.y);
 }
 void main(){
  #include <logdepthbuf_fragment>
  if(kind<4.5){
   for(int i=0;i<4;i++){int j=(i+1)%4;if(cross2(poly[j]-poly[i],p.xz-poly[i])<0.)discard;}
  }
  float m=texture2D(mask,(p.xz-maskStart)/maskSize).r*255.-128.;
  if((kind==0.&&m<0.)||(kind==1.&&m>=0.))discard;
  if(kind==1.||kind==4.){
   float ripple=(grain(p.xz*0.65)+.5*grain(p.xz*.16))/1.5;
   vec3 c=mix(vec3(.048,.12,.147),vec3(.091,.206,.228),.68*ripple+.10);
   gl_FragColor=vec4(c,1.);
  }else{
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   if(!gl_FrontFacing)n=-n;
   if(n.y<0.)n=-n;
   float a=clamp(dot(n,normalize(vec3(-.6,.74,-.31))),0.,1.);
   float steep=clamp(1.-n.y,0.,1.);
   float grains=.68*grain(p.xz*.32+vec2(p.y*.11))+.32*grain(p.xz*1.45);
   float diffuse=.48+.58*a;
   vec3 c=mix(vec3(.172,.129,.086),vec3(.261,.162,.095),.68*grains+.28*steep);
   float high=smoothstep(5.,9.,p.y-seaY)*(1.-smoothstep(.06,.54,steep));
   c=mix(c,vec3(.107,.124,.071)*(.8+.4*grains),.52*high);
   gl_FragColor=vec4(c*diffuse,1.);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
function mesh(p:ArrayBuffer,e:ArrayBuffer|undefined,mode:number){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));
 if(e)g.setIndex(new T.BufferAttribute(new Uint16Array(e),1));
 const u=nativeMask();u.kind.value=mode;
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,blending:T.NoBlending});
 const m=new T.Mesh(g,mat);m.frustumCulled=false;return m;
}
const old=mesh(op,oi,0),oldWall=mesh(wall,undefined,2),dated=mesh(np,ni,3);
old.position.set(33511.66796875,0,59319.59765625);
const seaP=new Float32Array([34000,sceneSea,60600,35600,sceneSea,60600,34000,sceneSea,62000,35600,sceneSea,62000]);
const pE=new Uint16Array([0,2,1,2,3,1]);const oldOcean=mesh(seaP.buffer,pE.buffer,1),newOcean=mesh(seaP.buffer,pE.buffer,4);
simple.add(old,oldWall,dated,oldOcean,newOcean);
const stats={oldLand:old.geometry.index!.count/3,oldWall:oldWall.geometry.getAttribute('position').count/3,datedLand:dated.geometry.index!.count/3};
const draw=(kind:'old'|'dated',view:'literal'|'oblique')=>{
 const off=kind==='old';
 old.visible=oldWall.visible=oldOcean.visible=off;dated.visible=newOcean.visible=!off;
 if(view==='oblique'){
  active.fov=38;active.aspect=1200/760;active.near=.05;active.far=3000;
  active.position.set(34930,79,61318);active.lookAt(34849,0,61198);active.updateProjectionMatrix();active.updateMatrixWorld(true);
 }
 renderer.render(simple,view==='literal'?fixed:active);renderer.getContext().finish();
 return {data:renderer.domElement.toDataURL('image/png'),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,stats};
};
(window as unknown as {shoreDraw:typeof draw}).shoreDraw=draw;
draw('old','literal');

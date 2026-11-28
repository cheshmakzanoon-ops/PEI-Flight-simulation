import * as T from 'three';
type XY=[number,number];
type ShapePacket={oldCamera:{viewMatrix:number[];projectionMatrix:number[]};seaY:number;
 signedSubset:{size:XY;origin:XY;extent:XY};nativeScopePolygonXZ:XY[]};
const input=await fetch('./shape.json').then(r=>r.json()) as ShapePacket;
const load=(n:string)=>fetch('./'+n+'.bin').then(r=>{if(!r.ok)throw new Error(n);return r.arrayBuffer()});
const ids=['old-p','old-e','old-wall','dated-p','dated-e','signed-subregion','dry-body-p','dry-body-e','stock-outside-e'];
const [op,oi,wall,np,ni,ms,joinedP,joinedE,outsideE]=await Promise.all(ids.map(load));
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
const nativeMask=()=>({mask:{value:tex},maskStart:{value:new T.Vector2(...input.signedSubset.origin)},maskSize:{value:new T.Vector2(...input.signedSubset.extent)},poly:{value:polygon},kind:{value:0},smoothOnly:{value:0},waterMarker:{value:0},wallMarker:{value:0},support:{value:new T.Vector4(34654.11120605,61046.56445312,35034.92565918,61360.55847168)},seaY:{value:sceneSea}});
const vs=`
 varying vec3 p,wn;
 #include <common>
 #include <logdepthbuf_pars_vertex>
 void main(){
  vec4 w=modelMatrix*vec4(position,1.); p=w.xyz;wn=(modelMatrix*vec4(normal,0.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
  #include <logdepthbuf_vertex>
 }`;
const fs=`
 varying vec3 p,wn;
 uniform sampler2D mask;uniform vec2 maskStart,maskSize,poly[4];uniform float kind,seaY,smoothOnly,waterMarker,wallMarker;uniform vec4 support;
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
  bool isWater=kind==1.||kind==4.;
  float marker=isWater?waterMarker:kind==2.?wallMarker:0.;
  if(marker>.5){gl_FragColor=vec4(marker<1.5?vec3(227.,34.,107.)/255.:vec3(23.,177.,237.)/255.,1.);return;}
  if(isWater){
   float ripple=(grain(p.xz*0.65)+.5*grain(p.xz*.16))/1.5;
   vec3 c=mix(vec3(.048,.12,.147),vec3(.091,.206,.228),.68*ripple+.10);
   gl_FragColor=vec4(c,1.);
  }else{
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   if(!gl_FrontFacing)n=-n;
   if(n.y<0.)n=-n;
   if(smoothOnly>.5){
    vec2 e=min(p.xz-support.xy,support.zw-p.xz);
    float preserve=smoothstep(0.,24.,min(e.x,e.y));
    n=normalize(mix(n,normalize(wn),preserve*.92));
   }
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
const outside=mesh(op,outsideE,0),joined=mesh(joinedP,joinedE,0);
outside.position.copy(old.position);joined.position.copy(old.position);
joined.geometry.computeVertexNormals();joined.material.uniforms.smoothOnly.value=1;
simple.add(old,oldWall,dated,oldOcean,newOcean,outside,joined);
const stats={oldLand:old.geometry.index!.count/3,oldWall:oldWall.geometry.getAttribute('position').count/3,joinedLand:joined.geometry.index!.count/3,outsideLand:outside.geometry.index!.count/3};
const draw=(kind:'old'|'dated',view:'literal'|'oblique',mask:'stock'|'physical'='stock',water=0,wall=0)=>{
 const off=kind==='old';
 old.visible=off;oldWall.visible=oldOcean.visible=true;
 dated.visible=newOcean.visible=false;outside.visible=joined.visible=!off;
 const keep=mask==='stock';
 old.material.uniforms.kind.value=outside.material.uniforms.kind.value=joined.material.uniforms.kind.value=keep?0:3;
 oldOcean.material.uniforms.kind.value=keep?1:4;
 oldOcean.material.uniforms.waterMarker.value=water;
 oldWall.material.uniforms.wallMarker.value=wall;
 if(view==='oblique'){
  active.fov=38;active.aspect=1200/760;active.near=.05;active.far=3000;
  active.position.set(34930,79,61318);active.lookAt(34849,0,61198);active.updateProjectionMatrix();active.updateMatrixWorld(true);
 }
 renderer.render(simple,view==='literal'?fixed:active);renderer.getContext().finish();
 return {data:renderer.domElement.toDataURL('image/png'),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,stats};
};
(window as unknown as {shoreDraw:typeof draw}).shoreDraw=draw;
draw('old','literal');

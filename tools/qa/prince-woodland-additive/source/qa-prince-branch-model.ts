/** Detached art. The original canopy batch, originals, charts, surface and ground shadows are read-only. */
import * as T from 'three';
import{branchedCrown}from './woodland-volume-geometry.ts';import{leafMask}from './qa-branch-leafmask.ts';import{normalizeFreshCrown}from './qa-prince-branch-normalize.ts';import{normalizedPins}from './qa-branch-geometry-pins.ts';
import{OLD_FOREST_ROLES as rows}from './qa-prince-woodland-roles.ts';import{opaqueCoverageBlend}from './opaque-coverage-alpha.ts';
const VS=`
 attribute vec3 artRoot;attribute vec4 artShape;attribute vec2 artSpin;attribute float artID;
 attribute vec2 branchDetail;
 flat varying float treeRole;flat varying float family;flat varying float treeTone;flat varying float rootRange;flat varying float oldHalfWidth;
 flat varying vec3 oldCenter;flat varying int artCorner;
 varying vec3 treeLocal;varying vec3 world;varying vec3 nrm;varying vec2 card;varying vec2 feature;
 #include <common>
 #include <logdepthbuf_pars_vertex>
 vec3 rotateTree(vec3 p){return vec3(artSpin.x*p.x-artSpin.y*p.z,p.y,artSpin.y*p.x+artSpin.x*p.z);}
 void main(){
  vec3 scale=vec3(artShape.y,artShape.x,artShape.y);
  treeLocal=position;world=artRoot+rotateTree(position*scale);
  nrm=normalize(rotateTree(normal/scale));treeRole=artID;treeTone=artShape.w;family=artShape.z;card=uv;feature=branchDetail;
  artCorner=gl_VertexID+1; vec3 oldNormal=normalize(cameraPosition-(artRoot+vec3(0.,artShape.x*.5,0.)));
  float tilt=smoothstep(.19,.80,oldNormal.y);
  oldCenter=artRoot+vec3(0.,artShape.x*mix(.47,.65,tilt),0.);oldHalfWidth=artShape.y*.5;
  rootRange=length(cameraPosition-(artRoot+vec3(0.,artShape.x*.63,0.)));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  #include <logdepthbuf_vertex>
 }`;
const FS=`
 uniform sampler2D canopy;uniform vec3 canopySun;uniform int qaMode,qaPlane,qaReverse;uniform ivec3 qaTriplet;
 flat varying float treeRole;flat varying float family;flat varying float treeTone;flat varying float rootRange;flat varying float oldHalfWidth;
 flat varying vec3 oldCenter;flat varying int artCorner;
 varying vec3 treeLocal;varying vec3 world;varying vec3 nrm;varying vec2 card;varying vec2 feature;
 #include <common>
 #include <logdepthbuf_pars_fragment>
 `+leafMask+`
 // Sample a tree-scale material field, not a miniaturized copy of an entire tree on every sprig.
 // The canopy atlas and sunlight uniforms are the actual live originals. The two coordinate charts are tree-local and do not track the camera.
 void main(){
  #include <logdepthbuf_fragment>
  const vec2 sideAxis=vec2(.83147,.55557);
  vec2 U=clamp(vec2(.5+dot(treeLocal.xz,sideAxis),treeLocal.y),vec2(.004),vec2(.996));
  vec2 T0=clamp(.5+treeLocal.xz,vec2(.004),vec2(.996));
  vec4 s=texture2D(canopy,vec2((family+U.x)*.25,.5+.5*U.y)),t=texture2D(canopy,vec2((family+T0.x)*.25,.5*T0.y));
  // Real optical filtering on woody ridges and leaf coverage; never write discarded fragments.
  float footprint=length(fwidth(world)),woodU=card.x*5.5+.08*sin(treeLocal.y*15.),woodBlur=fwidth(woodU);
  float rangeFade=smoothstep(50.,59.,rootRange)*(1.-smoothstep(80.,90.,rootRange));
  float seed=fract(feature.y*35.71);float a=1.;vec3 c;
  vec3 sun=normalize(canopySun),n=normalize(nrm);
  if(feature.x>.5){
   bool needle=feature.x>1.5;
   float sprig=leaves(card,needle,seed);
   // Outer tips remain sparse. Preserve real stem/branch geometry even where the atlas support for a sprig is absent.
   float mass=max(s.a,.62*t.a);
   a=sprig*smoothstep(.15,.78,mass);
   float sw=.68*s.a,tw=.32*t.a;
   vec3 fallback=needle?vec3(.033,.071,.026):vec3(.067,.109,.034);
   vec3 albedo=(s.rgb*sw+t.rgb*tw+fallback*.065)/(sw+tw+.065);
   // Leaf lobes are lit through part of the blade; turn the depth-cast brightness slowly through the whole crown.
   vec3 outward=normalize(vec3(treeLocal.x,treeLocal.y*.72-.30,treeLocal.z)+vec3(.0001,.006,0.));
   float envelope=dot(outward,sun),lamp=.79+.19*smoothstep(-.75,.84,envelope)+.11*abs(dot(n,sun));
   float overlap=.73+.24*smoothstep(.12,.82,treeLocal.y)+.09*smoothstep(.06,.43,length(treeLocal.xz));
   float leafTurn=.95+.075*seed+.025*card.y*clamp(1.-footprint*.65,0.,1.);
   c=albedo*treeTone*lamp*overlap*leafTurn;
  }else{
   float side=dot(n,sun);float rib=.5+.5*cos(6.283185*woodU);rib=mix(.5,rib,1.-smoothstep(.18,.70,woodBlur));
   vec3 bark=mix(vec3(.064,.045,.031),vec3(.101,.081,.059),.25+.43*rib+.15*smoothstep(.03,.8,treeLocal.y));
   c=bark*(.65+.37*max(side,0.)+.085*abs(n.y))*(.88+.12*smoothstep(0.,.3,treeLocal.y));
  }
  a*=rangeFade;if(a<.10)discard;
  gl_FragColor=vec4(c,clamp((a-.10)/.90,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(qaMode>0){int id=int(treeRole+.5);vec3 v=vec3(1.,0.,1.);
   if(qaMode==2||qaMode==4){int k=(qaMode==2?id:artCorner)>>(3*qaPlane);v=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1));}
   if(qaMode==3){float d=(viewMatrix*vec4(world-oldCenter,0.)).z;v=vec3(feature.x<.5?1.:0.,d>=1.5?1.:0.,d<=-1.5?1.:0.);}
   if(qaMode==5){if(id==qaTriplet.x)gl_FragColor.r=qaReverse==0?1.:0.;if(id==qaTriplet.y)gl_FragColor.g=qaReverse==0?1.:0.;if(id==qaTriplet.z)gl_FragColor.b=qaReverse==0?1.:0.;}
   else gl_FragColor.rgb=qaReverse==1?vec3(1.)-v:v;
  }
 }`;
type RawMesh=T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
const H=async(a:ArrayBufferView|string)=>{const b=typeof a==='string'?new TextEncoder().encode(a):new Uint8Array(a.buffer as ArrayBuffer,a.byteOffset,a.byteLength);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');};
export async function createArt(scene:T.Scene,mat:T.ShaderMaterial){
 const root=new T.Group();root.name='Prince original depths · isolated material rehearsal';root.visible=false;
 const groups:{o:RawMesh;stem:T.InstancedBufferAttribute;shape:T.InstancedBufferAttribute;spin:T.InstancedBufferAttribute;id:T.InstancedBufferAttribute;ids:number[];tris:number}[]=[];
 const pins=[];
 const newMat=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{canopy:mat.uniforms.canopy,canopySun:mat.uniforms.canopySun,qaMode:{value:0},qaPlane:{value:0},qaReverse:{value:0},qaTriplet:{value:new Int32Array(3)}},alphaToCoverage:true,side:T.DoubleSide,depthTest:true,depthWrite:true,transparent:false,...opaqueCoverageBlend});
 for(let k=0;k<4;k++){
  const fresh=branchedCrown(k);const scale=normalizeFreshCrown(fresh);const p=fresh.getAttribute('position'),n=fresh.getAttribute('normal'),uv=fresh.getAttribute('uv'),e=fresh.index!,det=fresh.getAttribute('branchDetail'),cap=normalizedPins[k],dig=await Promise.all([H(p.array),H(e.array),H(n.array),H(uv.array),H(det.array)]);
  if(dig.some((d,i)=>d!==cap.dig[i])||e.count/3!==cap.tris||p.count!==cap.verts||e.array.constructor!==Uint16Array)throw Error('unexpected normalized original donor');
  const g=new T.InstancedBufferGeometry();for(const k of Object.keys(fresh.attributes))g.setAttribute(k,fresh.getAttribute(k));g.setIndex(e);
  const attr=(n:number)=>new T.InstancedBufferAttribute(new Float32Array(12*n),n).setUsage(T.DynamicDrawUsage);
  const stem=attr(3),shape=attr(4),spin=attr(2),id=attr(1);g.setAttribute('artRoot',stem);g.setAttribute('artShape',shape);g.setAttribute('artSpin',spin);g.setAttribute('artID',id);g.instanceCount=0;
  const o=new T.Mesh(g,newMat);o.frustumCulled=false;o.visible=false;o.castShadow=o.receiveShadow=false;o.name='Original bounded branch '+k;root.add(o);groups.push({o,stem,shape,spin,id,ids:[],tris:cap.tris});
  pins.push({type:k,scale,dig,triangles:cap.tris});
 }
 scene.add(root);
 function bind(c:T.PerspectiveCamera,reg:{id:number;slot:number;tuple:number[]}[],view:number){
  for(const g of groups)g.ids=[];
  for(const old of reg){if(old.id===11||!rows[old.id-1].views.includes(view)||old.slot<0)continue;const [x,y,z,h,w,f,t]=old.tuple;
   const d=Math.hypot(x-c.position.x,y+.63*h-c.position.y,z-c.position.z),horizontal=Math.hypot(x-c.position.x,z-c.position.z);if(d<=50||d>=90||horizontal<=50)continue;
   const g=groups[f],i=g.ids.length,spin=(Math.imul(Math.floor(x*5),0x45d9f3b)^Math.imul(Math.floor(z*5),0x119de1f3))>>>0,rad=spin*(2*Math.PI/4294967296);g.ids.push(old.id);g.stem.setXYZ(i,x,y,z);g.shape.setXYZW(i,h,w,f,t);g.spin.setXY(i,Math.cos(rad),Math.sin(rad));g.id.setX(i,old.id);
  }
  const tri=groups.reduce((a,g)=>a+g.ids.length*g.tris,0);if(tri>21410)throw Error('fresh-authored cap');
  for(const g of groups){g.o.geometry.instanceCount=g.ids.length;g.o.visible=!!g.ids.length;for(const a of[g.stem,g.shape,g.spin,g.id])a.needsUpdate=true;}
  return {ids:groups.map(g=>g.ids.slice()),instances:groups.map(g=>g.ids.map((id,i)=>({id,root:[g.stem.getX(i),g.stem.getY(i),g.stem.getZ(i)],shape:[g.shape.getX(i),g.shape.getY(i),g.shape.getZ(i),g.shape.getW(i)],spin:[g.spin.getX(i),g.spin.getY(i)]}))),tris:tri,draws:groups.filter(g=>g.o.visible).length};
 }
 return{root,groups,mat:newMat,bind,pins,programs:await Promise.all([H(VS),H(FS)])};
}

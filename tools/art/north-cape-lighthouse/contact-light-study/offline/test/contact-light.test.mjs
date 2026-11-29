import test from 'node:test';
import A from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as T from 'three';
import {contactFragment,stageNorthCapeContact,northCapeContactDraw} from '../src/contact-light.ts';
const base=process.env.PEI_SEALED_CHECKOUT;
if(!base)throw Error('Set PEI_SEALED_CHECKOUT to the privately sealed Q647 successor');
const repo=s=>pathToFileURL(resolve(base,s));
const {Terrain}=await import(repo('src/sim/terrain.ts'));
const {Cover}=await import(repo('src/sim/cover.ts'));
const {makeNorthCapeDetachedStudy}=await import(repo('tools/art/north-cape-lighthouse/north-cape-lens-draft.ts'));
const readWorld=n=>readFileSync(repo('public/world/'+n));
const terrainDoc=JSON.parse(readWorld('terrain.json')),coverDoc=JSON.parse(readWorld('cover.json'));
const terrainBytes=Uint8Array.from(gunzipSync(readWorld(terrainDoc.file)));
const coverBytes=Uint8Array.from(gunzipSync(readWorld(coverDoc.file)));
const asset=()=>Uint8Array.from(gunzipSync(readFileSync(new URL('../asset/north-cape-direct-coverage.u8.gz',import.meta.url))));
const worldShader=`
varying vec3 p; uniform sampler2D imageMap,detailMap;
void main(){
 #include <logdepthbuf_fragment>
 vec3 col=texture2D(imageMap,p.xz).rgb;
 col*=.25;
 vec3 terrainDx=dFdx(p),terrainDy=dFdy(p);
 float light=.7,d=10.,coast=85.;
 col*=.90+.31*light;
 gl_FragColor=vec4(mist(col,d,p.y),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;
const keys=['ncContactMode','ncContactCoverage'];
function fixture(){
 const terrain=new Terrain(terrainDoc,new Int16Array(terrainBytes.buffer));
 const cover=new Cover(coverDoc.width,coverDoc.height,coverBytes.slice(),undefined,'46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863');
 const w=(terrain.right-terrain.left)/32,h=(terrain.bottom-terrain.top)/22,x0=terrain.left+w*5,z0=terrain.top;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1080/700,.08,350000);
 const origin=[x0+w/2,0,z0+h/2],g=new T.PlaneGeometry(w,h,112,112).rotateX(-Math.PI/2);
 const p=g.getAttribute('position'),uv=g.getAttribute('uv');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+x0+w/2,z=p.getZ(i)+z0+h/2;
  p.setY(i,terrain.atlasElevation(x,z)+.12);uv.setXY(i,...terrain.uv(x,z));
 }
 const thumb=new T.Texture(),sun=new T.Vector3(-.60,.74,-.31).normalize();
 const stock=new T.ShaderMaterial({fragmentShader:worldShader,uniforms:{sun:{value:sun},imageMap:{value:thumb},detailMap:{value:thumb}}});
 const mesh=new T.Mesh(g,stock);mesh.position.fromArray(origin);scene.add(mesh);
 const art=makeNorthCapeDetachedStudy(true);
 const lod=new T.LOD().addLevel(art.group,0);lod.position.set(-61171.941248259456,5.209488561540124,-61997.00112926205);
 scene.add(lod);
 camera.position.copy(lod.position).add(new T.Vector3(260,58,90));scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);

 let directCalls=[],allowed=true,owns=true,active=true,defaultTarget=null;
 const gl={DRAW_FRAMEBUFFER_BINDING:36006,SAMPLES:32937,SCISSOR_TEST:3089,SAMPLE_COVERAGE:32928,VIEWPORT:2978,
  drawingBufferWidth:1080,drawingBufferHeight:700,getContextAttributes:()=>({depth:true,antialias:true}),
  getParameter:k=>k===36006?defaultTarget:k===32937?4:k===2978?new Int32Array([0,0,1080,700]):0,isEnabled:()=>false,isContextLost:()=>false};
 const r={getRenderTarget:()=>defaultTarget,getContext:()=>gl,sortObjects:true,
  xr:{isPresenting:false,enabled:false},getScissorTest:()=>false,getPixelRatio:()=>1,
  shadowMap:{enabled:false},localClippingEnabled:false,clippingPlanes:[],
  outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,toneMappingExposure:1,
  capabilities:{maxTextures:16,isWebGL2:true,logarithmicDepthBuffer:true,reversedDepthBuffer:false}};
 const original={mesh,geometry:g,material:stock,origin};
 const world={sun,terrain,cover,northCapeLightGroundOwner:()=>owns?original:undefined};
 const q={renderer:r,scene,camera,world,caster:()=>active?art.exterior:undefined,qualified:()=>allowed,
  terrainSha:'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d',
  coverVerified:'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'};
 const dispatch=(...a)=>{directCalls.push(a);};
 const port=northCapeContactDraw(r,dispatch);
 return {q,port,stock,thumb,art,scene,camera,mesh,g,p,uv,gl,r,
  setAllowed:v=>{allowed=v;},setCaster:v=>{active=v;},setReceiver:v=>{owns=v;},setTarget:v=>{defaultTarget=v;},
  direct:()=>directCalls,reset:()=>{directCalls=[];},
  draw:(o=mesh)=>port.direct.call(r,camera,scene,o.geometry,o.material,o,null)};
}
test('literal stock expression/alpha/log depth survive; only the simulated direct term gets a local alternative',()=>{
 const s=contactFragment(worldShader,16);
 A(s&&s.includes('else col*=.90+.31*light;'));
 A(s.includes('col*=.90+.31*light*(1.-ncBlocked)'));
 for(const t of ['col*=.25;','mist(col,d,p.y)','vec4(mist(col,d,p.y),1.)',
  '#include <tonemapping_fragment>','#include <logdepthbuf_fragment>'])A(s.includes(t));
 A(s.includes('#include <colorspace_fragment>\n if(ncContactMode>=2'));
 A.equal(contactFragment(worldShader,2),undefined); // two original samplers + one
 for(const t of ['uniform float ncContactMode;', 'float capeShade();','float windRotorDirect();','float buildingShade();','col*=.90+.31*light;']){
  A.equal(contactFragment(t+worldShader,16),undefined);
 }
});
test('real signed local geometry, field bytes and old pointer-borrowing; altered assets, Cover and ground fail',async()=>{
 const f=fixture(),ctrl=new AbortController(),v0=f.thumb.source.version;
 const t=await stageNorthCapeContact(f.q,asset(),ctrl.signal);
 A(t&&t.valid());
 A.equal(f.thumb.source.version,v0);
 for(const [k,v] of Object.entries(f.stock.uniforms))A.equal(t.variant.uniforms[k],v);
 for(const k of keys)A.equal(k in f.stock.uniforms,false);
 const field=t.variant.uniforms.ncContactCoverage.value;
 A.equal(field.format,T.RedFormat);A.equal(field.image.height,302);
 A.equal(field.image.width,450);A.equal(field.image.data.length,135900);A.equal(field.flipY,false);
 A.equal(field.generateMipmaps,false);A.equal(field.colorSpace,T.NoColorSpace);
 const corrupt=asset();corrupt[249]=(corrupt[249]+1)&255;
 A.equal(await stageNorthCapeContact(f.q,corrupt,ctrl.signal),undefined);
 const oldN=f.g.getAttribute('normal');oldN.setX(10277,.02);
 A.equal(t.valid(),false);
 oldN.setX(10277,0);A(t.valid());
 const old=f.g.index.getX(20151*3);f.g.index.setX(20151*3,10165);
 A.equal(t.valid(),false);f.g.index.setX(20151*3,old);
 t.variant.uniforms.ncContactCoverage.value=new T.Texture();
 A.equal(t.valid(),false);
 t.dispose();A.equal(f.stock.fragmentShader,worldShader);
});
test('one actual same-owner substitute in a scoped arm; all stock peers and direct restoration survive',async()=>{
 const f=fixture(),ctrl=new AbortController(),t=await stageNorthCapeContact(f.q,asset(),ctrl.signal);
 A(t);
 const peer=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());
 const order=()=>{f.draw(peer);f.draw();f.draw(peer);};
 for(const [arm,id] of [['variant-off',0],['shade',1],['role-a',2],['role-b',3]]){
  const proof=f.port.paint(t,()=>true,arm,()=>{A.equal(t.mode.value,id);order();});
  A.deepEqual(proof,{substitutions:1,refused:false});
  const c=f.direct();
  A.deepEqual(c.map(a=>a[3]),[peer.material,t.variant,peer.material]);A.equal(c[1][2],f.mesh.geometry);
  A.equal(c[1][4],f.mesh);A.equal(f.mesh.material,f.stock);A.equal(t.mode.value,0);
  f.reset();
 }
 A.throws(()=>f.port.paint(t,()=>true,'shade',()=>{f.draw();throw Error('own fault');}),/own fault/);
 A.equal(t.mode.value,0);
 f.reset();f.draw();A.equal(f.direct()[0][3],f.stock);A.equal(f.stock.fragmentShader,worldShader);
});
test('program, current caster, source, original target and exact post-sort owner failures remain stock',async()=>{
 const f=fixture(),ctrl=new AbortController(),t=await stageNorthCapeContact(f.q,asset(),ctrl.signal);
 A(t);
 function rejects(linked,mutate=()=>{}){
  A.deepEqual(f.port.paint(t,linked,'shade',()=>{mutate();f.draw();}),{substitutions:0,refused:true});
  A.deepEqual(f.direct().map(a=>a[3]),[f.stock]);A.equal(t.mode.value,0);f.reset();
 }
 rejects(()=>false);rejects(()=>true,()=>f.setReceiver(false));f.setReceiver(true);
 rejects(()=>true,()=>f.setCaster(false));f.setCaster(true);
 rejects(()=>true,()=>f.setTarget({}));f.setTarget(null);
 rejects(()=>true,()=>f.setAllowed(false));f.setAllowed(true);
 rejects(()=>true,()=>f.q.world.sun.x+=.1);
 ctrl.abort();t.dispose();
});

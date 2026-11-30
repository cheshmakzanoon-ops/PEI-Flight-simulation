import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EDGES } from './envelope-core.ts';
import { MeshKernel } from './mesh-kernel.ts';
import { cameras, lensSpec } from './lenses.ts';
const q=new URLSearchParams(location.search);
const mode=q.get('mode')??'finish',lens=q.get('lens')??'front';
if(mode!=='finish'&&mode!=='control')throw Error('not an available detached arm');
const key=cameras[lens as keyof typeof cameras];if(!key)throw Error('not one of the fixed studio lenses');
const r=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
r.setPixelRatio(1);r.setSize(lensSpec.width,lensSpec.height);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
document.body.append(r.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x657881);scene.fog=new T.Fog(0x657881,72,143);
const name=mode==='finish'?'cedar-177-envelope':'cedar-177-control';
const claim=await fetch('./models/'+name+'.json');if(!claim.ok)throw Error('missing asset receipt');
const src=await claim.json();
const asset=await fetch('./models/'+name+'.glb');
if(!asset.ok)throw Error('missing detached asset');
const bytes=await asset.arrayBuffer();
const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
if(bytes.byteLength!==src.byteLength||sha!==src.sha256||src.specimen!==177||src.mode!==mode)throw Error('detached source receipt mismatch');
const root=(await new GLTFLoader().parseAsync(bytes,'./models/')).scene;
let tris=0,primitives=0;
root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;tris+=o.geometry.getAttribute('position').count/3;primitives++;}});
if(tris!==src.triangles||primitives!==src.primitives)throw Error('loaded envelope does not match issued artifact');
scene.add(root);
const floor=-.65;
// Separate neutral cut-section base. Only the top toe loop is inherited, not a georeferenced terrain surface.
const stageG=new MeshKernel();
for(const e of EDGES){const f=e.to3,h=e.length;stageG.quad(0,f(0,floor),f(h,floor),f(h,e.toeB),f(0,e.toeA));}
const stage=new T.Mesh(stageG.geometry(),new T.MeshStandardMaterial({color:0x3b3830,roughness:1}));
stage.castShadow=true;stage.receiveShadow=true;scene.add(stage);
const ground=new T.Mesh(new T.PlaneGeometry(155,155),new T.MeshStandardMaterial({color:0x4a4b45,roughness:.98}));
ground.rotation.x=-Math.PI/2;ground.position.set(7.7,floor-.001,-6.8);ground.receiveShadow=true;scene.add(ground);
const sky=new T.HemisphereLight(0xe0e8f0,0x4a463b,1.70);scene.add(sky);
const sun=new T.DirectionalLight(0xffe8c8,2.10);sun.position.set(-13,24,18);sun.target.position.set(7.65,3.15,-6.8);sun.castShadow=true;scene.add(sun,sun.target);
sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;
sun.shadow.camera.near=.40;sun.shadow.camera.far=95;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.016;
const cam=new T.PerspectiveCamera(lensSpec.fov,lensSpec.width/lensSpec.height,lensSpec.near,lensSpec.far);cam.position.set(key.eye[0],key.eye[1],key.eye[2]);cam.lookAt(new T.Vector3(key.look[0],key.look[1],key.look[2]));
cam.updateMatrixWorld(true);r.render(scene,cam);
const gl=r.getContext(),bounds=new T.Box3().setFromObject(root);
Object.assign(window,{envelopeStudyReady:{mode,lens,sha256:src.sha256,tris,primitives,three:T.REVISION,
 samples:gl.getParameter(gl.SAMPLES),rgba:[gl.RED_BITS,gl.GREEN_BITS,gl.BLUE_BITS,gl.ALPHA_BITS].map(x=>gl.getParameter(x)),
 width:r.domElement.width,height:r.domElement.height,p:cam.projectionMatrix.toArray(),v:cam.matrixWorldInverse.toArray(),
 bounds:[bounds.min.toArray(),bounds.max.toArray()],originalShapeOnly:mode==='control',detachedOnly:true,measuredFinish:false}});

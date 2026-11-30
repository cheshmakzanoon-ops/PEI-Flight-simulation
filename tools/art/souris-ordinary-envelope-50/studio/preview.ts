import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {lenses,lensSpec,studioGradeM} from './lenses.ts';
const p=new URLSearchParams(location.search),mode=p.get('mode')??'finish',lens=p.get('lens')??'street';
if(mode!=='finish'&&mode!=='control')throw Error('available detached modes are finish and control');
const key=lenses[lens as keyof typeof lenses];if(!key)throw Error('unknown exact studio lens');
const name=mode==='finish'?'souris-50-envelope':'souris-50-control';
const [sidecar,body]=await Promise.all([fetch('./models/'+name+'.json'),fetch('./models/'+name+'.glb')]);
if(!sidecar.ok||!body.ok)throw Error('missing detached artifact');
const receipt=await sidecar.json(),raw=await body.arrayBuffer();
const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),p=>p.toString(16).padStart(2,'0')).join('');
if(hash!==receipt.sha256||raw.byteLength!==receipt.byteLength||receipt.mode!==mode||receipt.specimen!=='q130331/50')throw Error('independent asset check failed');
const e=(await new GLTFLoader().parseAsync(raw,'./models/')).scene;
let tris=0,primitives=0;
e.traverse(o=>{if(o instanceof T.Mesh){tris+=o.geometry.getAttribute('position').count/3;primitives++;o.castShadow=true;o.receiveShadow=true;}});
if(tris!==receipt.triangles||primitives!==receipt.primitives)throw Error('detached received primitives do not match');
const s=new T.Scene();s.background=new T.Color(0x7a8a90);s.fog=new T.Fog(0x7a8a90,91,155);s.add(e);
// Neutral display plate at the contact-area rounded scale. It is not a stock
// terrain/camera reproduction, is never serialized and is identical in both arms.
const g=new T.Mesh(new T.PlaneGeometry(170,170),new T.MeshStandardMaterial({color:0x595c54,roughness:1}));
g.rotation.x=-Math.PI/2;g.position.set(15,studioGradeM,-10);g.receiveShadow=true;s.add(g);
const sky=new T.HemisphereLight(0xe0edfa,0x574e43,1.42);s.add(sky);
const sun=new T.DirectionalLight(0xffe4be,2.22);
sun.position.set(24,32,39);sun.target.position.set(15,3,-9);sun.castShadow=true;s.add(sun,sun.target);
sun.shadow.camera.left=-31;sun.shadow.camera.right=31;sun.shadow.camera.top=27;sun.shadow.camera.bottom=-28;
sun.shadow.camera.near=.45;sun.shadow.camera.far=96;sun.shadow.mapSize.set(2048,2048);
sun.shadow.bias=-.00014;sun.shadow.normalBias=.016;
const r=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
r.setPixelRatio(1);r.setSize(lensSpec.width,lensSpec.height);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;document.body.append(r.domElement);
const cam=new T.PerspectiveCamera(lensSpec.fov,lensSpec.width/lensSpec.height,lensSpec.near,lensSpec.far);cam.position.set(...(key.eye as readonly [number,number,number]));
cam.lookAt(new T.Vector3(...key.look));cam.updateMatrixWorld(true);r.render(s,cam);
const gl=r.getContext(),bounds=new T.Box3().setFromObject(e);
Object.assign(window,{envelopeStudyReady:{mode,lens,sha256:hash,tris,primitives,three:T.REVISION,samples:gl.getParameter(gl.SAMPLES),
 rgba:[gl.RED_BITS,gl.GREEN_BITS,gl.BLUE_BITS,gl.ALPHA_BITS].map(x=>gl.getParameter(x)),width:r.domElement.width,height:r.domElement.height,
 p:cam.projectionMatrix.toArray(),v:cam.matrixWorldInverse.toArray(),bounds:[bounds.min.toArray(),bounds.max.toArray()],
 outlinesOnlyControl:mode==='control',displayPlaneNotTerrain:true,sceneCalls:r.info.render.calls,sceneTriangles:r.info.render.triangles,detachedOnly:true,derivedVirtualBuilding:'q130331/50',realPropertyNotIdentified:true}});

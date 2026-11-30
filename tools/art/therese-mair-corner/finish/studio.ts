import {ACESFilmicToneMapping,AmbientLight,Color,DirectionalLight,Fog,HemisphereLight,Mesh,MeshStandardMaterial,
 MeshBasicMaterial,PCFShadowMap,PerspectiveCamera,PlaneGeometry,Scene,SRGBColorSpace,Vector3,WebGLRenderer} from 'three';
import {makeMairExterior} from '../mair.ts';
import {mairFinishedV2} from './finish-v2.ts';
const canvas=document.querySelector<HTMLCanvasElement>('#frame');
if(!canvas||innerWidth!==1600||innerHeight!==1000||devicePixelRatio!==1)throw new Error('Fixed actual 1600 × 1000 author reference');
const opt=new URLSearchParams(location.search);
const eyes:Readonly<Record<string,readonly [readonly number[],readonly number[]]>>={
 corner:[[-13.2,6.5,21.2],[0,3.85,0]],
 dwelling:[[5.0,3.6,17.2],[1.6,3.1,4.1]],
 shop:[[-11.8,3.75,12.2],[-4.4,2.7,4.8]],
 eaves:[[-11.5,10.2,18.0],[-1.6,6.25,2.0]]
};
const chosen=eyes[opt.get('view')??'corner'];if(!chosen)throw Error('No other art crop registered');
const render=new WebGLRenderer({canvas,alpha:false,antialias:true});
let shaderErrors=0;render.debug.onShaderError=()=>{shaderErrors++;};
render.setPixelRatio(1);render.setSize(1600,1000,false);
render.outputColorSpace=SRGBColorSpace;render.toneMapping=ACESFilmicToneMapping;render.toneMappingExposure=1.15;
render.shadowMap.enabled=true;render.shadowMap.type=PCFShadowMap;
const scene=new Scene();
scene.background=new Color(0xc0c9cc);scene.fog=new Fog(0xc0c9cc,21,90);
const camera=new PerspectiveCamera(42,1.6,.05,150);
camera.position.fromArray(chosen[0]);camera.lookAt(new Vector3().fromArray(chosen[1]));
const material=opt.get('material')??'base';
if(!['base','wear-v2','mask-roof','mask-glass'].includes(material))throw Error('Exact study material only');
const refined=material==='wear-v2',mask=material.startsWith('mask-');
if(mask){scene.background=new Color(0);scene.fog=null;}
const target=material==='mask-roof'?'roof':'glazedPanes';
const model=makeMairExterior(refined?{materialFor:mairFinishedV2}:mask?{materialFor:r=>new MeshBasicMaterial({color:r===target?0xffffff:0,toneMapped:false})}:{}).group;
model.traverse(o=>{if(o instanceof Mesh){o.castShadow=true;o.receiveShadow=true;}});
const ground=new Mesh(new PlaneGeometry(200,200),mask?new MeshBasicMaterial({color:0,toneMapped:false}):new MeshStandardMaterial({color:0xa4a69e,roughness:.94}));
ground.rotateX(-Math.PI/2);ground.position.y=-.045;ground.receiveShadow=true;
const sky=new HemisphereLight(0xdce9ff,0xb2a9a0,2.3);
const bounce=new AmbientLight(0xebf2f2,.17),sun=new DirectionalLight(0xffecd1,2.8);
sun.castShadow=true;sun.position.set(-11,20,16);sun.target.position.set(0,2,0);
Object.assign(sun.shadow.camera,{left:-14,right:14,top:16,bottom:-16,near:1,far:65});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.016;sun.shadow.bias=-.00025;
scene.add(ground,model,sky,bounce,sun,sun.target);
render.render(scene,camera);
const gl=render.getContext(),n=render.info.render;
Object.defineProperty(window,'__mairStudioReceipt',{value:()=>{
 const err=gl.getError();
 return {view:opt.get('view'),material,triangles:n.triangles,calls:n.calls,samples:gl.getParameter(gl.SAMPLES),error:err,shaderErrors};
}});

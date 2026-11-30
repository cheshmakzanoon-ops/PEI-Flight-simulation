import {ACESFilmicToneMapping,Color,DirectionalLight,EdgesGeometry,GridHelper,HemisphereLight,
 LineBasicMaterial,LineSegments,OrthographicCamera,Scene,SRGBColorSpace,Vector3,WebGLRenderer} from 'three';
import {makeMairMuseumRoofCore} from '../museum-roof-core.ts';
const obj=makeMairMuseumRoofCore(),canvas=document.querySelector<HTMLCanvasElement>('#render');
if(!obj||!canvas||innerWidth!==1280||innerHeight!==820||devicePixelRatio!==1)throw Error('Fixed local visual proof only');
const v=new URLSearchParams(location.search).get('view');
const cam=new OrthographicCamera(-11.7,11.7,7.4953125,-7.4953125,.1,110);cam.position.fromArray(v==='hinge'?[19,4,0]:[11,24,11]);
cam.lookAt(new Vector3(-1,.15,.25));
const r=new WebGLRenderer({canvas,antialias:true,alpha:false});
r.setSize(1280,820,false);r.setPixelRatio(1);r.outputColorSpace=SRGBColorSpace;r.toneMapping=ACESFilmicToneMapping;
let shaderErrors=0;r.debug.onShaderError=()=>{shaderErrors++;};
const s=new Scene();s.background=new Color(0xdbe2df);s.add(obj.group);
for(const m of obj.parts){const e=new LineSegments(new EdgesGeometry(m.geometry,1),new LineBasicMaterial({color:0x1c4740}));m.add(e);}
const base=new GridHelper(18,18,0x9aaea5,0xaebdb4);base.position.set(-2,-2.6,0);s.add(base);
const sun=new DirectionalLight(0xffefdd,2.55);sun.position.set(4,10,-6);s.add(sun,new HemisphereLight(0xf2f9ff,0x8fa39c,1.85));
r.render(s,cam);
const gl=r.getContext();
Object.defineProperty(window,'__mairCoreProof',{value:()=>({v,samples:gl.getParameter(gl.SAMPLES),error:gl.getError(),shaderErrors,
 triangles:r.info.render.triangles,exactRoles:obj.parts.map(x=>x.userData.role),unplaced:obj.group.userData.worldAnchor===false})});

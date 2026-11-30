import * as T from 'three';
import {makeStockGeometry,makeStockMaterial,makeServiceMaterial,studioCenter,studioPose,stock,type StudioView,type StudioArm} from './service.ts';
import './studio.css';

const raster=stock.raster;
const canvas=document.querySelector<HTMLCanvasElement>('#studio')!;
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,logarithmicDepthBuffer:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(raster.pixelRatio);
renderer.setSize(raster.width,raster.height,false);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene();
scene.background=new T.Color(0xc9d5db);
const old=makeStockMaterial();
const materials={old,neutral:makeServiceMaterial(old,0),service:makeServiceMaterial(old,1)};
const shell=new T.Mesh(makeStockGeometry(),old);
shell.matrix.fromArray(stock.model);shell.matrixAutoUpdate=false;
shell.name='Illustrative service shell · exact original layout';
scene.add(shell);
const yard=new T.Mesh(new T.PlaneGeometry(190,160),new T.MeshBasicMaterial({color:0x98948b}));
yard.position.copy(studioCenter);
yard.rotation.x=-Math.PI/2;scene.add(yard);
const camera=new T.PerspectiveCamera(raster.fov,raster.width/raster.height,.12,240);
let view:StudioView='joinery',arm:StudioArm='old';
const status=document.querySelector('#state')!;
const choices=[...document.querySelectorAll<HTMLButtonElement>('button[data-view],button[data-arm]')];
const render=(nextView:StudioView,nextArm:StudioArm)=>{
 if(!Object.hasOwn(materials,nextArm))throw Error('Unregistered studio arm');
 const {eye,target}=studioPose(nextView);
 view=nextView;arm=nextArm;
 shell.material=materials[arm];camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld(true);
 renderer.render(scene,camera);
 status.textContent=stock.views[view].label+' / '+(arm==='service'?'Illustrative utility finish':arm==='neutral'?'Neutral control':'Original wall shader');
 for(const b of choices)b.setAttribute('aria-pressed',String((b.dataset.view??b.dataset.arm)===(b.dataset.view?view:arm)));
};
for(const b of choices)b.onclick=()=>render((b.dataset.view??view) as StudioView,(b.dataset.arm??arm) as StudioArm);
const receipt=()=>{
 const gl=renderer.getContext();
 return {view,arm,width:canvas.width,height:canvas.height,samples:gl.getParameter(gl.SAMPLES),
  oldTriangleCount:stock.triangles,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  projection:camera.projectionMatrix.toArray(),viewMatrix:camera.matrixWorldInverse.toArray(),model:shell.matrixWorld.toArray(),
  geometry:stock.geo.position.hash,source:stock.shader.fragmentHash};
};
render('joinery','old');
const capture=(fixedView:StudioView,arms:readonly StudioArm[])=>{
 if(!arms.length||arms.length>8)throw Error('Explicit bounded studio arms required');
 return arms.map(nextArm=>{
  render(fixedView,nextArm);
  return {receipt:receipt(),png:canvas.toDataURL('image/png')};
 });
};
Object.assign(window,{serviceSidingStudy:Object.freeze({ready:true,render,receipt,capture})});

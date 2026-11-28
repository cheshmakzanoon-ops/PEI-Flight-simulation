import {ACESFilmicToneMapping,Color,Mesh,PerspectiveCamera,Scene,SRGBColorSpace,Vector3,WebGLRenderer} from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeChurchDetached,churchStudioGround} from '../church-core.ts';
import {makeChurchForged} from './forged-finial.ts';
import plan from './view-plan.json';
const canvas=document.querySelector<HTMLCanvasElement>('#church')!,panel=document.querySelector<HTMLElement>('#viewport')!,status=document.querySelector<HTMLElement>('#status')!;
const modelButtons=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-model]')),lensButtons=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-view]'));
document.querySelector<HTMLAnchorElement>('a[data-still]')!.href=new URL('./proof/paired-iron.webp',import.meta.url).href;
function init(){
 const renderer=new WebGLRenderer({canvas,alpha:false,antialias:true});renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 const scene=new Scene();scene.background=new Color(0x7a8d98);
 const core=makeChurchDetached(),wrought=makeChurchForged();const fg=churchStudioGround(),floor=new Mesh(fg,core.material);
 scene.add(core.mesh,wrought.mesh,floor);core.mesh.visible=false;
 const camera=new PerspectiveCamera(26.6,1,.06,320);const controls=new OrbitControls(camera,canvas);
 controls.enableDamping=false;controls.enablePan=false;controls.maxPolarAngle=Math.PI*.96;
 const target=new Vector3();let raf=0,disposed=false,close=true,fov=26.6,lens=plan.view[0].name,model='new';
 function draw(){raf=0;if(disposed)return;const w=Math.max(1,panel.clientWidth),h=Math.max(1,panel.clientHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(w,h,false);camera.aspect=w/h;
  camera.fov=Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,1.05/camera.aspect))*360/Math.PI;camera.updateProjectionMatrix();renderer.render(scene,camera);}
 function request(){if(!raf&&!disposed)raf=requestAnimationFrame(draw);}
 function update(){core.mesh.visible=model==='old';wrought.mesh.visible=!core.mesh.visible;for(const b of modelButtons)b.setAttribute('aria-pressed',String(b.dataset.model===model));for(const b of lensButtons)b.setAttribute('aria-pressed',String(b.dataset.view===lens));
  const subject=model==='old'?'Original block-in':'Forged detail';const name=close?(lens==='ornament-front'?'Front':'Three-quarter'):'Whole church';status.textContent=`${subject} · ${name}. ${close?'Drag to rotate; use the view buttons to reset.':'The surrounding church geometry is unchanged.'}`;canvas.setAttribute('aria-label',`${subject}: ${name}, detached 2012 church`);request();}
 function setView(name:string){const v=plan.view.find(x=>x.name===name);if(!v)return;lens=v.name;fov=v.fov;close=lens!=='northwest-context';camera.position.fromArray(v.eye);target.fromArray(v.aim);controls.minDistance=close?.68:8;controls.maxDistance=close?7:65;controls.target.copy(target);controls.update();update();}
 const onModel=(e:Event)=>{const s=(e.currentTarget as HTMLButtonElement).dataset.model;if(s==='new'||s==='old'){model=s;update();}};
 const onLens=(e:Event)=>setView((e.currentTarget as HTMLButtonElement).dataset.view??'');
 modelButtons.forEach(b=>b.addEventListener('click',onModel));lensButtons.forEach(b=>b.addEventListener('click',onLens));controls.addEventListener('change',request);
 const resize=new ResizeObserver(request);resize.observe(panel);setView(plan.view[0].name);
 function stop(){if(disposed)return;disposed=true;resize.disconnect();if(raf)cancelAnimationFrame(raf);controls.removeEventListener('change',request);controls.dispose();scene.remove(core.mesh,wrought.mesh,floor);fg.dispose();core.dispose();wrought.dispose();renderer.dispose();modelButtons.forEach(b=>b.removeEventListener('click',onModel));lensButtons.forEach(b=>b.removeEventListener('click',onLens));}
 addEventListener('pagehide',e=>{if(!e.persisted)stop();});canvas.addEventListener('webglcontextlost',()=>{stop();status.textContent='The graphics context was lost. The rendered comparison is available beside the viewer.';});
}
try{init();}catch{status.textContent='WebGL is unavailable. Open the rendered comparison in the sidebar.';[...modelButtons,...lensButtons].forEach(b=>{b.disabled=true;});}

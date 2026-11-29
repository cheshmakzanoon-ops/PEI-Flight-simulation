import * as T from 'three';
import input from '../source.json';
import crops from '../CROPS.json';
import crownEFI from '../stand-crown.json';
import { makeLiveCrownStudio } from './v3-model.ts';
import type {StudySource,Arm} from './model.ts';
import './style.css';

const canvas=document.querySelector<HTMLCanvasElement>('#woodland')!;
const copy=document.querySelector<HTMLElement>('#current')!;
const list=document.querySelector<HTMLElement>('#bench')!;
const kind=(x:Arm)=>x==='reference'?'V2 reference · same complete stand':x==='crown'?'01 · EFI crown placement':'02 · placement + direct ground shade';
const data=input as unknown as StudySource;
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(1080,700,false);
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;
const scene=makeLiveCrownStudio(data,crownEFI);
type Focus='300'|'650';
type Proof=ReturnType<typeof set>;
let frame:Focus='300',look:Arm='finish';
function set(next:Focus,arm:Arm){
 const selected=scene.select(next,arm);frame=next;look=arm;
 renderer.render(selected.scene,selected.camera);
 const eye=data.cameras.find(c=>c.id===next)!;
 copy.textContent=`${kind(arm)}  /  ${Number(eye.distance).toFixed(1)} m after departure`;
 for(const b of document.querySelectorAll<HTMLButtonElement>('button'))b.setAttribute('aria-pressed',String(b.dataset.cut===next||b.dataset.look===arm));
 return {frame:next,look:arm,width:canvas.width,height:canvas.height,SAMPLES:renderer.getContext().getParameter(renderer.getContext().SAMPLES),
  actual:{...renderer.info.render},p:[...eye.p],v:[...eye.v],eye:[...eye.eye],localView:[...selected.camera.matrixWorldInverse.elements],
  origin:[...data.origin],crop:crops[next],scene:scene.stats};
}
const control={ready:false,frame:frame as Focus,look:look as Arm,stats:undefined as Proof|undefined,
 set(next:Focus,arm:Arm){const s=set(next,arm);control.frame=next;control.look=arm;control.stats=s;return s}};
declare global {interface Window {woodlandStudy?:typeof control}}
window.woodlandStudy=control;
list.addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest('button');if(!b)return;
 control.set((b.dataset.cut??frame) as Focus,(b.dataset.look??look) as Arm);
});
control.set(frame,look);control.ready=true;
window.addEventListener('pagehide',()=>{scene.dispose();renderer.dispose()},{once:true});

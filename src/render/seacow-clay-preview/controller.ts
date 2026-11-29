import type {Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,ShaderMaterial,Mesh} from 'three';
import {MaterialFlightGate,type SceneStamp} from './flight-gate.ts';
import {warmSeacowClay} from './seacow-live-lease.ts';
import {SEACOW_CLAY_LABEL} from './option.ts';
import rawPin from './seacow-owner-local.json';

type Phase='waiting'|'ready'|'stock'|'other';
type Lease=NonNullable<Awaited<ReturnType<typeof warmSeacowClay>>>;
type Frame='dispatch'|'retained'|'other';
const pin={...rawPin,rectangle:rawPin.rectangle as [number,number,number,number],
 horizontalFacing:rawPin.horizontalFacing as [number,number]};
const empty:SceneStamp={inSupportedDispatchOrFlight:false,contextHealthy:false,
 validatedStockReceiver:undefined,linkedMaterial:undefined};

export class SeacowClayPreview {
 private readonly gate=new MaterialFlightGate();
 private request?:AbortController;
 private lease?:Lease;
 private refused=false;
 private retired=false;
 private committed=false;
 private draws=0;
 private lastPhase:Phase='other';
 constructor(private readonly renderer:WebGLRenderer,private readonly scene:Scene,
  private readonly camera:PerspectiveCamera,
  private readonly receive:()=>Mesh<BufferGeometry,ShaderMaterial>|undefined,
  private readonly eligible:()=>Frame,
  private readonly qualified:()=>boolean,
  private readonly show:(state:Phase)=>void,
  private readonly labelReady:()=>boolean){}
 private updatePhase(phase:Phase){
  if(phase!==this.lastPhase){this.lastPhase=phase;this.show(phase);}
 }
 reset(keepLabel=false){
  this.gate.clear();
  this.committed=false;this.refused=false;this.draws=0;
  this.request?.abort();this.request=undefined;
  this.lease?.dispose();this.lease=undefined;
  if(!keepLabel)this.updatePhase('other');
 }
 dispose(){this.retired=true;this.reset();}
 get state(){return {phase:this.lastPhase,admitted:this.committed,draws:this.draws};}
 private stamp():SceneStamp {
  if(this.retired||!this.qualified()||!this.lease?.valid())return empty;
  return {inSupportedDispatchOrFlight:true,contextHealthy:true,
   validatedStockReceiver:this.lease.receiver,linkedMaterial:this.lease.chosenMaterial};
 }
 private demand(){
  if(this.request||this.refused||this.retired||!this.receive()||!this.qualified())return;
  const token=this.request=new AbortController();
  const owns=()=>!this.retired&&this.request===token&&!token.signal.aborted&&this.eligible()!=='other';
  const warming=()=>owns()&&this.eligible()==='dispatch'&&this.qualified();
  void warmSeacowClay(this.renderer,this.scene,this.camera,this.receive,pin,token.signal,warming,owns)
   .then(lease=>{
    if(!warming()){lease?.dispose();return;}
    if(!lease?.valid()){lease?.dispose();this.refused=true;return;}
    this.lease=lease;
   },()=>{if(warming())this.refused=true;});
 }
 /** Only called by the true event outcome, before changing the flight. */
 begin(trusted:boolean){
  const match=trusted&&this.eligible()==='dispatch'&&this.labelReady()&&this.gate.begin(this.stamp());
  if(!match){this.reset(true);return false;}
  this.committed=true;return true;
 }
 render(submit:()=>void){
  const frame=this.eligible();
  if(frame==='dispatch'&&!this.retired){
   submit(); // Represents one completed ordinary renderer.render, not a render skipped by an actor.
   this.demand();
   const display=this.stamp();
   this.updatePhase(display.linkedMaterial?'ready':this.refused||!this.qualified()?'stock':'waiting');
   this.gate.dispatchShown(this.labelReady()?display:empty);
   return;
  }
  if(frame!=='retained'||!this.committed||!this.gate.canDraw(this.stamp())||!this.lease){
   if(this.committed)this.reset(true);
   submit();return;
  }
  // Tutorial/map/foreign views can never cause this hook to arm. The exact
  // shader is also identically stock outside 960 m of its horizontal pin.
  const [xmin,zmin,xmax,zmax]=pin.rectangle,{x,z}=this.camera.position;
  const dx=Math.max(xmin-x,0,x-xmax),dz=Math.max(zmin-z,0,z-zmax);
  if(dx*dx+dz*dz>=960*960){submit();return;}
  const outcome=this.lease.draw(submit);
  if(outcome==='fault'||outcome==='stock')this.reset(true);
  else if(outcome==='painted')this.draws++;
 }
}
export {SEACOW_CLAY_LABEL};

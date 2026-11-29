import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import type {Vegetation} from '../vegetation.ts';
import {MaterialFlightGate,type SceneStamp} from '../seacow-clay-preview/flight-gate.ts';
import {warmForest} from './lease.ts';import {loadedForestImage} from './atlas.ts';import {stockCrownMaterial} from './material.ts';
type Phase='other'|'waiting'|'ready'|'stock';type Frame='dispatch'|'retained'|'other';
const absent:SceneStamp={inSupportedDispatchOrFlight:false,contextHealthy:false,validatedStockReceiver:undefined,linkedMaterial:undefined};
type Lease=NonNullable<Awaited<ReturnType<typeof warmForest>>>;
/** Optional colour only. The default search never loads this module. Stock remains the sole owner of all scene objects and terrain/flight. */
export class GeorgetownWoodlandAir {
 private readonly gate=new MaterialFlightGate();
 private lease?:Lease;private request?:AbortController;private dead=false;private refused=false;private active=false;
 private visible:Phase='other';private draws=0;private since:number|undefined;
 constructor(private readonly renderer:WebGLRenderer,private readonly scene:Scene,private readonly camera:PerspectiveCamera,
  private readonly vegetation:Vegetation,private readonly frame:()=>Frame,private readonly good:(insideOwnWrapper?:boolean)=>boolean,
  private readonly ui:(p:Phase)=>void,private readonly label:()=>boolean){}
 private present(s:Phase){if(s!==this.visible){this.visible=s;this.ui(s);}}
 reset(preserveLabel=false){this.gate.clear();this.active=this.refused=false;this.draws=0;this.since=undefined;this.request?.abort();this.request=undefined;
  this.lease?.dispose();this.lease=undefined;if(!preserveLabel)this.present('other');}
 dispose(){this.dead=true;this.reset();}
 private stamp():SceneStamp{
  if(this.dead||!this.good()||!this.lease?.valid())return absent;
  return {inSupportedDispatchOrFlight:true,contextHealthy:true,validatedStockReceiver:this.lease.receiver,linkedMaterial:this.lease.chosenMaterial};
 }
 private demand(){
  if(this.dead||this.refused||this.request||!this.good())return;
  const family=this.vegetation.stockBordenCanopyOwners();
  this.since??=performance.now();
  if(family&&!stockCrownMaterial(family.crown.material)){this.refused=true;return;}
  if(!family||!loadedForestImage(family.crown.material.uniforms.canopy.value)){if(performance.now()-this.since>=9000)this.refused=true;return;}
  const token=this.request=new AbortController(),owns=()=>this.request===token&&!token.signal.aborted&&!this.dead&&this.frame()!=='other',
   warm=()=>owns()&&this.frame()==='dispatch'&&this.good();
  const timer=setTimeout(()=>{if(this.request===token&&!this.lease&&this.frame()==='dispatch'){token.abort();this.refused=true;}},9000);
  void warmForest(this.renderer,this.scene,this.camera,this.vegetation,token.signal,warm,owns,()=>this.good(true)).then(l=>{
   if(!warm()){l?.dispose();if(this.request===token)this.refused=true;return;}if(!l?.valid()){l?.dispose();this.refused=true;return;}this.lease=l;
  },()=>{if(this.request===token)this.refused=true;}).finally(()=>clearTimeout(timer));
 }
 begin(trusted:boolean){
  if(!trusted||this.frame()!=='dispatch'||!this.label()||!this.gate.begin(this.stamp())){this.reset(true);return false;}
  this.active=true;return true;
 }
 render(submit:()=>void){
  const f=this.frame();if(f==='dispatch'&&!this.dead){submit();if(!this.good()&&this.request){this.reset(true);this.refused=true;}this.demand();const s=this.stamp();
    this.present(s.linkedMaterial?'ready':this.refused||!this.good()?'stock':'waiting');
    this.gate.dispatchShown(this.label()?s:absent);return;
  }
  if(f!=='retained'||!this.active||!this.lease||!this.gate.canDraw(this.stamp())){if(this.active)this.reset(true);submit();return;}
  const result=this.lease.draw(submit);if(result==='painted')this.draws++;else if(result==='stock'||result==='fault')this.reset(true);
 }
 get state(){return {phase:this.visible,admitted:this.active,draws:this.draws,...this.lease?.stats()};}
}

import type {BufferGeometry,Mesh,PerspectiveCamera,Scene,ShaderMaterial,WebGLRenderer} from 'three';
import {WEST_CORE} from './west-core-pins.ts';
import {decodeWestSashBank} from './west-sash-core-bank.ts';
import {prepareSashVariant} from './prepare-sash-variant.ts';
import {makePostSide4Draw} from './post-side4-draw.ts';
import {cleanReturnOption} from './clean-return-option.ts';
type RecessSeat=NonNullable<Awaited<ReturnType<typeof import('./prepare-clean-return.ts')['prepareCleanReturn']>>>;
type Borrowed=Readonly<{
 owner:Mesh<BufferGeometry,ShaderMaterial>;geometry:BufferGeometry;still:()=>boolean
}>;
type Dependencies=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:Borrowed;signal:AbortSignal;
 data:ArrayBuffer;
 // Present must see the published unmounted residual by identity; inside must
 // see that same residual on its original owner during the mounted paint.
 present:()=>boolean;inside:()=>boolean
}>;
 /** The previously selected West Cover remains the fallback. The recesses
  * can only use its existing sorted wall row during the same flight. */
export async function prepareOptionalWestFacades(d:Dependencies){
 const {renderer,scene,camera,source,signal}=d;
 const outer=()=>!signal.aborted&&d.present()&&source.still();
 if(!outer())return;
 const tail=await decodeWestSashBank(d.data,signal);
 if(!tail||!outer())return;
 const returnSeat=cleanReturnOption<RecessSeat>();
 const returnSignal=AbortSignal.any([returnSeat.signal,signal]);
 const v=await prepareSashVariant({...WEST_CORE,mesh:source.owner,geometry:source.geometry,stockSource:outer,
  renderer,scene,camera,tail,signal,onCoverReady(cover){
   const stillDispatch=()=>returnSeat.open()&&!returnSignal.aborted&&outer()&&cover.stillDispatch();
   if(!stillDispatch())return;
   void import('./prepare-clean-return.ts').then(async ({prepareCleanReturn})=>{
    if(!stillDispatch())return;
    const art=await prepareCleanReturn({renderer,scene,camera,owner:source.owner,
     oldCover:cover.geometry,oldMaterial:cover.material,signal:returnSignal,stillDispatch});
    if(art)returnSeat.receive(art);
   }).catch(()=>{/* early start or failed chunk retains the prepared Cover */});
  }});
 if(!v)return;
 let kept=false;
 try{
  if(!outer()||!v.armed())return;
  const rendererFork=makePostSide4Draw({
   renderer,scene,camera,owner:source.owner,sourceMaterial:source.owner.material,
   permit:d.inside,branch:v.baseline,chooseMaterial:v.electedMaterial,
   chooseReturn:returnSeat.selected,retireReturn:returnSeat.close
  });
  // Invisible holder uploads BufferAttributes when projected. Its Invisible
  // material leaves it out of every renderer material/sort list.
  scene.add(v.carrier);
  let closed=false,painting=false;
  kept=true;
  return {
   ready:()=>!closed&&v.carrier.parent===scene&&v.armed(),
   warmCover:()=>{if(!closed&&v.carrier.parent===scene)v.warmOption();},
   arm(){
    const accepted=!closed&&v.carrier.parent===scene&&v.seal();
    returnSeat.arm(accepted);return accepted;
   },
   paint(body:()=>void){
    if(closed){body();return 'stock' as const;}
    if(painting)throw new Error('reentrant owned Souris West paint');
    painting=true;
    try{return rendererFork.paint(body);}
    finally{painting=false;if(closed){try{returnSeat.close();}finally{v.dispose();}}}
   },
   retire(){closed=true;rendererFork.retire();if(!painting){try{returnSeat.close();}finally{v.dispose();}}}
  };
 }finally{
  if(!kept){try{returnSeat.close();}finally{v.dispose();}}
 }
}

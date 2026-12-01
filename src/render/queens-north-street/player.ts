import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import asset from './weatherboard.streetpack?url&no-inline';
import {NORTH_STREET as A} from './signed-plan.generated.ts';
import {readNorthStreetPack} from './streetpack-intake.ts';
import {prepareStreetPlacement} from './place-street-tile.ts';
import {chooseResidentVariant} from './block-extension/variant.ts';
import type {NorthStreetSource} from './source.ts';

export async function northStreetArtwork(source:NorthStreetSource,renderer:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,
 signal:AbortSignal,permit:()=>boolean,dispatch=()=>false){
 if(signal.aborted||!permit())return;
 const intake=readNorthStreetPack(new URL(asset,document.baseURI),A.pack,signal);
 const tail=await intake;
 if(!tail||signal.aborted||!permit())return;
 const secondary=new AbortController();
 const cancel=()=>secondary.abort();
 if(signal.aborted)cancel();else signal.addEventListener('abort',cancel,{once:true});
 const stop=()=>{cancel();signal.removeEventListener('abort',cancel);};
 // The optional import and finish never gate the previously released four
 // façades. Both jobs consume the same already authenticated baseline pack.
 const extension=(dispatch()?import('./block-extension/player.ts').then(mod=>
  mod.extendedNorthBuilding(source,renderer,scene,camera,intake,secondary.signal,permit,dispatch)):Promise.resolve(undefined)).catch(()=>undefined);
 let base:Awaited<ReturnType<typeof prepareStreetPlacement>>,handed=false;
 try{
  base=await prepareStreetPlacement({renderer,scene,camera,mesh:source.target,wire:A.authority,
   raw:source.raw,tile:{id:A.authority.id,atlas:source.atlas},pin:A.shape,tail,signal,permit,faces:A.faces,proof:A.proof});
  if(!base||signal.aborted||!permit())return;
  const variant=chooseResidentVariant(base,extension,stop,dispatch,permit);
  handed=true;return variant;
 }finally{
  if(!handed){stop();base?.dispose();void extension.then(x=>x?.dispose()).catch(()=>{});}
 }
}

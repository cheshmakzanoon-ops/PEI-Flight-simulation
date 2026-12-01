import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import asset from './weatherboard.streetpack?url&no-inline';
import {NORTH_STREET as A} from './signed-plan.generated.ts';
import {readNorthStreetPack} from './streetpack-intake.ts';
import {prepareStreetPlacement} from './place-street-tile.ts';
import type {NorthStreetSource} from './source.ts';

export async function northStreetArtwork(source:NorthStreetSource,renderer:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,
 signal:AbortSignal,permit:()=>boolean){
 if(signal.aborted||!permit())return;
 const tail=await readNorthStreetPack(new URL(asset,document.baseURI),A.pack,signal);
 if(!tail||signal.aborted||!permit())return;
 return prepareStreetPlacement({renderer,scene,camera,mesh:source.target,wire:A.authority,
  raw:source.raw,tile:{id:A.authority.id,atlas:source.atlas},pin:A.shape,tail,signal,permit,faces:A.faces,proof:A.proof});
}

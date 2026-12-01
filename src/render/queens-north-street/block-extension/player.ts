import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import art from './masonry-frames.ns4pack?url&no-inline';
import {combinedArt,faces,shape} from './shape.ts';
import {read406} from './intake.ts';
import {prepareStreetPlacement} from '../place-street-tile.ts';
import {readNorthStreetPack} from '../streetpack-intake.ts';
import {NORTH_STREET as A} from '../signed-plan.generated.ts';
import type {NorthStreetSource} from '../source.ts';

export async function extendedNorthBuilding(source:NorthStreetSource,renderer:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,
 primary:ReturnType<typeof readNorthStreetPack>,signal:AbortSignal,permit:()=>boolean,dispatch:()=>boolean){
 if(signal.aborted||!permit()||!dispatch())return;
 const [base,extra]=await Promise.all([primary,read406(new URL(art,document.baseURI),signal)]);
 if(!base||!extra||signal.aborted||!permit()||!dispatch())return;
 const tail=combinedArt(base,extra);
 if(!tail)return;
 return prepareStreetPlacement({renderer,scene,camera,mesh:source.target,wire:A.authority,
  raw:source.raw,tile:{id:A.authority.id,atlas:source.atlas},pin:shape,tail,signal,permit,faces,proof:A.proof,
  validateCombined:()=>true}); // combinedArt did the separate old and framed bank checks above.
}

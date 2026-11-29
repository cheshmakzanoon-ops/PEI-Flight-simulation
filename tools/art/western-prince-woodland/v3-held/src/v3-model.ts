import * as T from 'three';
import {makeCrowns,crownMaterial} from './crowns.ts';
import {makeGround,groundMaterial} from './ground.ts';
import {exactStudyCamera,type StudySource,type Arm} from './model.ts';
import {sameRootProjection,enableOriginalMissingIrradiance} from './live-crown.ts';

export function makeLiveCrownStudio(source:StudySource,ratios:unknown){
 if(source.roots.length!==1247||source.terrain.triangleOrdinals.length!==264||
    source.viewport.join()!=='1080,700'||source.cameras.map(c=>c.id).join()!=='300,650')throw Error('Unexpected original study scope');
 const proxy=makeCrowns(source.roots,source.origin,false),original=makeCrowns(source.roots,source.origin,true);
 const baseline=makeGround(source,proxy,original),warp=sameRootProjection(original,source.roots,source.origin,ratios);
 const rooted=makeGround(source,proxy,warp.layer,{solar:baseline.stats.shadowSharedSolarGrid,shadowBaseline:baseline.shadowBaseline});
 enableOriginalMissingIrradiance(warp.layer,original,warp.moves);
 const triangles=original.geometry.getIndex()!.count/3;
 if(warp.layer.geometry.getIndex()!.count!==triangles*3||triangles!==202386)throw Error('V3 root or triangle budget changed');
 const mat=crownMaterial(),origLand=groundMaterial(baseline.finish.texture),newLand=groundMaterial(rooted.finish.texture);
 const scene=new T.Scene();scene.background=new T.Color(0x91aab3);
 const r=new T.Mesh(original.geometry,mat),c=new T.Mesh(warp.layer.geometry,mat),g=new T.Mesh(baseline.geometry,origLand);
 r.name='Original V2 complete crown and material';c.name='Same limbs through EFI-constrained vertical architecture';g.name='Original local N112 grade and unchanged V2 studio material';
 scene.add(g,r,c);
 const view=Object.fromEntries(source.cameras.map(i=>[i.id,exactStudyCamera(i,source.origin)]));
 function select(frame:string,arm:Arm){
  if(!Object.hasOwn(view,frame)||!['reference','crown','finish'].includes(arm))throw Error('Not a frozen art view');
  g.material=arm==='finish'?newLand:origLand;r.visible=arm==='reference';c.visible=!r.visible;
  return {scene,camera:view[frame],field:arm==='finish'?rooted.finish:baseline.finish,layer:arm==='reference'?original:warp.layer};
 }
 function dispose(){
  for(const x of [proxy.geometry,original.geometry,warp.layer.geometry,baseline.geometry,rooted.geometry,mat,origLand,newLand,baseline.old.texture,baseline.finish.texture,rooted.old.texture,rooted.finish.texture])x.dispose();
 }
 return {select,dispose,old:original,art:warp.layer,ground:baseline,updatedGround:rooted,moves:warp.moves,stats:{
  sourceTriangles:triangles,artTriangles:triangles,ground:rooted.stats,eligible:warp.moves.length,retainedPlanRoots:191,allRoots:source.roots.length
 }};
}

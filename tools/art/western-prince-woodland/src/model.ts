import * as T from 'three';
import {makeCrowns,crownMaterial,type Pt,type Root} from './crowns.ts';
import {makeGround,groundMaterial,type GroundSource} from './ground.ts';
export type Eye={id:string;distance:number;p:number[];v:number[];eye:number[]};
export type StudySource=GroundSource&{viewport:number[];roots:Root[];cameras:Eye[]};
export type Arm='reference'|'crown'|'finish';
export function exactStudyCamera(f:Eye,origin:Pt){
 if(f.p.length!==16||f.v.length!==16||!f.p.concat(f.v).every(Number.isFinite))throw Error('Invalid saved eye');
 const r=new T.PerspectiveCamera();
 const V=new T.Matrix4().fromArray(f.v).multiply(new T.Matrix4().makeTranslation(...origin));
 r.matrixAutoUpdate=false;r.matrixWorldAutoUpdate=false;
 r.matrixWorldInverse.copy(V);r.matrixWorld.copy(V).invert();r.matrix.copy(r.matrixWorld);
 r.position.setFromMatrixPosition(r.matrixWorld);r.quaternion.setFromRotationMatrix(r.matrixWorld);
 r.projectionMatrix.fromArray(f.p);r.projectionMatrixInverse.copy(r.projectionMatrix).invert();
 return r;
}
export function makeWoodlandStudy(source:StudySource){
 if(source.roots.length!==1247||source.roots.filter(r=>r.eligible).length!==191||source.terrain.triangleOrdinals.length!==264||
    source.viewport.join()!=='1080,700'||source.cameras.map(c=>c.id).join()!=='300,650')throw Error('Unexpected Westerly Prince art source');
 const ref=makeCrowns(source.roots,source.origin,false),shape=makeCrowns(source.roots,source.origin,true),terra=makeGround(source,ref,shape);
 const sourceTriangles=ref.geometry.getIndex()?.count??0,artTriangles=shape.geometry.getIndex()?.count??0;
 if(sourceTriangles/3>76000||artTriangles/3>225000)throw Error('Art study CPU triangle cap');
 const mat=crownMaterial(),neutral=groundMaterial(terra.old.texture),groundFinish=groundMaterial(terra.finish.texture);
 const e=new T.Scene();e.background=new T.Color(0x91aab3);
 const r=new T.Mesh(ref.geometry,mat),c=new T.Mesh(shape.geometry,mat),g=new T.Mesh(terra.geometry,neutral);
 r.name='Illustrative simple crowns (not stock)';c.name='Rooted broadleaf & conifer boughs';g.name='Exact old local ground facets, original studio paint';
 e.add(g,r,c);
 const eyes=Object.fromEntries(source.cameras.map(i=>[i.id,exactStudyCamera(i,source.origin)]));
 function select(frame:string,arm:Arm){
  if(!Object.hasOwn(eyes,frame)||!['reference','crown','finish'].includes(arm))throw Error('Not a frozen art view');
  r.visible=arm==='reference';c.visible=!r.visible;g.material=arm==='finish'?groundFinish:neutral;
  return {scene:e,camera:eyes[frame],field:arm==='finish'?terra.finish:terra.old,layer:arm==='reference'?ref:shape};
 }
 function dispose(){
  r.geometry.dispose();c.geometry.dispose();g.geometry.dispose();mat.dispose();neutral.dispose();groundFinish.dispose();terra.old.texture.dispose();terra.finish.texture.dispose();
 }
 return {select,dispose,ground:terra,old:ref,art:shape,stats:{sourceTriangles:sourceTriangles/3,artTriangles:artTriangles/3,
  ground:terra.stats,eligible:source.roots.filter(q=>q.eligible).length,allRoots:source.roots.length}};
}

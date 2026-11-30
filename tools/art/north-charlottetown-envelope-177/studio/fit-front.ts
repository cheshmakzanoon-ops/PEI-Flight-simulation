/** Fit the already-detached panel by one horizontal isometry. Old base endpoint
 * order was reversed relative to the physically outward source wall. */
import {formFinishedFacade} from './finished-face.ts';
import {EDGES,FRONT,EAVE} from './envelope-core.ts';
export function fittedCedarFront(maps:boolean){
 const old=formFinishedFacade(177,maps);
 if(!old)throw Error('prior detached cedar face unavailable');
 const q=EDGES[FRONT],W=old.width;
 if(!(q.length===W&&q.toeA===old.base[1]&&q.toeB===old.base[0]&&old.base[0]!==old.base[1]&&
 q.a[0]===0&&q.a[1]===0&&q.out[1]===1&&EAVE===old.top)){
  old.dispose();throw Error('current face does not support the exact mirrored datum');
 }
 const G=old.mesh.geometry;
 for(const name of ['position','normal','uv','color']){
  const lane=G.getAttribute(name),n=lane.itemSize,buf=lane.array;
  if(!(buf instanceof Float32Array)||lane.count%3!==0)throw Error('old cedar face ABI changed');
  const before=buf.slice();
  for(let i=0;i<lane.count;i+=3)for(let j=0;j<3;j++)for(let k=0;k<n;k++){
   const value=before[(i+[0,2,1][j])*n+k];
   // Snap only *known* exact old Float32 end stations; no toe or aperture fit.
   buf[(i+j)*n+k]=k!==0?value:name==='position'?(value===Math.fround(W)?0:W-value):name==='normal'?-value:value;
  }
  lane.needsUpdate=true;
 }
 G.computeBoundingBox();G.computeBoundingSphere();
 const flip=<T extends {xl:number;xr:number}>(x:T)=>Object.freeze({...x,xl:W-x.xr,xr:W-x.xl});
 return {...old,base:Object.freeze([old.base[1],old.base[0]]),openings:Object.freeze(old.openings.map(flip)),skins:Object.freeze(old.skins.map(flip)),
  originalFit:'reflected-detached-panel-in-local-x' as const};
}

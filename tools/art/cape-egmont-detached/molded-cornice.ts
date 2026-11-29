import * as T from 'three';
import {egmontTower,exteriorTraining} from './tower.ts';

/** Original interpretive painted-timber cove. No changed survey part, image,
 * geographic pose, physical contact or game integration. */
const high=exteriorTraining.gallery-exteriorTraining.gradeDatum;
type Ring=readonly [number,number];
const old=[
 [-.51,2.00],[-.23,2.33],[-.12,2.53],[0,2.58],
] as const;
export const egmontCorniceRings:readonly Ring[]=Object.freeze([
 Object.freeze([-.51,2.00] as const),Object.freeze([-.485,2.006] as const),
 Object.freeze([-.450,2.013] as const),Object.freeze([-.410,2.032] as const),
 Object.freeze([-.357,2.083] as const),Object.freeze([-.300,2.163] as const),
 Object.freeze([-.252,2.278] as const),Object.freeze([-.230,2.330] as const),
 Object.freeze([-.206,2.358] as const),Object.freeze([-.179,2.395] as const),
 Object.freeze([-.142,2.478] as const),Object.freeze([-.120,2.530] as const),
 Object.freeze([-.092,2.539] as const),Object.freeze([-.055,2.552] as const),
 Object.freeze([-.021,2.569] as const),Object.freeze([0,2.580] as const),
]);
export const EGMONT_CORNICE_SCOPE=Object.freeze({
 originalWhite:159,replaceFrom:87,replaceThrough:159,oldTriangles:24,newTriangles:128,profileTriangles:120,bottomReturnTriangles:8,additionalOpaqueDraws:1,
});
// The unchanged red band ends slightly proud of the old lower trim edge.
const redUpperRadius=exteriorTraining.baseApothem-(high-.51)*exteriorTraining.taper+.065;
const axis=new T.Vector3(0,1,0);
const pos=(side:number,u:number,y:number,r:number)=>
 new T.Vector3(r,high+y,u).applyAxisAngle(axis,side*Math.PI/2);
const smooth=(a:number,b:number,x:number)=>{
 const n=T.MathUtils.clamp((x-a)/(b-a),0,1);return n*n*(3-2*n);
};
const inheritedRadius=(h:number)=>{
 for(let i=1;i<old.length;i++){
  const [p,r]=old[i-1],[q,s]=old[i];
  if(h<=q)return r+(s-r)*(h-p)/(q-p);
 }
 return old.at(-1)![1];
};
const slope=(rings:readonly Ring[],i:number)=>{
 const a=rings[Math.max(0,i-1)],b=rings[Math.min(i+1,rings.length-1)];
 return (b[1]-a[1])/(b[0]-a[0]);
};
/** Minimal mitered surface skin. Each interval is planar with continuous
 * tangent-direction highlights, not a closed freestanding component. Ends
 * share the finished gallery lip. Eight horizontal faces return the
 * original low white edge to the literal existing upper red lip. */
export function makeMoldedCornice(){
 const rings=egmontCorniceRings,p:number[]=[],n:number[]=[],c:number[]=[];
 if(rings.length!==16||rings.some(([h,r],i)=>!Number.isFinite(h)||!Number.isFinite(r)
   ||r>inheritedRadius(h)+1e-12||i>0&&(h<=rings[i-1][0]||r<rings[i-1][1])))throw Error('Improper original trim bounds');
 for(let side=0;side<4;side++){
  const sideN=new T.Vector3(1,0,0).applyAxisAngle(axis,side*Math.PI/2);
  const row=(idx:number,sign:number)=>{
   const [h,r]=rings[idx],a=pos(side,sign*r,h,r),b=new T.Vector3(sideN.x,-slope(rings,idx),sideN.z).normalize();
   // This is one gently weathered paint role. Darker inside the cove; no
   // image, shingle pattern, giant dirt halo or fake dark painted outline.
   const shade=.862+.104*smooth(-.462,-.079,h)+.021*smooth(-.090,-.015,h);
   p.push(...a.toArray());n.push(...b.toArray());c.push(shade,shade,shade);
  };
  for(let i=0;i<rings.length-1;i++){
   row(i,1);row(i,-1);row(i+1,-1);row(i,1);row(i+1,-1);row(i+1,1);
  }
 }
 // A real mitered top return on the lower red lip. The new shell's
 // perimeter ends at the existing red P words; no new outer plan extent.
 const [h,r]=rings[0];
 if(!(redUpperRadius>r&&redUpperRadius-r<.025))throw Error('Unknown lower red lip');
 for(let side=0;side<4;side++){
  const vertices=[pos(side,redUpperRadius,h,redUpperRadius),pos(side,-redUpperRadius,h,redUpperRadius),
   pos(side,-r,h,r),pos(side,r,h,r)];
  for(const j of [0,1,2,0,2,3]){p.push(...vertices[j].toArray());n.push(0,1,0);c.push(.862,.862,.862);}
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(n,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 if(geometry.attributes.position.count/3!==EGMONT_CORNICE_SCOPE.newTriangles)throw Error('Unexpected trim vertex layout');
 const material=new T.MeshStandardMaterial({color:0xe1ded0,roughness:.79,metalness:0,vertexColors:true});
 const mesh=new T.Mesh(geometry,material);mesh.name='Illustrative rounded timber cornice (not measured)';
 return mesh;
}
function oldTailPosition(){
 const p:number[]=[];
 for(let i=1;i<old.length;i++)for(let side=0;side<4;side++){
  const [a,r]=old[i-1],[b,t]=old[i],vs=[pos(side,r,a,r),pos(side,-r,a,r),pos(side,-t,b,t),pos(side,t,b,t)];
  for(const j of [0,1,2,0,2,3])p.push(...vs[j].toArray());
 }
 return new Float32Array(p);
}
function removeOldStraightBevels(g:T.BufferGeometry){
 const {replaceFrom:l,replaceThrough:r}=EGMONT_CORNICE_SCOPE,
  expected={position:3,normal:3,uv:2,color:3};
 const keys=Object.keys(expected) as (keyof typeof expected)[];
 if(T.REVISION!=='187'||g.index||g.indirect||g.groups.length||g.drawRange.start!==0||
    g.drawRange.count!==Infinity||Object.keys(g.attributes).length!==keys.length||
    Object.keys(g.morphAttributes).length)return;
 const slots=keys.map(k=>[k,g.getAttribute(k)] as const);
 if(slots.some(([k,a])=>!(a instanceof T.BufferAttribute)||!(a.array instanceof Float32Array)||
   a.itemSize!==expected[k]||a.normalized||a.count!==r))return;
 const xyz=g.getAttribute('position').array;
 const cut=oldTailPosition();
 if(cut.length!==(r-l)*3||!cut.every((v,i)=>Object.is(v,xyz[l*3+i])))return;
 const out=new T.BufferGeometry();
 for(const [slot,a] of slots)out.setAttribute(slot,new T.Float32BufferAttribute(a.array.slice(0,l*a.itemSize),a.itemSize));
 out.computeBoundingBox();out.computeBoundingSphere();return out;
}
export function egmontMoldedStudy(){
 const root=egmontTower();
 const white=root.children.filter((o):o is T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>=>
  o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial&&o.material.vertexColors&&!!o.material.map&&!!o.material.bumpMap);
 if(white.length!==1)throw Error('Original white tower role not found; no new trim');
 const w=white[0],before=w.geometry,remainder=removeOldStraightBevels(before);
 if(!remainder)throw Error('Original straight cornice is not the exact factory scope');
 const molding=makeMoldedCornice();
 w.geometry=remainder;before.dispose();
 root.add(molding);root.name='Uninstalled Cape Egmont molded cornice study';
 return root;
}

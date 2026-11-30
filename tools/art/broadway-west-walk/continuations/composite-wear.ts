import {BufferAttribute,BufferGeometry,DoubleSide,Float32BufferAttribute,LessEqualDepth,Mesh,MeshStandardMaterial} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {BROADWAY_THREE_RUN_GROUND,BROADWAY_THREE_RUN_SOURCE,buildDetachedBroadwayThreeRuns,type BroadwayStockFloor} from './three-runs.ts';
import {WEATHERED_VERTEX_DECLARATIONS,WEATHERED_VERTEX_BINDINGS,WEATHERED_FRAGMENT_DECLARATIONS,WEATHERED_FINISH} from '../weathered/weathered-material.ts';

const OLD_FIELD='vec2 m=vec2(uv.x*role.z,uv.y-2.880467176437378);';
const OLD_END='float stationCore=smoothstep(0.0,9.0,m.y)*\n     smoothstep(0.0,11.5,165.8791046142578-uv.y);';
const A='bwyMultiRunStation';
const B='bwyMultiRunSpan';
export const COMPOSITE_NAME='broadway-three-literal-runs-detached-wear-v1';
function once(s:string,a:string,b:string){
 const n=s.indexOf(a);
 if(n<0||n!==s.lastIndexOf(a))return;
 return s.slice(0,n)+b+s.slice(n+a.length);
}
export const EDITED_BROADWAY_VERTEX_DECLARATIONS=
 WEATHERED_VERTEX_DECLARATIONS+`
 attribute float walkSourceStation;
 attribute vec2 walkRunBounds;
 varying float ${A};
 flat varying vec2 ${B};
 `;
export const EDITED_BROADWAY_VERTEX_BINDINGS=
 WEATHERED_VERTEX_BINDINGS+`
 ${A}=walkSourceStation;
 ${B}=walkRunBounds;
 `;
const body=once(WEATHERED_FRAGMENT_DECLARATIONS,OLD_FIELD,`vec2 m=vec2(uv.x*role.z,${A});`);
const f=body&&once(body,OLD_END,`float stationCore=smoothstep(0.0,4.0,${A}-${B}.x)*
     smoothstep(0.0,4.0,${B}.y-${A});
  `);
const frag=f&&`
 varying float ${A};
 flat varying vec2 ${B};
`+f;
export function attachBroadwayThreeRunFinish(v:string,r:string){
 if(!frag||v.includes(A)||r.includes(A))return;
 const h=once(v,'#include <common>','#include <common>'+EDITED_BROADWAY_VERTEX_DECLARATIONS);
 const k=h&&once(h,'#include <begin_vertex>','#include <begin_vertex>'+EDITED_BROADWAY_VERTEX_BINDINGS);
 const l=once(r,'#include <common>','#include <common>'+frag);
 const m=l&&once(l,'#include <color_fragment>','#include <color_fragment>'+WEATHERED_FINISH);
 return k&&m?{vertexShader:k,fragmentShader:m}:undefined;
}
function capMaterial(){
 const m=new MeshStandardMaterial({color:0x605b53,roughness:.96,metalness:0,side:DoubleSide,
  transparent:false,opacity:1,depthTest:true,depthWrite:false,depthFunc:LessEqualDepth});
 m.name=COMPOSITE_NAME;m.customProgramCacheKey=()=>COMPOSITE_NAME;
 m.onBeforeCompile=s=>{
  const p=attachBroadwayThreeRunFinish(s.vertexShader,s.fragmentShader);
  if(!p)throw Error('Exact Three r187 and weathered injection pins required');
  Object.assign(s,p);
 };
 return m;
}
/** Detached only: combined opaque assembly saves two local submissions
 * versus three separate runs without altering any original mesh bytes.
 * Caller must own any explicit authorized native study/renderer. */
export function buildCompositeBroadwayThreeRuns(floor:BroadwayStockFloor,plan:string,grade:string){
 if(plan!==BROADWAY_THREE_RUN_SOURCE||grade!==BROADWAY_THREE_RUN_GROUND)return;
 const set=buildDetachedBroadwayThreeRuns(floor,plan,grade);
 if(!set)return;
 const owned:BufferGeometry[]=[];
 let saved:BufferGeometry|null|undefined,handedOff=false;
 try{
  for(const m of set.parts){
   const g=m.geometry.clone(),st=g.getAttribute('walkSourceStation');owned.push(g);
   if(!(st instanceof BufferAttribute)||st.itemSize!==1||!Array.isArray(m.userData.sourceStationIntervalM))return;
   const [a,b]=m.userData.sourceStationIntervalM as [number,number],r=new Float32Array(st.count*2);
   for(let i=0;i<st.count;i++){r[i*2]=a;r[i*2+1]=b;}
   g.setAttribute('walkRunBounds',new Float32BufferAttribute(r,2));
  }
  if(owned.length!==3||!floor.validSource())return;
  saved=mergeGeometries(owned,false);
  if(!saved||saved.index||saved.groups.length||saved.getAttribute('position').count!==396){
   return;
  }
  const m=new Mesh(saved,capMaterial());m.name=COMPOSITE_NAME;m.position.copy(set.group.position);
  m.userData={detached:true,spanCount:3,draws:1,sourceWay:1285029105,installed:false,modelWidthM:1.35,
   stationSpace:'literal absolute source m, not renderer UV',crossings:false};
  let closed=false;
  const dispose=()=>{if(!closed){closed=true;m.removeFromParent();m.geometry.dispose();m.material.dispose();}};
  handedOff=true;return {mesh:m,dispose};
 }finally{if(!handedOff)saved?.dispose();owned.forEach(g=>g.dispose());set.dispose();}
}

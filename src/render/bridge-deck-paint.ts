import {bridgePaintRevision} from './bridge-paint-revisions.ts';
import {Mesh,MeshStandardMaterial,REVISION,ShaderLib} from 'three';

/** Normal two-way pavement appearance, not a surveyed repaint, work-zone map or driving aid. */
export const BRIDGE_MARKING_DIMS=Object.freeze({laneM:3.75,centreWidthM:.13,centreGapM:.09,edgeWidthM:.14});
const {laneM,centreWidthM,centreGapM,edgeWidthM}=BRIDGE_MARKING_DIMS;
const f=(x:number)=>x.toFixed(5);

/**
 * Exact CDF of a linear transverse roadway coordinate over one screen pixel:
 * convolution of two uniform distributions with spans |dX| and |dY|. Its
 * interval differences stay positive and average out subpixel stripes instead
 * of snapping a thin bright line in/out of visibility with camera movement.
 */
const caps=`
 float bridgePaintCDF(float d,float a,float b){
  float major=max(max(a,b),.00001),minor=min(a,b),halfTotal=.5*(major+minor),off=abs(d);
  if(off>=halfTotal)return d<0.?0.:1.;
  if(minor<.00001*major||off<=.5*(major-minor))return clamp(.5+d/major,0.,1.);
  float k=halfTotal-off,tail=.5*(k/major)*(k/minor);return d<0.?tail:1.-tail;
 }
 float bridgePaintBand(float side,float mid,float width,float a,float b){
  float d=mid-side,h=.5*width;
  return clamp(bridgePaintCDF(d+h,a,b)-bridgePaintCDF(d-h,a,b),0.,1.);
 }`;
const shade=`
  float bridgePaintY=0.,bridgePaintW=0.;
  // Keep both pixel derivatives, not the much larger longitudinal footprint
  // under foreshortening. No painted surface is mixed outside the four bands.
  vec2 bridgeDx=dFdx(deckMetric),bridgeDy=dFdy(deckMetric);
  float bridgePxA=abs(bridgeDx.y),bridgePxB=abs(bridgeDy.y),paintFoot=max(length(bridgeDx),length(bridgeDy));
  bridgePaintY=bridgePaintBand(deckMetric.y,-${f((centreWidthM+centreGapM)*.5)},${f(centreWidthM)},bridgePxA,bridgePxB)
              +bridgePaintBand(deckMetric.y, ${f((centreWidthM+centreGapM)*.5)},${f(centreWidthM)},bridgePxA,bridgePxB);
  bridgePaintW=bridgePaintBand(deckMetric.y,-${f(laneM)},${f(edgeWidthM)},bridgePxA,bridgePxB)
              +bridgePaintBand(deckMetric.y, ${f(laneM)},${f(edgeWidthM)},bridgePxA,bridgePxB);
  float coverage=clamp(bridgePaintY+bridgePaintW,0.,1.);
  if(coverage>0.){
   float resolved=1.-smoothstep(.055,.37,paintFoot),wear=1.;
   if(resolved>.001)wear-=resolved*(.037+.065*daNoise(deckMetric*vec2(1.75,4.1)));
   // Linear diffuse reflectances; daylight and atmospheric camera remain stock.
   vec3 roadPaint=bridgePaintY*vec3(.670,.409,.065)+bridgePaintW*vec3(.713,.734,.682);
   diffuseColor.rgb=diffuseColor.rgb*(1.-coverage)+roadPaint*wear;
  }`;

type Program=Parameters<MeshStandardMaterial['onBeforeCompile']>[0];
const key='pei-bridge-asphalt-v1',pivot='#include <alphamap_fragment>',common='#include <common>';
function expand(s:Program){
 if(s.fragmentShader.split(pivot).length!==2||s.fragmentShader.split(common).length!==2||
    !s.fragmentShader.includes('float daNoise(vec2 p)')||!s.vertexShader.includes('deckMetric=uv;'))return false;
 s.fragmentShader=s.fragmentShader.replace(common,common+'\n'+caps).replace(pivot,pivot+'\n'+shade);return true;
}
/** Leave the previous dash owner untouched on an unfitted material/metric mesh.
 * Keep its geometry for independent rollback; when active it submits no draw. */
export function attachBridgeDeckPaint(deck:Mesh,legacy:Mesh,revision=REVISION){
 const m=deck.material,p=deck.geometry.getAttribute('position'),uv=deck.geometry.getAttribute('uv');
 if(revision!=='187'||!(m instanceof MeshStandardMaterial)||m.customProgramCacheKey()!==key||
    !(legacy.material instanceof MeshStandardMaterial)||!legacy.visible||!p||!uv||uv.count!==p.count||uv.itemSize!==2||!deck.parent||deck.parent!==legacy.parent)return false;
 if(deck.parent.children[0]!==deck||deck.parent.children[3]!==legacy||!bridgePaintRevision(deck.parent.children))return false;
 const prev=m.onBeforeCompile,priorKey=m.customProgramCacheKey.bind(m);
 // Preflight this exact installed standard shader and predecessor before disabling
 // a visible batch; future Three releases or changed ownership keep the fallback.
 const stock={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader} as Program;
 try{prev.call(m,stock,undefined as never);if(!expand(stock))return false;}catch{return false;}
 m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);expand(s);};m.customProgramCacheKey=()=>priorKey()+':continuous-paint-v1';
 m.needsUpdate=true;legacy.visible=false;return true;
}

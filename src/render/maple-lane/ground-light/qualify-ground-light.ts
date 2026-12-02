/** Optional marker-free ground light. Must not stall the published seat. */
import {Scene,ShaderMaterial,Texture,type BufferGeometry,type Mesh,type PerspectiveCamera,type WebGLRenderer}from'three';
import {makeDetachedMapleContactTexture}from './packed-contact.ts';
import {signGroundBind}from './sign-ground-bind.ts';
import {prepareCleanGroundLight}from './prepare-clean-ground.ts';
import {staticTextureMetadata,stableUniforms,originalRaw,attachedStock,authored,signature,sealedTexture}from './sealed-ground-light-data.ts';
import type {GroundSample} from './ground-flight-session.ts';
type Mesh0=Mesh<BufferGeometry,ShaderMaterial>;
type Input=Readonly<{r:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;owner:Mesh0;signal:AbortSignal;
  sourceHeld:()=>boolean;dispatch:()=>boolean;inDispatch:()=>boolean;meadowState:()=>GroundSample|undefined;reviewedTextureEpoch:string}>;
function metadata(t:Texture){
 const d=t.source.data as {width?:number;height?:number}|null;
 return {width:d?.width,height:d?.height,texVersion:t.version,sourceVersion:t.source.version,format:t.format,type:t.type,
  flipY:t.flipY,generateMipmaps:t.generateMipmaps,min:t.minFilter,mag:t.magFilter,channel:t.channel};
}
function same(a:Record<string,unknown>,b:Record<string,unknown>){return Object.keys(b).every(k=>Object.is(a[k],b[k]));}
function numberValue(x:unknown):unknown{
 if(typeof x==='number')return Math.fround(x);
 if(x&&typeof x==='object'&&'toArray'in x&&typeof x.toArray==='function'){
  const b=x.toArray();if(Array.isArray(b))return b.map(Math.fround);
 }
 if(Array.isArray(x))return x.map(Math.fround);
 return undefined;
}
export async function qualifyGroundLight(i:Input){
 const {r,owner,signal,scene,camera}=i,m=owner.material;
 if(signal.aborted||!i.sourceHeld()||!i.dispatch()||!r.getContext().getParameter(r.getContext().MAX_TEXTURE_IMAGE_UNITS))return;
 const raw=m.uniforms,registrations=staticTextureMetadata.map(s=>{
  const h=raw[s.name],t=h?.value;
  if(!(t instanceof Texture))return;
  const {name,unit,...expected}=s;void unit;
  if(!same(metadata(t),expected))return;
  return {name,h,t,source:t.source,image:t.source.data,expected};
 });
 if(!registrations.every(x=>x!==undefined)||registrations[0].t!==registrations[3].t)return;
 const oldUniforms=Object.entries(stableUniforms).filter(([n])=>n!=='meadowStrength');
 // The meadow strength is an existing live uniform, never written by us.
 // Only the fully settled stock value can be used in either Flight draw.
 const meadow=raw.meadowStrength;
 const baseReady=()=>!signal.aborted&&i.sourceHeld()&&owner.material===m&&m.uniforms===raw&&!!meadow&&raw.meadowStrength===meadow&&
  registrations.every(x=>raw[x.name]===x.h&&x.h.value===x.t&&x.t.source===x.source&&x.source.data===x.image&&same(metadata(x.t),x.expected))&&
  oldUniforms.every(([n,value])=>JSON.stringify(numberValue(raw[n]?.value))===JSON.stringify(value))&&
  typeof raw.detailReady?.value==='number'&&typeof raw.detailClock?.value==='number'&&raw.detailClock.value-raw.detailReady.value>=.9;
 const ready=()=>baseReady()&&meadow.value===(i.inDispatch()?0:1);
 if(!ready())return;
 const bank=await signGroundBind(owner.geometry,()=>owner.matrixWorld.elements.map(Math.fround),signal);
 if(!bank||!bank.validate()||!ready()||!i.dispatch())return;
 const rgb=await makeDetachedMapleContactTexture(sealedTexture(),signal);
 if(!rgb)return;
 let kept=false;
 try{
  if(!i.dispatch()||!ready()||!bank.validate())return;
  const prepared=await prepareCleanGroundLight({renderer:r,scene,camera,owner,signal,field:rgb.texture,rawStock:originalRaw,
    exactBoundStock:attachedStock,authored,signature,compiling:i.dispatch,
    permit:{reviewedTextureEpoch:i.reviewedTextureEpoch,verifiedStockNow:()=>baseReady()&&bank.ready(),verifiedFieldNow:rgb.live}});
  if(!prepared)return;
  if(!i.dispatch()||!ready()||!bank.seal()||!rgb.exactDuringColdIntake()){prepared.dispose();return;}
  kept=true;
  const intact=()=>baseReady()&&rgb.live()&&prepared.ready();
  const settled=()=>intact()&&!i.inDispatch()&&meadow.value===1&&i.meadowState()?.proof==='ready';
  return {...prepared,offer:{...prepared.offer,valid:settled,armed:settled},ready:()=>ready()&&intact(),
   sample:()=>{if(!i.inDispatch()&&intact()){const s=i.meadowState();if(s&&Object.is(s.strength,meadow.value))return s;}},
   dispose(){try{prepared.dispose();}finally{rgb.dispose();}}};
 }finally{if(!kept)rgb.dispose();}
}

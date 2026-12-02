/** Detached prospective East ground qualification. Does not process scene paint. */
import {Texture,type BufferGeometry,type Mesh,type ShaderMaterial,type PerspectiveCamera,type Scene,type WebGLRenderer}from'three';
import{stableUniforms,staticTextureMetadata,originalRaw,attachedStock,authored,signature,packedText}from'./sealed-east-ground-data.ts';
import{detachedData}from'./foundation-transfer.ts';
import{signGroundBind}from'./sign-ground-bind.ts';
import{prepareCleanGroundLight}from'./prepare-clean-ground.ts';
type Meadow=Readonly<{proof:'cold'|'checking'|'ready'|'stock';strength:number}>;
type Input=Readonly<{owner:Mesh<BufferGeometry,ShaderMaterial>;renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;
 source:()=>boolean;dispatch:()=>boolean;inDispatch:()=>boolean;meadow:()=>Meadow|undefined;signal:AbortSignal}>;
const reviewed='1403535b9a248951791442fc072d362433fb1a703b7004ec9002ed7c0557594f';
const signatureOf=(t:Texture)=>{
 const d=t.source.data as {width?:number;height?:number}|null;
 return {width:d?.width,height:d?.height,texVersion:t.version,sourceVersion:t.source.version,format:t.format,type:t.type,
 flipY:t.flipY,generateMipmaps:t.generateMipmaps,min:t.minFilter,mag:t.magFilter,channel:t.channel};
};
const equal=(a:Record<string,unknown>,b:Record<string,unknown>)=>Object.keys(b).every(k=>Object.is(a[k],b[k]));
function stable(v:unknown):unknown{
 if(typeof v==='number')return Math.fround(v);
 if(v&&typeof v==='object'&&'toArray'in v&&typeof v.toArray==='function'){
  const a=v.toArray();if(Array.isArray(a))return a.map(Math.fround);
 }
 if(Array.isArray(v))return v.map(Math.fround);
}
/** Start has already rebound the closed-over flight object but still runs in
 * original Dispatch. Only earlier prepared exact materials may hand off. */
export const eastGroundHandoffReady=(inDispatch:()=>boolean,meadow:()=>unknown,stillExact:()=>boolean)=>
 inDispatch()&&meadow()===0&&stillExact();
export async function qualifyEastGround(i:Input){
 const {owner,renderer:r,scene,camera,signal}=i,stock=owner.material,raw=stock.uniforms,meadow=raw.meadowStrength;
 if(signal.aborted||!i.source()||!i.dispatch()||!meadow)return;
 const records=staticTextureMetadata.map(({name,unit,...want})=>{
  const u=raw[name],t=u?.value;
  if(!(t instanceof Texture)||!equal(signatureOf(t),want))return;
  return {name,unit,u,t,want,source:t.source,pixels:t.source.data};
 });
 if(!records.every(x=>x!==undefined)||records[0].t!==records[3].t||new Set(records.map(x=>x.t)).size!==6)return;
 const ordinary=Object.entries(stableUniforms).filter(([k])=>k!=='meadowStrength');
 const original=()=>!signal.aborted&&i.source()&&owner.material===stock&&stock.uniforms===raw&&raw.meadowStrength===meadow&&
  records.every(x=>raw[x.name]===x.u&&x.u.value===x.t&&x.t.source===x.source&&x.source.data===x.pixels&&equal(signatureOf(x.t),x.want))&&
  ordinary.every(([k,v])=>JSON.stringify(stable(raw[k]?.value))===JSON.stringify(v))&&
  typeof raw.detailClock?.value==='number'&&typeof raw.detailReady?.value==='number'&&raw.detailClock.value-raw.detailReady.value>=.9;
 const cold=()=>original()&&i.dispatch()&&i.inDispatch()&&meadow.value===0;
 if(!cold())return;
 const bound=await signGroundBind(owner.geometry,()=>owner.matrixWorld.elements.map(Math.fround),signal);
 if(!bound?.validate()||!cold())return;
 const field=await detachedData(Uint8Array.from(atob(packedText),c=>c.charCodeAt(0)),signal);if(!field)return;
 let committed=false,closed=false;
 try{
  if(!cold()||!bound.validate())return;
  const pose=signatureOf(field),src=field.source,image=src.data;
  const fieldLive=()=>!closed&&field.source===src&&src.data===image&&equal(signatureOf(field),pose)&&
   !field.generateMipmaps&&field.unpackAlignment===1&&field.flipY===false;
  const candidate=await prepareCleanGroundLight({renderer:r,scene,camera,owner,signal,field,rawStock:originalRaw,exactBoundStock:attachedStock,
   authored,signature,compiling:cold,permit:{reviewedTextureEpoch:reviewed,verifiedStockNow:()=>original()&&bound.ready(),verifiedFieldNow:fieldLive}});
  if(!candidate)return;
  if(!cold()||!bound.seal()||!fieldLive()){candidate.dispose();return;}
  const live=()=>original()&&bound.ready()&&fieldLive()&&candidate.ready();
  const sample=()=>{if(live()&&!i.inDispatch()){const t=i.meadow();if(t&&Object.is(t.strength,meadow.value))return t;}};
  const flight=()=>{const t=sample();return t?.proof==='ready'&&t.strength===1;};
  committed=true;
  return{offer:{...candidate.offer,valid:flight,armed:flight},sample,ready:()=>eastGroundHandoffReady(i.inDispatch,()=>meadow.value,live),
   dispose(){if(closed)return;closed=true;try{candidate.dispose();}finally{field.dispose();}}};
 }finally{if(!committed)field.dispose();}
}

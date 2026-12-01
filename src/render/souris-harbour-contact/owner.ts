/** Signed authority for one unaltered regular Souris terrain receiver. */
import {BufferAttribute,ShaderMaterial,StaticDrawUsage,type Mesh,type Scene} from 'three';
import {prepareDetachedContact} from './contact.ts';
export type OriginalSourisGround=Readonly<{id:string;mesh:Mesh;stock:import('three').Material}>;
export const terrainAuth=Object.freeze({
  elevation:'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d',
  cover:'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9',
});
const M=[1,0,0,0,0,1,0,0,0,0,1,0,70069.8515625,0,18291.05078125,1];
const signed=[
 'a71f9476607f8cb5313693f8558281963fdffa6ec6cbc0c8591010505eba9496',
 '9053b69e4f69e77f90f727341cfd8604ac683c6bcdf99de279a1ce69e0cd9aa8',
 '55d795287b359d6e3ae29b6c25ec279c092a6179a532953137ffc2f721bf4914',
 '1d7a4490178daedf40a84666bcec893486fecd8e9ee94e282d75b2754cc57c91',
 '33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa'] as const;
const bytes=(a:BufferAttribute['array'])=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const equal=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.prototype.every.call(a,(x:number,i:number)=>x===b[i]);
const hash=async (d:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),b=>b.toString(16).padStart(2,'0')).join('');
export async function resolveSourisContact(o:OriginalSourisGround,scene:Scene,currentOwner:()=>OriginalSourisGround|undefined,packet:Uint8Array<ArrayBuffer>){
 const {mesh,stock}=o,g=mesh.geometry,P=g.getAttribute('position'),UV=g.getAttribute('uv'),E=g.index;
 if(o.id!=='27-14'||!(stock instanceof ShaderMaterial)||!(P instanceof BufferAttribute)||!(UV instanceof BufferAttribute)||!E||
   !(P.array instanceof Float32Array)||!(UV.array instanceof Float32Array)||!(E.array instanceof Uint16Array)||
   P.count!==12769||P.itemSize!==3||UV.count!==12769||UV.itemSize!==2||E.count!==75264||E.itemSize!==1||
   [P,UV,E].some(a=>a.normalized||a.usage!==StaticDrawUsage)||!globalThis.crypto?.subtle)return;
 const bindings=[P,UV,E].map(a=>({a,ref:a.array,version:a.version,b:bytes(a.array).slice()}));
 const V=stock.vertexShader,F=stock.fragmentShader,U=stock.uniforms,version=stock.version;
 const current=()=>{
  const q=currentOwner();
  return q?.mesh===mesh&&q.stock===stock&&mesh.parent===scene&&mesh.visible&&mesh.geometry===g&&mesh.material===stock&&
    !scene.overrideMaterial&&stock.visible&&stock.depthTest&&stock.depthWrite&&!stock.transparent&&stock.colorWrite&&
    !stock.alphaToCoverage&&!stock.alphaHash&&!stock.polygonOffset&&g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.groups.length&&
    equal(mesh.matrixWorld.elements.map(Math.fround),M)&&stock.vertexShader===V&&stock.fragmentShader===F&&stock.uniforms===U&&stock.version===version&&
    g.getAttribute('position')===P&&g.getAttribute('uv')===UV&&g.index===E&&bindings.every(b=>b.a.array===b.ref&&b.a.version===b.version);
 };
 const verify=()=>current()&&bindings.every(b=>equal(bytes(b.ref),b.b));
 if(!verify())return;
 const enc=new TextEncoder();
 const digests=await Promise.all([enc.encode(V),enc.encode(F),...bindings.map(b=>b.b)].map(hash));
 if(!signed.every((h,i)=>digests[i]===h)||!verify())return;
 const a=await prepareDetachedContact(stock,packet);
 if(!a)return;
 if(!verify()){a.dispose();return;}
 let live=true;
 return {o,scene,receiver:mesh,stock,geometry:g,material:a.material,
  current:()=>live&&current(),exact:()=>live&&verify(),
  set(on:boolean){if(live){a.gain.value=on?1:0;a.material.uniformsNeedUpdate=true;}},
  dispose(){if(live){live=false;a.dispose();}}};
}

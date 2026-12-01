/** Stock Charlottetown cap owner gate. No runtime callsite in this draft. */
import {BufferAttribute,DoubleSide,ShaderMaterial,StaticDrawUsage} from 'three';
import type {Mesh,Scene} from 'three';
import {prepareDetachedStockCap44} from './roof44.ts';
export type Cap44Owner=Readonly<{mesh:Mesh;scene:Scene;alive:()=>boolean}>;
export const nativeBanks={
 color:'6ee7f77de1a6016127d9366afd00009da52e412393194e99fb468b8120dcd797',
 facadeStyle:'8070e1c17279dc6a2b0dfd838f4546d63b2ad8198e074aa0d2f08d036a819a58',
 normal:'d150d3ddfc834bf8e56e24cc726067a8f003b66174960cc5a93af1c132b83efa',
 position:'6ace2cc58809f0dcee358529d5f1c8afb82834db55d897aa4b78738cd08fb04d',
 topFlag:'42c6bfe2a55ea5b007bc1c8cf4b1f775c65583ac910c02e85e68be38bb3f43bf',
 uv:'ffd11389fb5853f06414bc8e3c27ca71be3d94efa6fe37ce01fd2eab423d4d8b',
} as const;
export const cap44M=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,5702.6162109375,0,29749.4296875,1]);
const N=79632;
const sizes={position:3,normal:3,color:3,uv:2,topFlag:1,facadeStyle:1} as const;
const equal=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.prototype.every.call(a,(x:number,i:number)=>x===b[i]);
const hash=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const names=Object.keys(nativeBanks) as (keyof typeof nativeBanks)[];
const bytes=(a:BufferAttribute['array'])=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
export async function resolveCap44(o:Cap44Owner,packed:Uint8Array<ArrayBuffer>){
 const {mesh,scene}=o,g=mesh.geometry,m=mesh.material;
 if(!(m instanceof ShaderMaterial)||!m.vertexColors||!globalThis.crypto?.subtle||
    !g.boundingSphere||Object.keys(g.attributes).length!==names.length||g.index||g.groups.length||
    g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length)return;
 const matrix0=mesh.matrixWorld.elements.slice(),xyz=mesh.position.toArray(),bound=g.boundingSphere;
 const V=m.vertexShader,F=m.fragmentShader,U=m.uniforms,version=m.version;
 const common=()=>o.alive()&&mesh.geometry===g&&mesh.material===m&&mesh.parent===scene&&mesh.visible&&
  !scene.overrideMaterial&&g.boundingSphere===bound&&m.vertexShader===V&&m.fragmentShader===F&&m.uniforms===U&&m.version===version&&
  m.visible&&m.opacity===1&&m.side===DoubleSide&&!m.transparent&&m.depthTest&&m.depthWrite&&m.colorWrite&&m.vertexColors&&
  !m.alphaHash&&!m.alphaToCoverage&&!m.alphaTest&&!m.polygonOffset&&!m.wireframe&&
  mesh.matrixAutoUpdate&&mesh.matrixWorldAutoUpdate&&!g.index&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
  equal(matrix0.map(Math.fround),cap44M)&&equal(mesh.matrixWorld.elements,matrix0)&&equal(mesh.position.toArray(),xyz)&&
  equal(mesh.quaternion.toArray(),[0,0,0,1])&&equal(mesh.scale.toArray(),[1,1,1])&&mesh.layers.mask===1&&mesh.renderOrder===0;
 const parts=names.map(q=>{
  const a=g.getAttribute(q);
  if(!(a instanceof BufferAttribute)||a.count!==N||a.itemSize!==sizes[q]||a.normalized||a.usage!==StaticDrawUsage||
    (q==='facadeStyle'?!(a.array instanceof Uint8Array):!(a.array instanceof Float32Array)))return;
  return {q,a,words:a.array,v:a.version,exact:bytes(a.array).slice()};
 });
 if(!common()||parts.some(x=>!x))return;
 const stable=()=>common()&&parts.every(p=>!!p&&g.getAttribute(p.q)===p.a&&p.a.array===p.words&&p.a.version===p.v&&
   p.a.count===N&&p.a.itemSize===sizes[p.q]&&!p.a.normalized&&p.a.usage===StaticDrawUsage);
 const exact=()=>stable()&&parts.every(p=>!!p&&equal(bytes(p.words),p.exact));
 const results=await Promise.all(parts.map(p=>hash(p!.exact)));
 if(!parts.every((p,i)=>!!p&&results[i]===nativeBanks[p.q])||!exact())return;
 const art=await prepareDetachedStockCap44(m,packed);
 if(!art)return;
 if(!exact()||!art.active()){art.dispose();return;}
 let disposed=false;
 return {o,stock:m,geometry:g,material:art.material,exact:()=>!disposed&&art.active()&&exact(),current:()=>!disposed&&art.active()&&stable(),
  set(yes:boolean){if(!disposed)art.set(yes);},dispose(){if(!disposed){disposed=true;art.dispose();}}};
}

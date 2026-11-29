import * as T from 'three';
import record from './hunter-proof.json';

type M = T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
const m = record.stockDraw, proof = record.wire;
const read = (s: string) => Uint8Array.from(atob(s), c=>c.charCodeAt(0));
const eq = <V,>(a: ArrayLike<V>,b: ArrayLike<V>) => a.length===b.length && Array.from(a).every((v,i)=>v===b[i]);
const hash = async (x: TypedArray)=> Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength) as ArrayBuffer))), n=>n.toString(16).padStart(2,'0')).join('');
type TypedArray = Float32Array<ArrayBufferLike>|Uint16Array<ArrayBufferLike>;
const exact=(x:boolean,e:string)=>{if(!x)throw Error(e);};
function candidate(base:T.BufferGeometry,suffix:string){
 const P=base.getAttribute('position').array as Float32Array, U=base.getAttribute('uv').array as Float32Array, I=base.index!.array as Uint16Array;
 exact(P.constructor===Float32Array&&U.constructor===Float32Array&&I.constructor===Uint16Array,'Typed native layout changed.');
 const p=new Float32Array(read(suffix).buffer), u=new Float32Array(read(proof.addedUVF32LE).buffer), i=new Uint16Array(read(proof.replacementIndicesU16LE).buffer);
 const out=base.clone(), pp=new Float32Array(P.length+p.length), uu=new Float32Array(U.length+u.length), ii=new Uint16Array(I.length-3+i.length);
 pp.set(P);pp.set(p,P.length);uu.set(U);uu.set(u,U.length);
 ii.set(I.subarray(0,m.cut));ii.set(i,m.cut);ii.set(I.subarray(m.cut+3),m.cut+i.length);
 out.setAttribute('position',new T.BufferAttribute(pp,3));out.setAttribute('uv',new T.BufferAttribute(uu,2));out.setIndex(new T.BufferAttribute(ii,1));
 // Keep real active shader inputs only. The archived exploratory normals were not authored for this program.
 exact(!out.getAttribute('normal')||out.getAttribute('normal').count===P.length/3,'Unexpected live normal ABI.');
 out.computeBoundingSphere();
 return out;
}
const named = ['old','zero','fit','oldA','oldB','fitA','fitB','restore'] as const;
export async function hunterFrame(world: unknown, submit:()=>void, renderer:T.WebGLRenderer, scene:T.Scene,camera:T.PerspectiveCamera) {
 const entry=(world as {byId:Map<string,{fine?:M,visibleLod?:number}>}).byId.get(m.tile);
 const mesh=entry?.fine;
 exact(!!mesh && mesh.visible && mesh.material.isShaderMaterial,'Pinned fine terrain receiver is not visible.');
 const native=mesh!;const original=native.geometry, material=native.material;
 const p=original.getAttribute('position').array as Float32Array;
 const index=original.index!.array as Uint16Array; const uv=original.getAttribute('uv').array as Float32Array;
 exact(p.length===record.exactUntouchedStockVertices*3&&index.length===(record.exactUntouchedStockFaces+1)*3,'Not the exact regular N112 receiver.');
 exact(eq(index.subarray(m.cut,m.cut+3),m.face),'Original face order changed.');
 const words=new Uint32Array(p.buffer,p.byteOffset,p.length);
 exact(eq(m.face.flatMap(t=>Array.from(words.subarray(t*3,t*3+3))),m.exactFaceWords),'Original packed face fingerprint changed.');
 const worldMatrix=native.matrixWorld.elements.slice(),expected=[1,0,0,0,0,1,0,0,0,0,1,0,...m.origin,1];
 const originDiff=Math.max(...worldMatrix.map((v,i)=>Math.abs(v-expected[i])));
 exact(originDiff<=1e-9 && eq(Float32Array.from(worldMatrix),Float32Array.from(expected)),
   'Receiver origin or uploaded Float32 matrix changed: '+JSON.stringify({worldMatrix,expected,originDiff}));
 exact(material.vertexShader.includes('position'),'Expected original native land program.');
 exact(!Object.hasOwn(material.defines,"SURVEY_LIGHT"),'The installed land shader now consumes normals.');
 const zero=candidate(original,proof.neutralSuffix), fit=candidate(original,proof.measuredSuffix);
 const box=[Infinity,Infinity,-Infinity,-Infinity];
 const a=fit.getAttribute('position').array as Float32Array,b=zero.getAttribute('position').array as Float32Array;
 for(let k=p.length;k<a.length;k+=3){
  if(a[k+1]===b[k+1])continue;
  const x=a[k]+m.origin[0],z=a[k+2]+m.origin[2];
  box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z);
 }
 // Conservative geographic bound covers incident triangles at the source sampling step.
 const bounds=box.map((v,i)=>v+(i<2?-1.45:1.45));
 const marker=(colour:string)=>{
  const q=new T.ShaderMaterial().copy(Object.create(material,{uniforms:{value:{}}}) as T.ShaderMaterial);
  q.onBeforeCompile=material.onBeforeCompile;q.customProgramCacheKey=material.customProgramCacheKey;
  const k='#include <tonemapping_fragment>';
  exact(q.fragmentShader.split(k).length===2,'Legacy land marker output changed.');
  q.uniforms=material.uniforms;
  q.fragmentShader=q.fragmentShader.replace(k,`if(all(greaterThanEqual(p.xz,vec2(${bounds[0]},${bounds[1]})))&&all(lessThanEqual(p.xz,vec2(${bounds[2]},${bounds[3]}))))gl_FragColor=vec4(${colour},1.);\n${k}`);
  return q;
 };
 const A=marker('1.,.005,.75'),B=marker('.005,1.,.04');
 const restore=native.onAfterRender, drawOriginal=renderer.renderBufferDirect;
 const gl=renderer.getContext();
 const textures=Object.values(material.uniforms).map(u=>u.value)
   .filter(v=>v&&v.isTexture).map((v:T.Texture)=>v.source);
 const versions=textures.map(s=>s.version);
 const vertexText=material.vertexShader,fragmentText=material.fragmentShader,beforeCompile=material.onBeforeCompile.toString();
 const matrixFrozen=[camera.matrixWorld.elements.slice(),camera.projectionMatrix.elements.slice()];
 type Direct=Parameters<T.WebGLRenderer['renderBufferDirect']>;
 const immediate=renderer.domElement.toDataURL('image/png'); // caller rendered ordinary primary immediately before capture
 
 const out:Partial<Record<typeof named[number],{png:string,calls:number,triangles:number,target:number,queue:string[],attributes:string[]}>>={};
 const matrices=()=>JSON.stringify([camera.matrixWorld.elements,camera.projectionMatrix.elements]);
 const pin=matrices();let target=0;
 const shape=(n:typeof named[number])=>n==='zero'?zero:n.startsWith('fit')?fit:original;
 try{
  native.onAfterRender=(...args)=>{target++;restore.apply(native,args);};
  for(const n of named){
   target=0;native.geometry=shape(n);
   const marker=n.endsWith('A')?A:n.endsWith('B')?B:material;
   const queue:string[]=[], active:string[]=[];
   renderer.renderBufferDirect=function(...q:Direct){
    const object=q[4],nativeMaterial=q[3];
    queue.push(object.id+':'+nativeMaterial.uuid+':'+(q[5]?.start??'-'));
    if(object===native && nativeMaterial===material){
     q[3]=marker;
     drawOriginal.apply(renderer,q);
     const program=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
     const count=gl.getProgramParameter(program,gl.ACTIVE_ATTRIBUTES) as number;
     for(let i=0;i<count;i++)active.push(gl.getActiveAttrib(program,i)!.name);
    } else drawOriginal.apply(renderer,q);
   };
   submit();
   exact(eq(textures.map(s=>s.version),versions),'Live texture versions mutated.');
   exact(active.includes('position')&&active.includes('uv')&&!active.includes('normal'),'Unexpected linked native land inputs: '+active);

   exact(matrices()===pin,'Frozen one-frame camera changed.');
   out[n]={png:renderer.domElement.toDataURL('image/png'),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,target,queue,attributes:active};
  }
  native.geometry=original;native.material=material;native.onAfterRender=restore;
  renderer.renderBufferDirect=drawOriginal;
  const error=gl.getError();
  const digests=await Promise.all([hash(p),hash(index),hash(uv),hash(a),hash(b),hash(fit.index!.array as Uint16Array),hash(fit.getAttribute('uv').array as Float32Array)]);
  const nativeIndex=fit.index!.array as Uint16Array, nativeUV=fit.getAttribute('uv').array as Float32Array;
 exact(eq(a.subarray(0,p.length),p)&&eq(b.subarray(0,p.length),p)&&eq(nativeUV.subarray(0,uv.length),uv)
    &&eq(nativeIndex.subarray(0,m.cut),index.subarray(0,m.cut))
    &&eq(nativeIndex.subarray(m.cut+record.replacementFaces*3),index.subarray(m.cut+3)),
   'Live outside index/position/UV records changed.');
 exact(eq(a.subarray(p.length),new Float32Array(read(proof.measuredSuffix).buffer))
    &&eq(b.subarray(p.length),new Float32Array(read(proof.neutralSuffix).buffer))
    &&eq(nativeUV.subarray(uv.length),new Float32Array(read(proof.addedUVF32LE).buffer))
    &&eq(nativeIndex.subarray(m.cut,m.cut+record.replacementFaces*3),new Uint16Array(read(proof.replacementIndicesU16LE).buffer)),
   'Archived patch byte digest changed.');
 const fullArchiveMatch=eq(digests.slice(3),[record.positionSHA256,record.retessellationControl.neutralPositionSHA256,record.indicesSHA256,record.uvSHA256]);
  const textHashes=await Promise.all([vertexText,fragmentText,beforeCompile].map(async s=>
   Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),a=>a.toString(16).padStart(2,'0')).join('')));
  return {out,immediate,error,pins:digests,textHashes,matrixFrozen,fullArchiveMatch,originDiff,bounds,shader:material.vertexShader.length,materialName:material.type,sceneOverride:!!scene.overrideMaterial};
 }finally{renderer.renderBufferDirect=drawOriginal;native.geometry=original;native.material=material;native.onAfterRender=restore;zero.dispose();fit.dispose();A.dispose();B.dispose();}
}

import * as THREE from 'three';
import type { prepareSeacowTill } from './seacow-clay-receiver.ts';

export type Prepared = NonNullable<Awaited<ReturnType<typeof prepareSeacowTill>>>;

/** Synchronous ordinary draw and four comparisons at the exact same app state. */
export function drawSeacowControlled(
  renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera,
  submit:()=>void, owner:Prepared,
) {
  if(!owner.remainsStock()||camera.fov!==53||camera.zoom!==1||
     renderer.xr.isPresenting||renderer.getRenderTarget()!==null)return;
  const native=renderer.renderBufferDirect, gl=renderer.getContext();
  if(gl.isContextLost()||gl.getParameter(gl.SAMPLES)!==4)return;
  const frame=()=>JSON.stringify([camera.matrixWorldInverse.elements,camera.projectionMatrix.elements,
    camera.position.toArray(),gl.drawingBufferWidth,gl.drawingBufferHeight]);
  const pose=frame(), drawable=owner.mesh;
  type NativeDraw=Parameters<THREE.WebGLRenderer['renderBufferDirect']>;
  const images:Record<string,{png:string,invocations:string[],count:number,calls:number,tris:number,attributes:string[]}>=Object.create(null);
  const stocks=Object.values(owner.stock.uniforms).filter(u=>u.value?.isTexture).map(u=>(u.value as THREE.Texture).source);
  const beforeTex=stocks.map(s=>s.version);
  const names=['old','fit','maskA','maskB','restore'] as const;
  const path=[owner.stock,...owner.materials,owner.stock];
  const ordinary=renderer.domElement.toDataURL('image/png');
  try{
    for(let i=0;i<names.length;i++){
      const key=names[i],q=path[i],seen:string[]=[],attributes:string[]=[];
      let count=0;
      drawable.geometry=q===owner.stock?owner.base:owner.mark;
      // All variants queue the same opaque stock object and material keys.
      // A new program is substituted only inside its already sorted native receipt.
      renderer.renderBufferDirect=(...arg:NativeDraw)=>{
        const m=arg[4],mat=arg[3],g=arg[2];
        seen.push(m.id+':'+mat.uuid+':'+(m===drawable?'owner':g.id)+':'+(arg[5]?.start??'-'));
        if(m!==drawable){native.apply(renderer,arg);return;}
        if(mat!==owner.stock||g!==drawable.geometry)throw Error('Original native render owner changed.');
        arg[3]=q;count++;native.apply(renderer,arg);
        const program=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
        for(let k=0;k<(gl.getProgramParameter(program,gl.ACTIVE_ATTRIBUTES) as number);k++)
          attributes.push(gl.getActiveAttrib(program,k)!.name);
      };
      submit();
      if(pose!==frame()||stocks.some((s,k)=>s.version!==beforeTex[k]))
        throw Error('Frozen camera or live texture was changed.');
      if(count!==1)throw Error('Expected one original bank draw.');
      if(q!==owner.stock&&(!attributes.includes('position')||attributes.includes('scTillFace')||attributes.includes('scTillAlong')||drawable.geometry!==owner.base))
        throw Error('Sparse old bank must submit the exact original live position, no new geometry or flags.');
      images[key]={png:renderer.domElement.toDataURL('image/png'),invocations:seen,count,
        calls:renderer.info.render.calls,tris:renderer.info.render.triangles,attributes};
    }
    return {ordinary,images,gl:gl.getError(),poses:JSON.parse(pose),oldChainLength:owner.oldChainLengthM};
  }finally{
    renderer.renderBufferDirect=native;drawable.geometry=owner.base;
  }
}

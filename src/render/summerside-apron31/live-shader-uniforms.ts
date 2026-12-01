import {ShaderMaterial,type IUniform} from 'three';

/** Copy ordinary ShaderMaterial state but retain caller-owned live uniforms.
 * Three r187's default copy clones Texture uniforms and increments their shared
 * Source version, even if the caller then discards the clones. Avoid that work
 * before attaching the same original uniforms and local overrides. */
export function forkLiveShaderUniforms(stock:ShaderMaterial,extra:Record<string,IUniform>={}):ShaderMaterial{
 const noUniformCopies=Object.create(stock,{uniforms:{value:{}}}) as ShaderMaterial;
 const draft=new ShaderMaterial().copy(noUniformCopies);
 draft.uniforms={...stock.uniforms,...extra};
 return draft;
}

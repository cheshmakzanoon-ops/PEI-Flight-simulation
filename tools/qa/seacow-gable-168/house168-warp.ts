import * as T from 'three';import {DATA} from './house168-data.ts';
export type GableStamp='old'|'off'|'new'|'oldA'|'oldB'|'newA'|'newB';
// Original and indexed lighthouse omission carry the same absolute gl_VertexID. No mutation of a scene geometry, material, texture, cache key or uniform.
export function auditedRoofMaterial(old:T.ShaderMaterial,stage:GableStamp):T.ShaderMaterial{
 const marked=stage.endsWith('A')||stage.endsWith('B'),fresh=stage.startsWith('new'),warp=fresh||stage==='off';const d=DATA;
 const source=old.vertexShader;
 const anchor='void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;normalW=normal;uv2d=uv;';const target='#include <tonemapping_fragment>';
 if(source.split(anchor).length!==2||old.fragmentShader.split(target).length!==2||!old.depthWrite||!old.depthTest||old.transparent||old.side!==T.DoubleSide)throw Error('Gable: unregistered original building program');
 const m=new T.ShaderMaterial().copy(Object.create(old,{uniforms:{value:{}}}) as T.ShaderMaterial);m.uniforms=warp?{...old.uniforms,roof168On:{value:fresh?1:0}}:old.uniforms;m.onBeforeCompile=old.onBeforeCompile;
 m.customProgramCacheKey=()=>old.customProgramCacheKey()+';seacow-gable/168/'+stage;
 const arr=(n:string,entry:readonly (readonly number[])[])=>{const size=entry[0].length,k='vec'+size;return 'const '+k+' '+n+'[42]='+k+'[42]('+entry.map(v=>k+'('+v.map(q=>Number.isInteger(q)?q+'.':Number(q).toPrecision(14)).join(',')+')').join(',')+');\n';};
 const regs=warp?'uniform float roof168On;\n'+arr('h168P',d.position)+arr('h168N',d.normal)+arr('h168U',d.uv):'';
 const vary=marked?'flat varying highp float house168Role;\n':'';
 const check='int hi168=gl_VertexID-10896;bool own168=(hi168>=0&&hi168<42);';
 const positions=warp?'vec3 local168=position,n168=normal;vec2 uv168=uv;if(own168&&roof168On>.5){local168=h168P[hi168];n168=h168N[hi168];uv168=h168U[hi168];}vec4 p=modelMatrix*vec4(local168,1.);wp=p.xyz;normalW=n168;uv2d=uv168;':'vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;normalW=normal;uv2d=uv;';
 m.vertexShader=vary+regs+source.replace(anchor,'void main(){'+check+positions+(marked?'house168Role=own168?(topFlag>.5?3.:2.):0.;':''));
 if(marked){m.fragmentShader=vary+old.fragmentShader.replace(target,'if(house168Role>1.){float mark=house168Role>2.5?1.:(wp.y<10.50?.25:.625);gl_FragColor=vec4(mark,'+(stage.endsWith('A')?'1.,0.':'0.,1.')+',1.);return;}\n'+target);}
 return m;
}

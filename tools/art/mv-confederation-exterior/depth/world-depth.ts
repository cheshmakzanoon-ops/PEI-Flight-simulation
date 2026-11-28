import * as T from 'three';
import {makeConfederationDetached} from '../confederation.ts';

const one=(source:string,anchor:string,replacement:string)=>{
 if(source.split(anchor).length!==2)throw new Error('Unexpected original exterior shader anchor');
 return source.replace(anchor,replacement);
};
/** Off-branch prototype: side-effect-free subject source for a game with ordinary log depth.
 * No studio water, mirror, placement, local lights, motion or authority for maritime navigation. */
export function ferryWorldDepth(sun:T.Vector3){
 if(T.REVISION!=='187'||!sun.toArray().every(Number.isFinite)||sun.lengthSq()<.01)throw Error('Unsupported original studio scene');
 const item=makeConfederationDetached({sun}),m=item.material;
 const v=m.vertexShader,f=m.fragmentShader,main='void main(){',end='gl_Position=projectionMatrix*viewMatrix*p;';
 if(Object.keys(m.defines).length||!m.depthTest||!m.depthWrite||m.transparent||m.side!==T.FrontSide||
  m.glslVersion!==null||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)throw Error('Unsupported original exterior material');
 m.vertexShader=one(one(v,main,'#include <common>\n#include <logdepthbuf_pars_vertex>\n'+main),
  end,end+'\n  #include <logdepthbuf_vertex>');
 m.fragmentShader=one(f,main,'#include <logdepthbuf_pars_fragment>\n'+main+'\n  #include <logdepthbuf_fragment>');
 m.name='Experimental closed ferry · matched Three.js log depth';
 return item;
}

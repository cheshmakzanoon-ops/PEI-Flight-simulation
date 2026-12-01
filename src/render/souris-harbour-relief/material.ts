/** Exact detached geometry scope; original-only lanes always set gain zero. */
import type {ShaderMaterial} from 'three';
import {V5} from './pins.ts';
import {detachedWeatheredCompact} from './weathered.ts';
import {composeContactRetained} from './compose-new-relief.ts';
export function prepareReliefMaterial(shipping:ShaderMaterial){
 const spare=detachedWeatheredCompact(shipping);
 if(!spare)return;
 const p=composeContactRetained(spare.material.vertexShader,spare.material.fragmentShader,V5.new);
 if(!p){spare.material.dispose();return;}
 spare.material.vertexShader=p.vertex;spare.material.fragmentShader=p.fragment;
 const cutGain={value:0};
 spare.material.uniforms.srsV5CutPermit=cutGain;
 spare.gain.value=0;
 return {material:spare.material,cutGain,incompatibleValueForDebug:()=>spare.gain.value!==0||![0,1].includes(cutGain.value),
  dispose(){spare.gain.value=0;cutGain.value=0;spare.material.dispose();}};
}

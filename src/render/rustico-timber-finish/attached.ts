import type {ShaderMaterial,WebGLRenderer} from 'three';
import {Q428} from './pins.ts';
import {digest} from './banks.ts';
export type Linked={program:WebGLProgram;isReady:()=>boolean};
export const cached=(r:WebGLRenderer,m:ShaderMaterial)=>(r.properties.get(m)as{currentProgram?:Linked}).currentProgram;
const utf8=new TextEncoder();
export async function pinnedAttached(g:WebGL2RenderingContext,link:Linked,existing:'stock'|'art'){
 const p=link.program,key=existing==='stock'?Q428.nativeStock:Q428.nativeArt;
 if(!g.isProgram(p)||!link.isReady()||g.getProgramParameter(p,g.LINK_STATUS)!==true)return false;
 const sources=g.getAttachedShaders(p);if(!sources||sources.length!==2)return false;
 const seen=new Set<string>();const values=[];
 for(const shader of sources){
  const stage=g.getShaderParameter(shader,g.SHADER_TYPE);
  const mode=stage===g.VERTEX_SHADER?'vertex':stage===g.FRAGMENT_SHADER?'fragment':undefined;
  const src=g.getShaderSource(shader);
  if(!mode||seen.has(mode)||typeof src!=='string')return false;
  seen.add(mode);
  const expected=key[mode],b=utf8.encode(src);
  if(b.length!==expected.bytes)return false;
  values.push(digest(b).then(h=>h===expected.sha));
 }
 const gain=g.getUniformLocation(p,'ruTimberMode');
 if((gain===null)!==(existing==='stock'))return false;
 if(existing==='art'){
  const n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);
  if(!Number.isInteger(n)||n<1||n>64)return false;
  let m=0;
  for(let i=0;i<n;i++){
   const a=g.getActiveUniform(p,i);
   if(a?.name==='ruTimberMode'){if(a.size!==1||a.type!==g.INT)return false;m++;}
  }
  if(m!==1)return false;
 }
 return (await Promise.all(values)).every(Boolean);
}

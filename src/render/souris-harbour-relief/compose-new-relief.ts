import {Color} from 'three';
import {createPairShader} from './look.ts';
import {originalSurfaceMask} from './original-surface-mask.ts';
import j from './ORIGINAL-WALL-MASK-PROPOSAL.json' with {type:'json'};
const rgb=(tone:number)=>'vec3('+new Color(tone).toArray().map(x=>x.toFixed(8)).join(',')+')';
const fx=(x:number)=>x.toFixed(8);
const fence=' c*=.61+.51*k;';
/**
 * Private same-world proof prototype. Distinct scoped gain only; keep
 * all old triangles physically exact and do not shade/clip the protected
 * bottom contact band. An inactive/missing backing must never set gain.
 */
export function composeContactRetained(vertex:string,fragment:string,end:number){
 if(!Number.isSafeInteger(end)||end<=22275||end>25000)return;
 const s=createPairShader(vertex,fragment,22275,end);
 if(!s)return;
 const clipped=originalSurfaceMask(s.vertex,s.fragment);
 if(!clipped||clipped.fragment.split(fence).length!==2)return;
 const shades=j.walls.map((w,i)=>`
  if(srsV5CutPermit==1.&&srsV5OriginalSide==${i+1}){
   vec2 qV5=vec2(srsV5OpeningCoord.x,uv2d.y);
   float protect=smoothstep(${fx(w.groundProtectedY)},${fx(w.groundProtectedY+.26)},srsV5OpeningCoord.y);
   vec3 skin=pairMaterial(${rgb(w.house===211?0x9a9d87:0xa9b1af)},n,wp,qV5,pairFoot,1.,${w.house===211?'1.':'2.'},wp.y+max(0.,3.85-qV5.y));
   c=mix(c,skin,protect);
  }`).join('');
 // Even though the runtime must restore the old indexed geometry whenever
 // the source lease fails, zero clip gain alone didn't fully hide the new
 // F32 mouth geometry on the historical raster. This independent extra
 // guard also renders the suffix wholly inert when permit is not true.
 const decl=' attribute float topFlag, facadeStyle;',after=' #include <logdepthbuf_vertex>';
 if(clipped.vertex.split(decl).length!==2||clipped.vertex.split(after).length!==2)return;
 const guarded=clipped.vertex.replace(decl,decl+'\n uniform highp float srsV5CutPermit;')
   .replace(after,after+`\n if(gl_VertexID>=22275&&gl_VertexID<${end}&&srsV5CutPermit!=1.)gl_Position=vec4(0.,0.,2.,1.);`);
 return {vertex:guarded,fragment:clipped.fragment.replace(fence,shades+fence)};
}

import proposal from './ORIGINAL-WALL-MASK-PROPOSAL.json' with {type:'json'};
const source=proposal.walls;
const marker=(s:string,k:string,v:string)=>s.split(k).length===2?s.replace(k,k+v):undefined;
const f=(x:number)=>x.toFixed(8);
const v=(a:number[])=>'vec2('+a.map(f).join(',')+')';
/**
 * Detached hypothesis. Source draw must keep the original exact triangles,
 * append true inboard backs only, and authorize clip gain only after a
 * signed matching real availability/clearance check. Never used on stock.
 */
export function originalSurfaceMask(stockVertex:string,stockFragment:string){
 const label='srsV5OriginalSide',u='srsV5OpeningCoord',front=0;
 const vx=marker(stockVertex,' attribute float topFlag, facadeStyle;',`
  flat varying highp int ${label};
  varying highp vec2 ${u};
 `);
 if(!vx||!vx.includes('capSource75')||vx.includes('srsV5CutPermit'))return;
 const start=`\n  ${label}=${front}; ${u}=vec2(0.);`;
 const body=source.map((w,i)=>`
  if(gl_VertexID>=${w.ids[0]}&&gl_VertexID<${w.ids[1]}){
   ${label}=${i+1};
   ${u}=vec2(dot(position.xz-${v(w.a)},${v(w.axis)}),position.y);
  }`).join('');
 const vs=marker(vx,'void main(){',start+body);
 const fx=marker(stockFragment,' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;',`
  flat varying highp int ${label};
  varying highp vec2 ${u};
  uniform float srsV5CutPermit;
 `);
 if(!vs||!fx||!fx.includes('capGain75')||!fx.includes('srsWestLive'))return;
 const logic=source.map((w,i)=>`
  ${i===0?'if':'else if'}(${label}==${i+1}&&${u}.y>${f(w.groundProtectedY)}){
   clipOpening=${w.openings.map(r=>`(${u}.x>${f(r.l)}+v5Gutter.x&&${u}.x<${f(r.r)}-v5Gutter.x&&${u}.y>${f(r.b)}+v5Gutter.y&&${u}.y<${f(r.t)}-v5Gutter.y)`).join('||')};
  }`).join('');
 const fs=marker(fx,' #include <logdepthbuf_fragment>',`
  vec2 v5Gutter=max(vec2(.016),fwidth(${u})*.32);
  if(srsV5CutPermit==1.&&${label}>0){
   bool clipOpening=false;
   ${logic}
   if(clipOpening)discard;
  }`);
 return fs?{vertex:vs,fragment:fs}:undefined;
}

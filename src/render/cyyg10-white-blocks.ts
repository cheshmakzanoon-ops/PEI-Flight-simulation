import type {Site} from '../sim/places.ts';

/** Offsets in the existing simulator's 10-end runway frame, never a navigation datum.
 * The independent 2020 optical source was used only to corroborate the LiDAR-derived rectangles. */
export const CYYG10_WHITE_BLOCKS = Object.freeze([
 Object.freeze({begin:299,end:344,left:-18.75,right:-9.75}),
 Object.freeze({begin:299,end:344,left:8,right:17}),
] as const);
type Strip = {id:string;airport:string;ends:readonly string[];width:number;length:number;p:{x:number;z:number};q:{x:number;z:number};dx:number;dz:number};
/** Unknown render registration means the earlier generic marks. No shifted or scaled interpretation. */
export function cyyg10Registration(rows:readonly Strip[]):boolean {
 const r=rows[1];if(rows.length!==3||rows[0]?.id!=='CYYG03'||rows[2]?.id!=='CYSU05'||!r||
  r.id!=='CYYG10'||r.airport!=='CYYG'||r.ends.length!==2||r.ends[0]!=='10'||r.ends[1]!=='28'||r.width!==45.72)return false;
 const exact=(v:number,n:number,eps:number)=>Number.isFinite(v)&&Math.abs(v-n)<=eps;
 return exact(r.length,2133.6,1e-7)&&exact(r.p.x,5452.609202538738,1e-7)&&exact(r.p.z,22909.99715933596,1e-7)&&
  exact(r.q.x,7546.644671419552,1e-7)&&exact(r.q.z,22501.01743481635,1e-7)&&
  exact(r.dx,.9814564439824888,1e-11)&&exact(r.dz,-.1916852852079365,1e-11);
}
/** A plain Standard player session only. Special studies and unknown/repeated controls retain stock. */
export function cyyg10BlocksRequested(q:URLSearchParams):boolean {
 const allowed=['departure','diagnostics','scenery'];
 return [...q.keys()].every(k=>allowed.includes(k))&&allowed.every(k=>q.getAll(k).length<=1)&&
  (!q.get('scenery')||q.get('scenery')==='standard')&&q.get('departure')!=='bridge';
}
export const CYYG10_GROUND_SITE:Site={
 id:'cyyg10-crosswind-roll',name:'Charlottetown · runway 10',region:'Queens County',
 lon:-63.128967886872275,lat:46.29390271859836,heading:78.95,height:0,runway:'CYYG10',
 note:'Start on the simulator’s eastbound crosswind strip. Compatible Standard scenery uses the 2020 survey for the large paired white blocks ahead. Virtual sightseeing only.',
};

/** Original metric ranges of the two stock marks; only their narrow receiver halos may be healed. */
export const CYYG10_GENERIC_BLOCKS=Object.freeze([27,94].map(c=>Object.freeze({
 begin:225,end:261,left:(c/128-.5)*45.72,right:((c+8)/128-.5)*45.72,
})));
export const CYYG10_BLOCK_HALO=Object.freeze({along:3,across:1.25});
const allBlockBounds=[...CYYG10_GENERIC_BLOCKS,...CYYG10_WHITE_BLOCKS];
/** Initial per-mesh admission; fragment support below follows the actual rotated rectangles, not this AABB. */
export function cyyg10BlocksIntersect(rows:readonly Strip[],x0:number,z0:number,x1:number,z1:number):boolean{
 if(!cyyg10Registration(rows)||![x0,z0,x1,z1].every(Number.isFinite)||x0>x1||z0>z1)return false;
 const r=rows[1];return allBlockBounds.some(b=>{const corners=[b.begin-3,b.end+3].flatMap(a=>[b.left-1.25,b.right+1.25].map(w=>[r.p.x+r.dx*a-r.dz*w,r.p.z+r.dz*a+r.dx*w]));
 return Math.min(...corners.map(v=>v[0]))<=x1&&Math.max(...corners.map(v=>v[0]))>=x0&&Math.min(...corners.map(v=>v[1]))<=z1&&Math.max(...corners.map(v=>v[1]))>=z0;});
}
export const CYYG10_SWATCH_TEXELS=Object.freeze({asphalt:[188,1812] as const,ink:[159,1812] as const});
/** Real source atlas is never edited. A sign-off inspects the old material's unfiltered colours. */
export function cyyg10PaintSwatches(read:(x:number,y:number)=>ArrayLike<number>,rows:readonly Strip[],width:number,height:number):boolean{
 if(width!==384||height!==2048||!cyyg10Registration(rows))return false;
 try{for(const [p,rgb]of [[CYYG10_SWATCH_TEXELS.asphalt,[65,69,70,255]],[CYYG10_SWATCH_TEXELS.ink,[214,215,201,255]]]as const){
  const a=read(p[0],height-1-p[1]);if(a.length!==4||rgb.some((c,j)=>a[j]!==c))return false;}return true;}catch{return false;}
}
const v=(b:{begin:number;end:number;left:number;right:number})=>'vec4('+[b.begin,b.left,b.end,b.right].map(x=>x.toFixed(9)).join(',')+')';
/** Bounded replacement over the unchanged road/texture. Larger pixel footprints revert to inherited stock mip appearance. */
export const cyyg10BlockGLSL=`
uniform float cyyg10BlockGain;
float c10Heal(vec2 p,vec4 r){
 vec2 d=max(r.xy-p,p-r.zw);
 return (1.-smoothstep(.85,3.,d.x))*(1.-smoothstep(.30,1.25,d.y));
}
float c10New(vec2 p,vec4 r,vec2 footprint){
 vec2 h=clamp(.5*footprint,vec2(.0125),vec2(2.50,.90));
 vec2 covered=max(vec2(0),min(p+h,r.zw)-max(p-h,r.xy));
 return (covered.x/(2.*h.x))*(covered.y/(2.*h.y));
}
vec3 cyyg10BoundedBlocks(vec3 paint,vec2 metric,vec2 derivatives,sampler2D oldAtlas){
 if(cyyg10BlockGain<=0.||metric.x<222.||metric.x>347.||abs(metric.y)>20.||
    !all(equal(textureSize(oldAtlas,0),ivec2(384,2048))))return paint;
 float heal=max(c10Heal(metric,${v(CYYG10_GENERIC_BLOCKS[0])}),c10Heal(metric,${v(CYYG10_GENERIC_BLOCKS[1])}));
 float ink=max(c10New(metric,${v(CYYG10_WHITE_BLOCKS[0])},derivatives),c10New(metric,${v(CYYG10_WHITE_BLOCKS[1])},derivatives));
 if(max(heal,ink)<=0.)return paint;
 float resolved=(1.-smoothstep(18.,36.,derivatives.x))*(1.-smoothstep(3.,8.,derivatives.y))*min(1.,cyyg10BlockGain);
 if(resolved<=0.)return paint;
 vec3 stockAsphalt=texelFetch(oldAtlas,ivec2(${CYYG10_SWATCH_TEXELS.asphalt.join(',')}),0).rgb;
 vec3 stockInk=texelFetch(oldAtlas,ivec2(${CYYG10_SWATCH_TEXELS.ink.join(',')}),0).rgb;
 if(dot(stockInk-stockAsphalt,stockInk-stockAsphalt)<.12)return paint;
 return mix(mix(paint,stockAsphalt,heal*resolved),stockInk,ink*resolved);
}`;

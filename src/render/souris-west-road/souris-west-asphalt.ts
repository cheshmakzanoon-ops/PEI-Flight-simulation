type UV=readonly [number,number];
type Span=Readonly<{id:number;rows:UV;axis:UV;length:number}>;
type Pin=Readonly<{orig:UV;rows:number;roads:readonly Span[];excluded:readonly UV[]}>;
const fixed=(x:number)=>x.toFixed(8);
const point=(a:UV)=>'vec2('+a.map(fixed).join(',')+')';
const once=(x:string,k:string,b:string)=>x.split(k).length===2?x.replace(k,()=>b):undefined;
const approved=[[12840,2604,2634],[12823,2208,2238]] as const;
const keep=[[570,606],[2808,2820]] as const;
const valid=(s:UV,n:number)=>s.every(Number.isSafeInteger)&&s[0]>=0&&s[1]<=n&&s[1]>s[0]&&s[0]%3===0&&s[1]%3===0;
export function westRoadShader(v:string,f:string,p:Pin){
 if(p.rows!==8424||p.roads.length!==approved.length||p.excluded.length!==keep.length||
    p.excluded.some((x,i)=>x[0]!==keep[i][0]||x[1]!==keep[i][1])||!p.orig.every(Number.isFinite)||v.includes('swRSpan')||f.includes('swRSpan')||
    v.includes('attribute float crossingSlot;')||f.includes('vCrossingStyle')||
    !f.includes('float roadNoise(vec2 p){')||!f.includes('roadPaveAmount=roadPaveBlend*paveClass')||
    p.roads.some((s,i)=>s.id!==approved[i][0]||s.rows[0]!==approved[i][1]||s.rows[1]!==approved[i][2]||!valid(s.rows,p.rows)||!s.axis.every(Number.isFinite)||Math.abs(Math.hypot(...s.axis)-1)>1e-6||
      !Number.isFinite(s.length)||s.length<85||s.length>145||
      p.excluded.some(x=>x[0]<s.rows[1]&&x[1]>s.rows[0])||
      i>0&&p.roads[0].rows[0]<s.rows[1]&&p.roads[0].rows[1]>s.rows[0]))return;
 const select=p.roads.map(({rows:[a,b]},i)=>'(gl_VertexID>='+a+'&&gl_VertexID<'+b+')?'+(i+1)+':').join('')+'0';
 const a=once(v,'#include <common>','#include <common>\nflat out int swRSpan;');
 const vertex=a&&once(a,'#include <begin_vertex>','#include <begin_vertex>\nswRSpan='+select+';');
 const deck=`
 flat in int swRSpan;
 uniform float sourisWestAsphaltGain;
 float roadNoise(vec2 p);
 vec3 westWear(vec3 c,vec2 uv,float a,float edgePx,float mpp,float originalDetail){
  vec2 q=uv-${point(p.orig)};
  float farEnd=swRSpan==1?${fixed(p.roads[0].length)}:${fixed(p.roads[1].length)};
  vec2 axis=swRSpan==1?${point(p.roads[0].axis)}:${point(p.roads[1].axis)};
  float s=dot(q,axis);
  float ramp=(1.-smoothstep(farEnd-17.,farEnd-2.,s))*(1.-smoothstep(4.2,9.,mpp));
  ramp*=clamp(sourisWestAsphaltGain,0.,1.)*(1.-.80*clamp(originalDetail,0.,1.));
  if(ramp<=0.)return c;
  vec2 dr=vec2(roadNoise(q*.045+vec2(8.12,23.)),roadNoise(q*.051+vec2(-19.4,7.73)))-.5;
  vec2 p=mat2(.955,-.296,.296,.955)*(q+dr*6.7);
  float mass=(roadNoise(p*.083+vec2(11.1,8.2))-.5);
  float season=(roadNoise(p*.173+vec2(-33.7,7.4))-.5)*(1.-smoothstep(1.42,5.4,mpp));
  float wear=smoothstep(.17,.82,roadNoise(p*.115+vec2(20.6,-5.2)));
  float dusk=smoothstep(.71,.977,abs(a)+.15*mass)*(1.-smoothstep(.11,.61,edgePx));
  float shoulder=dusk*smoothstep(.46,.87,roadNoise(p*.216+vec2(-1.3,4.5)));
  vec3 col=c*mix(vec3(.96,.966,.978),vec3(1.025,1.024,1.030),wear)*(.995+.268*mass+.106*season);
  // Real paved faces are less orange than the stock dusty strip, without
  // making a new paint line or extending the irregular original shoulder.
  float lightness=dot(col,vec3(.2126,.7152,.0722));
  float wheelCore=1.-smoothstep(.55,.96,abs(a));
  float bareCore=(.31+.18*wheelCore)*(1.-.66*shoulder);
  col=mix(col,lightness*vec3(.988,1.004,1.042),bareCore);
  col=mix(col,col*vec3(1.084,1.027,.928),.45*shoulder);
  return mix(c,col,ramp);
 }
 `;
 const b=once(f,'#include <common>','#include <common>'+deck);
 const frag=b&&once(b,'#include <roughnessmap_fragment>',
  `if(swRSpan>0&&abs(vRoadSurface.y-64./127.)<.0015)
    diffuseColor.rgb=westWear(diffuseColor.rgb,vRoadWorld,vRoadSurface.x,edgePx,px,roadPaveAmount);
    #include <roughnessmap_fragment>`);
 return vertex&&frag?{vertex,fragment:frag}:undefined;
}

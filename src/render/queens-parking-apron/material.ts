/** Exact detach-reviewed Park role 4 material only. No other mapped lot
 * can enter the added lighting branch. Original alpha/depth path is unchanged. */
export const APRON_ROLE='queensSurfaceRoleInput';
export const APRON_GAIN='queensSurfaceGain';
const has=(s:string,key:string)=>s.split(key).length===2;
const common='#include <common>',main='void main(){',diffuse='c*=.63+.40*lambert;';
const field=`
float qh(vec2 v){
 vec3 h=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);
}
float qn(vec2 v){
 vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(qh(i),qh(i+vec2(1,0)),f.x),mix(qh(i+vec2(0,1)),qh(i+1.),f.x),f.y);
}
vec2 qLocal(vec2 world){return world-vec2(6000.,29575.);}
float qMips(float px,float a,float b){return 1.-smoothstep(a,b,px);}
float qAge(vec2 p,float px){
 // Broad mineral domains, broken and bent on two spatial scales. No repeated slab or track grid.
 vec2 warp=vec2(qn(p*.038+vec2(5.7,2.1)),qn(p*.048+vec2(7.34,-1.76)))-.5;
 vec2 uv=mat2(.871,-.491,.491,.871)*(p+warp*9.2);
 float large=(qn(uv*vec2(.089,.147))-.5)*qMips(px,1.3,5.7);
 float patches=(qn(uv*vec2(.206,.289)+vec2(4.7,-1.9))-.5)*qMips(px,.56,2.65);
 return large*.62+patches*.38;
}
float qScattered(vec2 p,float px){
 return (qn(p*.49+vec2(3.4,9.3))-.5)*qMips(px,.24,1.45);
}
vec3 qFinishPark(vec3 stock,vec2 world,float edge,float px,int role,float gain){
 vec2 p=qLocal(world);
 bool quartz=role==5;
 float age=qAge(p+vec2(25.55,33.7),px),scatter=qScattered(p+vec2(13.1,4.7),px);
 float grain=(qn(p*(quartz?21.2:36.))-.5)*qMips(px,quartz?.045:.018,quartz?.151:.082);
 // Dense versus loose aggregate fields are metre-scale areas. The actual
 // smaller grains vanish at derivatives where they'd otherwise look like confetti.
 vec2 warp=vec2(qn(p*.066-11.),qn(p*.047+6.3))-.5;
 vec2 block=p+warp*4.9;
 float coarse=qn(block*vec2(.217,.255)+vec2(7.7,-19.2));
 float domains=(smoothstep(.18,.82,coarse)-.5)*qMips(px,.72,3.4);
 float compaction=(qn(block*.454+vec2(-5.9,11.3))-.5)*qMips(px,.39,1.78);
 vec3 settled=quartz?vec3(.193,.144,.096):vec3(.069,.075,.084);
 vec3 exposed=quartz?vec3(.252,.198,.133):vec3(.104,.113,.122);
 float materialZone=clamp(.50+age*(quartz?1.45:1.95)+domains*(quartz?.98:.77),0.,1.);
 vec3 color=mix(settled,exposed,materialZone);
 color*=1.+compaction*(quartz?.28:.13)+scatter*.10+grain*(quartz?.29:.12);
 float rim=(1.-clamp(edge,0.,1.))*smoothstep(.23,.72,qn(p*.219-6.1));
 color=mix(color,quartz?vec3(.208,.147,.091):vec3(.114,.109,.097),rim*.22);
 // Let the original faint taped rim and outside grade stay itself.
 float envelope=.67+.33*smoothstep(.11,.89,edge);
 return mix(stock,color,gain*envelope*qMips(px,2.2,8.5));
}`;
export function composeQueensAsphalt(vertex:string,fragment:string){
 if(vertex.includes(APRON_ROLE)||fragment.includes(APRON_GAIN)||!has(vertex,common)||!has(fragment,common)||
  !has(vertex,main)||!has(fragment,diffuse)||!vertex.includes('attribute vec2 parkLayer;'))return;
 const v=vertex.replace(common,common+`
attribute float ${APRON_ROLE};
flat out int queensSurfaceRole;
`).replace(main,main+`
 queensSurfaceRole=int(${APRON_ROLE});
`);
 const f=fragment.replace(common,common+`
flat in int queensSurfaceRole;
uniform float ${APRON_GAIN};
`+field)
  .replace(diffuse,`
   if(queensSurfaceGain>0.&&queensSurfaceRole==4&&park.x<.5)
    c=qFinishPark(c,wp.xz,edge,f,queensSurfaceRole,queensSurfaceGain);
  `+diffuse);
 return {vertexShader:v,fragmentShader:f};
}

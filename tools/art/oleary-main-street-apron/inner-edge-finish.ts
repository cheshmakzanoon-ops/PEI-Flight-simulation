/** Independently testable inboard edge variant, exact old PKG1 outline only. */
import {INNER_EDGE_SEGMENTS} from './inner-edge-coordinates.ts';
import {composeApron} from './apron-finish.ts';

const insert='   vec3 peiMatteApron(vec3 c,vec2 point,float edge,float footprint){';
const replaceFinish='vec3 finish=peiMatteApron(c,p,edge,f);';
const vs=([x,z]:readonly [number,number])=>'vec2('+x.toFixed(8)+','+z.toFixed(8)+')';
const edgeExpr=INNER_EDGE_SEGMENTS.map(([a,b,n])=>'    if(dot(p-'+vs(a)+','+vs(n)+')<.35)return -1.;\n    dist2=min(dist2,peiInboardSegment(p,'+vs(a)+','+vs(b)+'));').join('\n');
const pre=`
   float peiInboardSegment(vec2 p,vec2 a,vec2 b){
    vec2 ab=b-a; vec2 along=p-a;
    vec2 d=along-ab*clamp(dot(along,ab)/dot(ab,ab),0.,1.);
    return dot(d,d);
   }
   float peiInboardMetres(vec2 p){
    p+=vec2(78336.,23040.);
    float dist2=1.e8;
${edgeExpr}
    return sqrt(dist2);
   }
   vec3 peiApronInboardRGB(vec3 c,vec2 w,float originalAlphaRole,float footprint){
    float d=peiInboardMetres(w);
    if(originalAlphaRole<.82 || d<.35 || d>2.2)return c;
    float fade=smoothstep(.35,.66,d)*(1.-smoothstep(1.33,2.2,d))*smoothstep(.82,.94,originalAlphaRole);
    vec2 loc=w+vec2(78733.,22970.);
    float mineral=parkNoise(loc*.133+vec2(8.2,19.3));
    float interruption=parkNoise(loc*.459+vec2(5.,17.3));
    float haze=1.-smoothstep(.28,1.8,footprint);
    vec3 soil=vec3(.012,.008,.003)+vec3(.013,.010,.006)*(mineral-.42);
    soil+=haze*(interruption-.52)*vec3(.011,.008,.004);
    return max(vec3(0.),c+fade*soil);
   }
`;
/** Never combine this with the surface study, and do not vary coverage/grade. */
export function composeApronInboard(vertex:string,fragment:string){
 const valid=composeApron(vertex,fragment);
 if(!valid||!valid.fragment.includes(insert)||!valid.fragment.includes(replaceFinish))return;
 return {vertex:valid.vertex,fragment:valid.fragment.replace(insert,pre+insert)
  .replace(replaceFinish,'vec3 finish=peiApronInboardRGB(c,p,park.y,f);')};
}

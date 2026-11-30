/**
 * Illustrative color study for one already-packed dry-asphalt lot.
 * Caller must separately authenticate the physical owner, precision and [0,102) span.
 * Do not treat this as curb, road-shoulder, stall, wheel-mark, condition or material survey.
 */
export const APRON = Object.freeze({
 id:'-77,-23',source:'362800487',first:0,after:102,tileVertices:651,
 decodedPack:'071f8b599e27afcda8a1924cb152135f342c47756de1667fea28c0fdbb294303',
 ownerRecipe:'118edbe6ff71532bc3b45cdf92ebd18c871a295d7ca08b00ab9a4c88db9e91b4'
});
const beforeMain='   void main(){';
const assign='    wp=p.xyz;wn=normal;park=parkLayer;';
const afterRim='    c=mix(c,vec3(.171,.128,.086),brown*.19);';
const helper=`
   // Original dry aging illustration in world metres. Neither A2C nor any
   // geometry/depth/transform uniform changes. Perimeter warmth uses the old
   // outline's interior fade as an art mask, not a curb or a lane marking.
   uniform float peiApronOxidationGain;
   varying float peiApronLotRole;
   vec3 peiMatteApron(vec3 c,vec2 point,float edge,float footprint){
    vec2 a=vec2(point.x+78291.,point.y+22948.);
    float mix0=parkNoise(a*.069+vec2(9.3,5.9));
    float mix1=parkNoise(a*.173+vec2(17.1,2.2));
    float broad=parkNoise(a*.038+vec2(29.,11.7));
    float age=clamp(.58*mix0+.27*mix1+.15*broad,0.,1.);
    float rim=(1.-smoothstep(.32,.94,edge))*(.55+.45*mix0);
    float mineral=parkNoise(a*.41+vec2(6.1,9.7));
    float micro=(1.-smoothstep(.14,1.55,footprint))*(mineral-.5);
    // Broken matte patches, intentionally no periodic pattern or straight edge.
    float repair=smoothstep(.55,.73,age)*(1.-.68*smoothstep(.25,.82,rim));
    vec3 d=vec3(.015,.012,.008)*(age-.38)-vec3(.021,.020,.018)*repair;
    d+=vec3(.026,.017,.009)*rim+vec3(.008,.007,.006)*micro;
    return max(vec3(0.),c+clamp(d,vec3(-.027),vec3(.027)));
   }
`;
function exactOnce(s:string,k:string){const i=s.indexOf(k);return i>=0&&s.indexOf(k,i+k.length)<0;}
/** Sign the stock strings outside this pure composer; leave the old source on any drift. */
export function composeApron(vertex:string,fragment:string){
 if(!vertex.includes('attribute vec2 parkLayer;')||!fragment.includes('float parkNoise(vec2 p)')||
  vertex.includes('peiApronLotRole')||fragment.includes('peiApronOxidationGain')||
  !exactOnce(vertex,beforeMain)||!exactOnce(vertex,assign)||!exactOnce(fragment,beforeMain)||
  !exactOnce(fragment,afterRim))return;
 return {
  vertex:vertex.replace(beforeMain,'   varying float peiApronLotRole;\n'+beforeMain)
   .replace(assign,assign+'\n    peiApronLotRole=gl_VertexID>=0 && gl_VertexID<102 ? 1. : 0.;'),
  fragment:fragment.replace(beforeMain,helper+beforeMain).replace(afterRim,afterRim+
   '\n    if(peiApronLotRole>.5 && peiApronOxidationGain>0. && park.x<.5){'+
   '\n     vec3 finish=peiMatteApron(c,p,edge,f); c=mix(c,finish,clamp(peiApronOxidationGain,0.,1.));\n    }')
 };
}

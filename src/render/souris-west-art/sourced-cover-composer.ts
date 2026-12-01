export type RoofLocalPlane = readonly [localX:number, localZ:number, elevation:number, xGrade:number, zGrade:number];

const token = (s:string,key:string,out:string):string|undefined =>
  s.split(key).length===2?s.replace(key,()=>out):undefined;

/** Temporary editor preview: change the stock occupant of the same old source rows.
 *  No logo, wall use, door, retail suite, roof trim, or existing window claim. */
export function composeNeutralSourisCover(v:string,f:string,p:RoofLocalPlane, place:'baked-geometry'|'shader-owned'='baked-geometry') {
  if (p.length!==5 || !p.every(Number.isFinite) ||
      p[2]<20 || p[2]>21 || Math.hypot(p[3],p[4])>.03 ||
      v.includes('srNeutralCoverFace')||f.includes('srNeutralCoverFace')) return;
  const pair='varying vec3 tint,wp,normalW;varying float roof,facade;';
  const seat='gl_Position=projectionMatrix*viewMatrix*p;';
  const paint=' c*=.61+.51*k;';
  const s=p.map(x=>x.toFixed(9));
  const vo=token(v,pair,`${pair}\nflat out int srNeutralCoverFace;out highp vec2 srNeutralCoverParts;\n`);
  const fo=token(f,pair,`${pair}\nflat in int srNeutralCoverFace;in highp vec2 srNeutralCoverParts;\n`);
  if(!vo||!fo)return;
  const lower=place==='shader-owned'?`
  if(srNeutralCoverFace>0&&position.y==22.34981918334961){
    vec3 srMoved=vec3(position.x,srPlaneY,position.z);
    p=modelMatrix*vec4(srMoved,1.);
    wp=p.xyz;
    srLocalY=srPlaneY;
    if(srNeutralCoverFace==2)normalW=normalize(vec3(-${s[3]},1.,-${s[4]}));
  }`:'';
  const vertex=token(vo,seat,`
  srNeutralCoverFace=gl_VertexID>=25401&&gl_VertexID<25485?(gl_VertexID<25461?1:2):0;
  vec2 srNear=position.xz-vec2(${s[0]},${s[1]});
  float srPlaneY=${s[2]}+dot(srNear,vec2(${s[3]},${s[4]}));
  float srLocalY=position.y;${lower}
  srNeutralCoverParts=vec2(srPlaneY-srLocalY,dot(srNear,vec2(-normal.z,normal.x)));
  ${seat}`);
  const fragment=token(fo,paint,`
  if(srNeutralCoverFace==1){
    float srFall=srNeutralCoverParts.x;
    float srU=srNeutralCoverParts.y;
    float srAF=clamp(fwidth(srU),.012,1.7);
    float srVF=clamp(fwidth(srFall),.018,.95);
    float srRim=1.-smoothstep(.11,.25+srVF,max(0.,srFall));
    float srBelow=smoothstep(3.65-srVF,4.9+srVF,srFall);
    float srSeam=(1.-smoothstep(.018,.08+srAF,abs(fract(srU/3.25+.5)-.5)*3.25))
                *(1.-smoothstep(.30,1.25,srAF));
    float srHighWash=.975+.027*sin(srU*.128+srFall*.25)+.018*sin(srU*.37-srFall*.71);
    float srRunOff=1.-.055*smoothstep(.25,.75,.5+.5*sin(srU*.8))*
                     exp(-max(0.,srFall)*.88);
    vec3 srWall=mix(vec3(.293,.295,.276),vec3(.217,.224,.223),.69*srBelow);
    c=mix(srWall*srHighWash*srRunOff*(1.-.055*srSeam),vec3(.165,.187,.179),.51*srRim);
  }else if(srNeutralCoverFace==2){
    vec2 srScale=(wp.xz-vec2(72593.,16103.));
    float srGrain=sin(dot(srScale,vec2(.27,-.21)))+
                  .41*sin(dot(srScale,vec2(.47,.78))+1.4);
    c=mix(c,vec3(.105,.125,.132)*(1.+.034*srGrain),.57);
  }
  ${paint}`);
  if(!vertex||!fragment)return;
  return {vertex,fragment};
}

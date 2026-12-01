/** Original detached look development. Only the signed style-0 /31 array
 * span; no new geometry, texture, marking, wet specular, or receiver data. */
export const K31 = {wholeRows:23268,from:9588,to:10875,way:'way/1573499849',
 shaderSha:'142f017a05b71c21b536940cb2e03b6527a7dac347292c1a9cbd4cfd35ee4195',
 protected35:[17403,18309],
 M:[1,0,0,0,0,1,0,0,0,0,1,0,-45568,0,11776,1]} as const;
export const GAIN='summerK31Gain';
const exact=(s:string,k:string)=>s.split(k).length===2;
const main='void main(){',vary='varying vec2 park;',lighting='c*=.63+.40*lambert;';
const output='gl_FragColor=vec4(mix(c,vec3(.56,.68,.72),1.-exp(-d*.000021)),alpha);';
const role=`
    summerK31=(gl_VertexID>=${K31.from} && gl_VertexID<${K31.to} && parkLayer.x==0.)?1:0;
`;
const fn=`
float k31Mip(float px,float a,float b){return 1.-smoothstep(a,b,px);}
vec3 k31Matte(vec3 old,vec3 p,float rim,float f,float gain){
 // Worn binder and pale fine exposed aggregate. The metre-scale groups
 // are changes in binder/aggregate density, not individual giant grains.
 vec2 q=p.xz-vec2(-45452.,11992.);
 vec2 warp=vec2(parkNoise(q*.061+vec2(7.7,2.4)),parkNoise(q*.038+vec2(-2.7,11.3)))-.5;
 vec2 x=mat2(.952,.306,-.306,.952)*(q+warp*4.7);
 float body=(smoothstep(.12,.88,parkNoise(x*vec2(.097,.107)+vec2(-5.61,3.16)))-.5)*
     k31Mip(f,1.18,6.2);
 float packedDensity=(parkNoise(x*vec2(.237,.293)+vec2(9.8,-4.65))-.5)*k31Mip(f,.38,2.57);
 float grit=(parkNoise(q*58.+vec2(4.17,-11.7))-.5)*k31Mip(f,.014,.061);
 float dust=(parkNoise(q*135.+vec2(6.4,14.35))-.5)*k31Mip(f,.007,.032);
 // Widened y changes are not inferred water/drainage. Quiet relative grade
 // tone is narrower than the original stock-lighting and material-family shifts.
 float grade=(clamp((p.y-5.43)/1.08,0.,1.)-.55)*k31Mip(f,1.43,8.1);
 float wear=.238*body+.248*packedDensity+.039*grade+.112*grit+.049*dust;
 vec3 mineral=vec3(.010,.007,.002)*(body+.52*packedDensity);
 float bodyMask=smoothstep(.58,.985,rim)*k31Mip(f,2.45,7.4);
 // Small patches of interior-edge exposed fines in some old rim domains,
 // not a full perimeter stripe. Existing coverage is never recalculated.
 float dustAtEdge=smoothstep(.55,.81,rim)*(1.-smoothstep(.83,.984,rim))*
                  smoothstep(.038,.34,body+.35*packedDensity);
 vec3 delta=clamp(old*wear+mineral+vec3(.0006,.0008,.001)+vec3(.0029,.0024,.0017)*dustAtEdge,
                   vec3(-.0107),vec3(.0140));
 return old+gain*bodyMask*delta;
}`;
export function draftK31(v:string,f:string){
 if(!exact(v,main)||!exact(v,vary)||!exact(f,main)||!exact(f,vary)||!exact(f,lighting)||!exact(f,output)||
 !v.includes('attribute vec2 parkLayer;')||!f.includes('float parkNoise(vec2 p){')||
 v.includes('summerK31')||f.includes('summerK31')||f.includes('float shade=buildingShade')) return;
 return {vertexShader:v.replace(vary,vary+'\n   flat out int summerK31;').replace(main,main+role),
 fragmentShader:f.replace(vary,vary+'\n   flat in int summerK31;\n   uniform float '+GAIN+';')
 .replace(main,fn+'\n'+main).replace(lighting,`
    if(summerK31==1&&${GAIN}>0.)c=k31Matte(c,wp,edge,f,${GAIN});
    `+lighting)};
}
export async function auditedK31(v:string,f:string){
 const sum=await globalThis.crypto?.subtle?.digest('SHA-256',new TextEncoder().encode(v+'\0'+f));
 if(!sum||[...new Uint8Array(sum)].map(x=>x.toString(16).padStart(2,'0')).join('')!==K31.shaderSha)return;
 return draftK31(v,f);
}

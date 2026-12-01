/** Detached color-only revision for the two signed Queens Harbour road spans.
 * Geometry, coverage, BRDF maps and existing road markings stay stock. */
export const QUIET_ROAD_ATTRIBUTE='queensQuietAsphaltOwner';
export const QUIET_ROAD_GAIN='queensQuietAsphaltGain';
export const QUIET_ROAD_SPANS=[[21750,21786,1],[25380,25422,2]]as const;
export const QUIET_ROAD_ROWS=37260;
export const QUIET_ROAD_MATRIX=[1,0,0,0,0,1,0,0,0,0,1,0,7500,0,27500,1]as const;
export const QUIET_ROAD_STOCK_HOOK='c5b47568debd9474aa73f322dcd5fe55d14a3c22e757f8cac2560747cdd9c8ca';
export const QUIET_ROAD_STOCK_KEY='pei-road-surface-v3-pavement-victoria|mapped-aggregate-b1|mapped-crossings-v1';
export const QUIET_ROAD_ROLE_SHA='a05c8c8efb888a9016ec29b695d8ea1e0a69481d5bf06b202727105183d47949';
export const ROAD_JUNCTION=[5999.764282728154,29575.517943559382]as const;
export const ROAD_TERMINALS=[[6115.675798425388,29469.91491399284],[6121.04917994786,29704.464800713748]]as const;
const AXES=ROAD_TERMINALS.map(e=>{
 const q=[ROAD_JUNCTION[0]-e[0],ROAD_JUNCTION[1]-e[1]],n=Math.hypot(...q);
 return [q[0]/n,q[1]/n]as const;
});
export type QuietRoadLook='mineral'|'clay-dust'|'graphite';
type ShaderText={vertexShader:string;fragmentShader:string};
const uniques=(s:string,m:string)=>s.split(m).length===2;
const glVector=(v:readonly number[])=>'vec2('+v.map(t=>t.toFixed(7)).join(',')+')';
export function quietRoadRoles(rows:number=QUIET_ROAD_ROWS):Uint8Array|undefined {
 if(rows!==QUIET_ROAD_ROWS)return;
 const out=new Uint8Array(rows);
 for(const [a,b,v]of QUIET_ROAD_SPANS)out.fill(v,a,b);
 return out;
}
export function quietRoadFade(road:number,[x,z]:readonly [number,number],mpp:number){
 if((road!==1&&road!==2)||![x,z,mpp].every(Number.isFinite)||mpp<0)return 0;
 const [a,b]=ROAD_TERMINALS[road-1];
 const smooth=(x:number,l:number,h:number)=>{const t=Math.min(1,Math.max(0,(x-l)/(h-l)));return t*t*(3-2*t);};
 const [u,v]=AXES[road-1];
 return smooth((x-a)*u+(z-b)*v,3.25,17.5)*(1-smooth(mpp,4,8.5));
}
const lookBook={
 mineral:{mid:.994,broad:.244,fine:.038,mix:.46,rgb:'.982,1.003,1.025',stain:.096},
 'clay-dust':{mid:.994,broad:.331,fine:.058,mix:.42,rgb:'.970,.997,1.036',stain:.144},
 graphite:{mid:.977,broad:.306,fine:.067,mix:.44,rgb:'.963,1.011,1.087',stain:.166},
}as const;
export const quietAsphaltGLSL=(look:QuietRoadLook)=>`
uniform float ${QUIET_ROAD_GAIN};
flat in int qaRole;
float roadSheenAA(float p,float a,float b){return 1.-smoothstep(a,b,p);}
vec2 qaEnd(int id){return id==1?${glVector(ROAD_TERMINALS[0])}:${glVector(ROAD_TERMINALS[1])};}
vec2 qaAxis(int id){return id==1?${glVector(AXES[0])}:${glVector(AXES[1])};}
vec3 quietRoadAsphalt(vec3 stock,vec3 donor,vec2 wz,float across,float rampPx,float px,float detail,int id){
 vec2 o=wz-${glVector(ROAD_JUNCTION)};
 float soak=smoothstep(3.25,17.5,dot(wz-qaEnd(id),qaAxis(id)))*roadSheenAA(px,4.,8.5)*clamp(${QUIET_ROAD_GAIN},0.,1.);
 if(soak<=0.)return stock;
 // One old-wearing-course field in world metres. It doesn't rotate at
 // either centerline and therefore does not make transverse slabs.
 vec2 warp=vec2(roadNoise(o*.036+vec2(31.2,17.8)),roadNoise(o*.042+vec2(-7.2,41.8)))-.5;
 vec2 a=mat2(.945,-.327,.327,.945)*(o+warp*15.2);
 float broad=(roadNoise(a*.061+vec2(5.3,-18.76))-.5)*roadSheenAA(px,2.3,7.2);
 float fine=(roadNoise(a*.154+vec2(-19.2,27.7))-.5)*roadSheenAA(px,.82,3.65);
 float grain=0.;
 if(px<.105)grain=(roadNoise(o*46.0+vec2(2.5,-8.3))-.5)*roadSheenAA(px,.019,.105);
 // Fine mineral glints fade before aliasing. At flight height what
 // remains is slow binder weather, not physically oversized chips.
 float closeDamp=1.-.78*clamp(detail,0.,1.);
 float body=${lookBook[look].mid.toFixed(3)}+${lookBook[look].broad.toFixed(3)}*broad+${lookBook[look].fine.toFixed(3)}*fine+.078*grain;
 vec3 base=mix(stock,donor,${lookBook[look].mix.toFixed(3)}*closeDamp);
 vec3 tone=base*vec3(${lookBook[look].rgb})*body;
 // Inboard dust only around broken older edges. Nothing expands the
 // mesh border or adds shoulder, curb, lane, repair or striping geometry.
 float dustField=roadNoise(a*.083+vec2(38.,11.));
 float rim=smoothstep(.59,.94,abs(across)+(dustField-.5)*.19);
 float lift=roadSheenAA(rampPx,.15,.72)*smoothstep(.36,.79,dustField);
 float join=smoothstep(2.5,13.,length(o));
 float stain=rim*lift*join*${lookBook[look].stain.toFixed(3)};
 tone=mix(tone,tone*vec3(1.119,1.055,.956),stain);
 return mix(stock,tone,soak*closeDamp);
}
`;
export function composeQuietRoadFinish(stock:ShaderText,look:QuietRoadLook='graphite'):ShaderText|undefined{
 if(look!=='mineral'&&look!=='clay-dust'&&look!=='graphite')return;
 const {vertexShader:v,fragmentShader:f}=stock;
 if(v.includes('qaRole')||f.includes('qaRole')||v.includes(QUIET_ROAD_ATTRIBUTE)||f.includes(QUIET_ROAD_GAIN)||
    !uniques(v,'#include <common>')||!uniques(f,'#include <common>')||!uniques(v,'#include <begin_vertex>')||
    !uniques(f,'#include <roughnessmap_fragment>')||!uniques(f,'float roadNoise(vec2 p){')||
    !v.includes('attribute vec2 roadSurface;')||!v.includes('attribute float crossingSlot;')||
    !f.includes('flat in vec2 vCrossingStyle;')||!f.includes('vec3 roadPaveBasis=diffuseColor.rgb;')||
    !f.includes('float roadPaveAmount=roadPaveBlend*paveClass')||
    !f.includes('float px=length(fwidth(vRoadWorld));')||!f.includes('float edgePx=fwidth(vRoadSurface.x);'))return;
 // roadNoise already exists; put the new helper after its definition,
 // using a declaration at the stable common include surgical point.
 const marker='#include <roughnessmap_fragment>';
 const hook=`
   if(${QUIET_ROAD_GAIN}>0.&&(qaRole==1||qaRole==2)&&
      abs(vRoadSurface.y-64./127.)<.0015&&vCrossingStyle.y<.5){
    diffuseColor.rgb=quietRoadAsphalt(diffuseColor.rgb,roadPaveBasis,vRoadWorld,
      vRoadSurface.x,edgePx,px,roadPaveAmount,qaRole);
   }
 `;
 return {vertexShader:v.replace('#include <common>','#include <common>\nattribute float '+QUIET_ROAD_ATTRIBUTE+';\nflat out int qaRole;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nqaRole=int('+QUIET_ROAD_ATTRIBUTE+');'),
  fragmentShader:f.replace('#include <common>','#include <common>\nfloat roadNoise(vec2 p);\n'+quietAsphaltGLSL(look))
   .replace(marker,hook+'\n'+marker)};
}

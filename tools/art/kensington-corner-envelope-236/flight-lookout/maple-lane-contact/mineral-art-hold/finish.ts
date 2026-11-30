/** Optional optical recipe, not a material loan or scope grant. The most
 * substantial effect is the actually recut render-only physical roadbed. */
const main=' void main(){';
const bound='p=w.xyz;vuv=uv;gl_Position=projectionMatrix*viewMatrix*w;';
const tex=' col=stationGround(col,p.xz,coast);';
const end='gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);';
export const MAPLE_LINKED_OLD=Object.freeze({
 V:'82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48',
 F:'30d61f34a5807c0eacbfcb74333317438ca3a6d45f0ac4b1a2df260cc9947046'
});
export const mapleFragment=`
 if(mapleGroundGain>0.&&abs(mapleRoadbed.w)>.5&&mapleRoadbed.z>0.&&coast>=253.9){
  float mpPixel=max(length(terrainDx.xz),length(terrainDy.xz));
  float s=mapleRoadbed.x,u=clamp(mapleRoadbed.y,0.,1.0);
  float blend=clamp(mapleGroundGain,0.,1.)*(1.-smoothstep(.43,1.47,mpPixel))*(1.-smoothstep(155.,240.,d));
  blend*=smoothstep(0.,.15,mapleRoadbed.z)*(1.-smoothstep(.72,1.,u));
  if(blend>0.){
   // Irregular compacted mineral edge, and a broader variable earth/
   // green-brown toe, not an opaque new road lane or painted stripe.
   // Stable metres in the fixed chord chart; u still describes only
   // coverage across a variable-width silhouette, not texture period.
   float transverse=dot(p.xz-vec2(-33777.84387575147,6559.6155523169155),vec2(.2981346264401318,.9545238312988331));
   vec2 local=vec2(s,transverse);
   // Albedo endmembers are genuinely mineral, not tinted stock turf.
   // Calibrated against the host's linear reflectance through the same
   // illumination and exposure, dark fines and dry stone stay low chroma.
   float macro=noise(vec2(local.x*.17+local.y*.19,local.y*.36)+vec2(8.1,-3.4));
   float coverClumps=noise(local*vec2(.39,.72)+vec2(-5.1,7.4));
   float resolvedChip=.5+(noise(local*vec2(1.17,1.75)+vec2(2.8,-1.1))-.5)
    *(1.-smoothstep(.17,.66,mpPixel));
   float resolvedFines=(noise(local*vec2(3.8,4.4))-.5)*(1.-smoothstep(.085,.29,mpPixel));
   float salt=clamp(.35+.50*resolvedChip+.17*resolvedFines+.25*(macro-.5),0.,1.);
   vec3 fines=vec3(.091,.089,.084);
   vec3 stone=vec3(.154,.151,.142);
   vec3 dampStone=vec3(.072,.074,.071);
   vec3 bed=mix(fines,stone,salt);
   float damp=(1.-smoothstep(.03,.23+.06*macro,u))*
    smoothstep(.35,.70,noise(vec2(s*.13,transverse*.73)+1.6));
   bed=mix(bed,dampStone,damp*.69);
   // Variable-width grass fingers are holes of old turf, not painted
   // green. The unchanged grass occupies outer patches, and at every
   // physical fade the material can become literally the old color.
   float line=.36+.24*macro+.11*coverClumps;
   float softness=clamp(mpPixel*.095,.038,.11);
   float toe=smoothstep(line-.15,line+.12,u);
   float fingers=smoothstep(.38,.74,coverClumps)*toe;
   float stony=(1.-smoothstep(line-softness,line+.15+softness,u))*(1.-.91*fingers);
   float opacity=stony*(.67+.24*smoothstep(.16,.81,macro))*blend;
   col=mix(col,bed,opacity);
  }
 }
`;
function inject(s:string,k:string,added:string,before=false){
 const i=s.indexOf(k);
 if(i<0||i!==s.lastIndexOf(k))return;
 const j=i+(before?0:k.length);
 return s.slice(0,j)+'\n'+added+'\n'+s.slice(j);
}
export function mapleGroundFinish(V:string,F:string){
 if((V+F).includes('mapleRoadbed')||!F.includes(end)||!F.includes('vec3 terrainDx=dFdx(p),terrainDy=dFdy(p);')||
    /SURVEY_LIGHT\s+1|\bkvGain\b|\bksShoulder\b|\bkgLotGain\b/.test(V+F))return;
 const a=inject(V,main,'attribute vec4 mapleRoadbedChart;varying vec4 mapleRoadbed;',true);
 const b=inject(F,main,'varying vec4 mapleRoadbed;uniform float mapleGroundGain;',true);
 if(!a||!b)return;
 const vertexShader=inject(a,bound,'mapleRoadbed=mapleRoadbedChart;'),fragmentShader=inject(b,tex,mapleFragment);
 if(vertexShader&&fragmentShader)return {vertexShader,fragmentShader};
}

/** Bind expanded WebGL source as a separate cold check. Not a live
 * draw/VAO/uniform/coverage grant, and never accepts a merely similar shader. */
export async function exactMapleGroundSources(V:string,F:string) {
 const digest=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),a=>a.toString(16).padStart(2,'0')).join('');
 if(typeof V!=='string'||typeof F!=='string'||V.length>50000||F.length>50000||!globalThis.crypto?.subtle)return;
 const [v,f]=await Promise.all([digest(V),digest(F)]);
 if(v!==MAPLE_LINKED_OLD.V||f!==MAPLE_LINKED_OLD.F)return;
 return mapleGroundFinish(V,F);
}

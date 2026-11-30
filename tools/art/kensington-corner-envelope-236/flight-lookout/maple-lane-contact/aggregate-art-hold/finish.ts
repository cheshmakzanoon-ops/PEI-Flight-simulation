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
   // Granular mineral shoulders, not another road marking: wider
   // weathered patches track the actual asymmetric toe in world metres.
   // Each detail band becomes its exact average before single-pixel scale.
   float broad=noise(local*vec2(.201,.51)+vec2(4.7,-.75));
   float pebbleBase=(noise(vec2(local.x*.71+local.y*.22,local.y*1.23)+vec2(-2.3,7.1))-.5)*
       (1.-smoothstep(.195,.70,mpPixel));
   float chip=(noise(local*vec2(2.25,2.9)+vec2(0.1,19.1))-.5)*
       (1.-smoothstep(.13,.43,mpPixel));
   float fines=(noise(local*vec2(6.6,9.25))-.5)*(1.-smoothstep(.07,.22,mpPixel));
   float sweep=smoothstep(.28,.71,broad+pebbleBase*.32);
   float crumb=clamp(.48+.30*broad+.40*pebbleBase+.31*chip+.12*fines,0.,1.);
   float edgeWet=(1.-smoothstep(.08,.27+.12*broad,u))*smoothstep(.32,.65,1.-broad+.24*pebbleBase);
   float face=1.-smoothstep(.39+.10*broad,.74+.14*broad,u);
   float trail=smoothstep(.33,.64,u)*(1.-smoothstep(.64+.07*broad,.97,u));
   vec3 damp=col*vec3(.68,.635,.565);
   vec3 stone=col*vec3(1.29,1.17,.96)+vec3(.031,.028,.018);
   vec3 redSoil=col*vec3(1.26,1.0,.75)+vec3(.026,.013,.005);
   vec3 cover=col*vec3(.94,1.10,.91);
   vec3 gravel=mix(damp,stone,crumb);
   gravel=mix(gravel,redSoil,sweep*.56);
   gravel=mix(gravel,damp,.46*edgeWet);
   vec3 modeled=mix(col,cover,.69*trail);
   modeled=mix(modeled,gravel,face*.91);
   col=mix(col,modeled,blend*.93);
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

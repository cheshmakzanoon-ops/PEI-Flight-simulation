/** Original conservative terrain-contact shading, not ground geometry. */
export type Pair=readonly [number,number];
export type Triple=readonly [number,number,number];
export type GroundRig=Readonly<{id:number;ring:readonly Pair[];reach:number;top:number; bounds:readonly [number,number,number,number]}>;
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(x,b));
export const mix=(a:number,b:number,q:number)=>a+(b-a)*q;
export const ease=(a:number,b:number,p:number)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t);};
const sub=(a:Pair,b:Pair):Pair=>[a[0]-b[0],a[1]-b[1]];
const mul=(a:Pair,b:Pair)=>a[0]*b[0]+a[1]*b[1];
const det=(a:Pair,b:Pair)=>a[0]*b[1]-a[1]*b[0];
const frac=(n:number)=>n-Math.floor(n);
export const texture=(x:number,z:number,s=0)=>{
 const ax=Math.floor(x),az=Math.floor(z),a=ease(0,1,frac(x)),b=ease(0,1,frac(z));
 const p=(x:number,z:number)=>frac(Math.sin(x*127.1+z*311.7+s*5.211)*41428.5353);
 return mix(mix(p(ax,az),p(ax+1,az),a),mix(p(ax,az+1),p(ax+1,az+1),a),b);
};
export function inside(p:Pair,ring:readonly Pair[]){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [x,z]=ring[i],[u,v]=ring[j];
  if((z>p[1])!==(v>p[1])&&p[0]<(u-x)*(p[1]-z)/(v-z)+x)hit=!hit;
 }
 return hit;
}
export function segDist(p:Pair,a:Pair,b:Pair){
 const s=sub(b,a),q=sub(p,a),t=clamp(mul(s,q)/(mul(s,s)||1));
 return Math.hypot(q[0]-s[0]*t,q[1]-s[1]*t);
}
export const edgeDist=(p:Pair,ring:readonly Pair[])=>Math.min(...ring.map((v,i)=>segDist(p,v,ring[(i+1)%ring.length])));
const raySegment=(x:Pair,dir:Pair,a:Pair,b:Pair)=>{
 const e=sub(b,a),q=sub(a,x),k=det(dir,e);
 if(Math.abs(k)<1e-9)return Infinity;
 const along=det(q,e)/k,across=det(q,dir)/k;
 return along>.002&&across>=0&&across<=1?along:Infinity;
};
const sun:Triple=[-.60,.74,-.31];
const rays=[[-.60,-.31],[-.50,-.31],[-.70,-.31],[-.60,-.21],[-.60,-.41]] as const;
export function localGroundContact(p:Pair,y:number,models:readonly GroundRig[],dryMeters:number){
 if(dryMeters<38)return {shade:0,mix:0,src:0,soft:0};
 let response={shade:0,mix:0,src:0,soft:0};
 for(const o of models){
  const [a,b,c,d]=o.bounds,w=o.reach;
  if(p[0]<a-w||p[0]>c+w||p[1]<b-w||p[1]>d+w||inside(p,o.ring)) continue;
  const dist=edgeDist(p,o.ring);
  if(dist>=w)continue;
  const faded=1-ease(w*.61,w,dist);
  const horizon=Math.max(0,(o.top-y)/sun[1]);
  const projected=rays.reduce((n,q)=>{
   const nearest=Math.min(...o.ring.map((v,i)=>raySegment(p,q,v,o.ring[(i+1)%o.ring.length])));
   return n+(nearest<Math.min(horizon,17)?1:0);
  },0)/rays.length;
  const sideTone=(1-ease(.08,.95,dist))*.13;
  const boundedSun=projected*faded*.21;
  const weakSubstrate=(1-ease(.06,w*.65,dist))*.15;
  const chip=(.67+.33*texture(p[0]*.76,p[1]*.81,19));
  const shade=sideTone+boundedSun;
  if(shade>response.shade)response={shade,mix:weakSubstrate*chip,src:o.id,soft:projected};
 }
 return response;
}

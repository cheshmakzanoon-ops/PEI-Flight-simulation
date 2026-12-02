/** Neutral treatment of one already-rendered NRN ribbon, not reconstructed
 * markings, material survey, wheel ruts, kerbs, or changed mesh/width. */
export const eastRun = Object.freeze({
 start:Object.freeze([-34295.22375376566,7086.519089310136] as const),
 end:Object.freeze([-34327.46404289994,6964.241897180751] as const),
 halfWidth:2.8, ordinal:3738, first:936, limit:966,
});
const px=(x:number)=>Math.max(0,Math.min(1,x));
const sm=(a:number,b:number,x:number)=>{const v=px((x-a)/(b-a));return v*v*(3-2*v);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const frac=(x:number)=>x-Math.floor(x);
const corner=(x:number,y:number)=>{
 let a=frac(x*.1031),b=frac(y*.1030),c=frac(x*.0973);
 const h=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=h;b+=h;c+=h;
 return frac((a+b)*c);
};
const noise=(x:number,y:number)=>{
 const i=Math.floor(x),j=Math.floor(y),a=sm(0,1,frac(x)),b=sm(0,1,frac(y));
 return lerp(lerp(corner(i,j),corner(i+1,j),a),lerp(corner(i,j+1),corner(i+1,j+1),a),b);
};
const [x0,z0]=eastRun.start,[x1,z1]=eastRun.end;
const length=Math.hypot(x1-x0,z1-z0),ax=(x1-x0)/length,az=(z1-z0)/length;
export const point=(u:number,v:number)=>[x0+ax*u-az*v,z0+az*u+ax*v]as const;
type RGB=readonly [number,number,number];
type Pixel=Readonly<{world:readonly[number,number];vertex:number;distanceM:number;acrossPxM:number;pixelM:number;
 base:RGB;roughness:number}>;
export type WearingCourse=Readonly<{mix:number;colour:RGB;roughness:number}>;
export function eastWearingCourse(p:Pixel):WearingCourse {
 const old={mix:0,colour:p.base,roughness:p.roughness}as const;
 const {vertex,world:[x,z],distanceM,acrossPxM,pixelM,base,roughness}=p;
 if(!Number.isInteger(vertex)||vertex<eastRun.first||vertex>=eastRun.limit||
   ![x,z,distanceM,acrossPxM,pixelM,roughness,...base].every(Number.isFinite)||distanceM<0||pixelM<0||acrossPxM<0||
   distanceM>=350||pixelM>=4.4)return old;
 const dx=x-x0,dz=z-z0,u=dx*ax+dz*az,v=dz*ax-dx*az;
 if(u<=0||u>=length||Math.abs(v)>eastRun.halfWidth+.025)return old;
 // Leave the shared endpoint/adjacent roads and unresolved oblique pixels alone.
 const reach=sm(2.0,9.2,u)*sm(2.0,9.2,length-u);
 const mix=reach*(1-sm(205,350,distanceM))*(1-sm(1.2,4.4,pixelM))*.88;
 if(mix===0)return old;
 const flow=(noise(u*.048+7.6,v*.29-4.1)-.5)*4.8;
 const vein=noise((u+flow)*.064, v*.31+11.);
 const age=sm(.18,.86, .62*vein+.38*noise(u*.108+17,v*.43+5));
 const stipple=(noise(u*.62,v*.86+12)-.5)*(1-sm(.21,1.35,pixelM));
 const fine=(noise(u*3.2+1.5,v*4.6)-.5)*(1-sm(.085,.38,pixelM));
 const weather=sm(1.70,2.61,Math.abs(v)+(vein-.5)*.36)*(1-sm(.38,1.30,acrossPxM));
 const fines=weather*(.13+.095*noise(u*.14-3,v*.42));
 const gray=.2126*base[0]+.7152*base[1]+.0722*base[2];
 const targets=[1.12,.995,.866];
 let colour=base.map((c,i)=>{
  const aged=c*(.795+.422*age)*(1+.15*stipple+.10*fine);
  return lerp(c,lerp(aged,.55*aged+.45*gray*targets[i],fines),mix);
 });
 return {mix,colour:colour as unknown as RGB,
  roughness:lerp(roughness,.863+.091*age+.021*weather,mix*.83)};
}

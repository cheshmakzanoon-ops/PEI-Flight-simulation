/** Exact named authored material ideal in local metres. No light, no raster, no color management simulation. */
import {BODY_LINEAR,TIP_LINEAR,PAINT as C} from './terminal-shader.ts';
import {modeledContactAt,terminalShoulder,clamp01,mix,smooth,type Derivatives,type Run} from './terminal-profile.ts';
const H=(x:number,y:number)=>{
 let v=Math.imul(x,0x8da6b343)^Math.imul(y,0xd8163841)^0xcb1ab31f;
 v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);
 return ((v^(v>>>16))>>>8)/16777216;
};
const noise=(x:number,y:number)=>{
 const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
 return mix(mix(H(i,j),H(i+1,j),u),mix(H(i,j+1),H(i+1,j+1),u),v)-.5;
};
function integral(d:number){
 const u=Math.min(1,Math.abs(d)),v=u*u;
 return Math.sign(d)*(u-v*u+.5*v*v);
}
export function seam(d:number,r:number){
 if(r<.001)return 1-smooth(0,C.radius,Math.abs(d));
 return clamp01((integral((d+r)/C.radius)-integral((d-r)/C.radius))*C.radius/(2*r));
}
export const jointCenter=(i:number)=>C.period*i+(H(i,17)-.5)*C.shift-C.phase;
export function joints(station:number,footprint:number){
 const k=Math.floor((station+C.phase)/C.period),w=1-smooth(...C.jointFoot,footprint);
 if(w===0)return 0;
 return w*[-1,0,1].reduce((s,j)=>s+(.58+.42*H(k+j,23))*seam(station-jointCenter(k+j),.5*footprint),0);
}
export type Triple=readonly[number,number,number];
export function idealPigment(run:Run,x:number,s:number,role:0|1,d:Derivatives,old:Triple,gain:0|1){
 const a=modeledContactAt(run,s);
 if(!a||!Number.isFinite(x)||Math.abs(x)>a.halfM+.000017||![0,1].includes(role)||
  ![0,1].includes(gain)||d.dx.length!==3||d.dy.length!==3||![...d.dx,...d.dy,...old].every(Number.isFinite))return;
 const band=(q:readonly number[],lo:readonly[number,number])=>{
  const grad=(i:number)=>Math.abs(q[i]*d.dx[0]+q[i+1]*d.dx[1])+Math.abs(q[i]*d.dy[0]+q[i+1]*d.dy[1]);
  const w=1-smooth(...lo,Math.max(grad(0),grad(3)));
  return [w===0?0:noise(q[0]*x+q[1]*s+q[2],q[3]*x+q[4]*s+q[5])*w,w] as const;
 };
 const [macro,macroWeight]=band(C.macro,C.macroFoot),[grain,grainWeight]=band(C.grain,C.grainFoot);
 const h=s+C.shear*x,g=Math.abs(d.dx[1]+C.shear*d.dx[0])+Math.abs(d.dy[1]+C.shear*d.dy[0]);
 const interior=1-smooth(...C.jointFade,Math.abs(x)/Math.max(a.halfM,.20));
 const body=smooth(.21,.89,a.core),joint=role===1?0:joints(h,g)*interior*body;
 const col=1+.255*macro+.077*grain-C.jointStrength*joint*(.9+.15*macro);
 const end=1+.215*macro+.063*grain;
 const pigment=gain===1?BODY_LINEAR.map((x,i)=>mix(TIP_LINEAR[i]*end,x*col,body)):old;
 return {pigment,macroWeight,grainWeight,joint,body,actualModel:a,
  side:terminalShoulder(role===1&&gain===1,a.liftM,d)};
}

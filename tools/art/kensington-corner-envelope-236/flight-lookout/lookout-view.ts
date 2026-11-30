export type Vec3=readonly [number,number,number];
export type LookoutSide='port'|'starboard';
type Position=Readonly<{x:number;y:number;z:number;heading:number}>;
type Inputs=Readonly<{airframe:Position;aspect:number;radius:number;side:LookoutSide;groundAt:(x:number,z:number)=>number}>;
const add=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mul=(a:Vec3,s:number):Vec3=>[a[0]*s,a[1]*s,a[2]*s];
const neg=(a:Vec3):Vec3=>mul(a,-1);
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
/** Optional stable wing-side eye. The airframe is still rendered normally;
 * a conservative root-centred sphere stays entirely behind the view plane.
 * No change to actual aircraft, height, physics, collision or world state. */
export function terrainLookout(a:Inputs){
 const s=a.side==='port'?-1:a.side==='starboard'?1:0,
  {x,y,z,heading}=a.airframe,c:Vec3=[x,y,z],radius=a.radius;
 if(!s||a.aspect<.2||a.aspect>8||!Number.isFinite(x+y+z+heading+radius+a.aspect)||radius<1||radius>40)return;
 const f:Vec3=[Math.sin(heading),0,-Math.cos(heading)],side:Vec3=[s*Math.cos(heading),0,s*Math.sin(heading)];
 const landscape=Math.max(1,1.05/a.aspect),margin=2.2,
   toward=add(add(mul(side,35),mul(f,25)),[0,-28,0]),unit=mul(toward,1/Math.hypot(...toward));
 let lateral=(radius+9)*Math.min(1.6,landscape),eye:Vec3|undefined,back=Infinity;
 for(let pass=0;pass<3;pass++){
  const p=add(add(c,mul(side,lateral)),add(mul(f,2.5),[0,5.1,0])),floor=a.groundAt(p[0],p[2]);
  if(!Number.isFinite(floor))return;
  eye=[p[0],Math.max(p[1],floor+.65),p[2]];
  back=dot(add(c,neg(eye)),unit)+radius;
  if(back<=-margin)break;
  lateral+=((back+margin)/dot(side,unit))+1.1;
  if(lateral>110)return;
 }
 if(!eye||back> -margin)return;
 return Object.freeze({eye,target:add(eye,toward),unit,airframeBackPlaneMargin:-back,side:a.side,lateral});
}

import * as T from 'three';
export type V=readonly [number,number,number];
export type Row=readonly [number,number,number,number,number,number,number];
export const sat=(x:number)=>Math.max(0,Math.min(1,x));
export function sm(a:number,b:number,v:number){const q=sat((v-a)/(b-a));return q*q*(3-2*q)}
const fract=(n:number)=>n-Math.floor(n);
export function sprig(x:number,y:number,needle:boolean,seed:number){
 let mask=0;
 for(let i=0;i<6;i++){
  const flip=2*(i%2)-1,q=fract(Math.sin(i*11.44+seed*91.3)*1237.32),cy=-.69+i*.258+(q-.5)*.093,w=(1-i*.086)*(.64+.35*q);
  const a=x-flip*(.195+.098*q)*w,b=y-cy,ang=flip*(.35+.41*q),t=Math.sin(ang),s=Math.cos(ang);
  const u=(a*s+b*t)/((needle?.429:.39)*w),v=(-a*t+b*s)/(needle?.105:.171+q*.054);
  const d=u*u+v*v+(needle?0:.015*Math.sin(u*21+v*13+seed*6)+.021*Math.sin(v*16-u*9));
  mask=Math.max(mask,1-sm(.69,1.10,d));
 }
 return Math.max(mask,1-sm(.77,1.12,((x-(seed-.5)*.13)/.16)**2+((y-.63)/.29)**2));
}
export function oldCard(r:Row,eye:T.Vector3,sun:T.Vector3){
 const [x,y,z,h,w]=r,stem=new T.Vector3(x,y,z),ray=eye.clone().sub(stem).add(new T.Vector3(0,-h*.5,0)).normalize(),
 right=new T.Vector3(ray.z+.00001,0,-ray.x).normalize(),up=ray.clone().cross(right).normalize(),tilt=sm(.19,.80,ray.y),
 center=stem.clone().add(new T.Vector3(0,h*(.47+.18*tilt),0)),depth=right.clone().cross(up).normalize(),portrait=(1-tilt)*h*1.04+tilt*w,
 exposure=new T.Vector3(right.dot(sun),up.dot(sun),ray.dot(sun));
 return {center,stem,right,up,depth,portrait,exposure,w};
}

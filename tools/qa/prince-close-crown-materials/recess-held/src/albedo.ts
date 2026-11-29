import * as T from 'three';
import {leafFragment} from '../upstream/stock-crown-program.ts';
import {sm,sat} from './physics.ts';
const base=.930,delta=.154;
export const subtractDirect=(r:number,shade:number)=>r-Math.max(0,r-base)*.82*sat(shade);
const ANCHOR='float response=.930+.154*smoothstep(-.27,.82,sunward);';
/** Same gameplay original material math. The detached CPU block never
 * mounts/generated a uniform or owner. A future same-RAF broker must supply
 * the authenticated geometry-derived opacity/sun-shadow fraction. */
export function oldResponseBlock(finiteAuthority:string){
 if(leafFragment.split(ANCHOR).length!==2||!/^[_a-z][_a-z0-9]*$/i.test(finiteAuthority))throw Error('Unknown arithmetic anchor');
 return leafFragment.replace(ANCHOR,ANCHOR+'\n response-=max(0.,response-.930)*.82*clamp('+finiteAuthority+',0.,1.);');
}
const l=(x:number)=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const g=(x:number)=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
const input=new T.Matrix3().set(.59719,.35458,.04823,.07600,.90834,.01566,.02840,.13383,.83777);
const output=new T.Matrix3().set(1.60475,-.53108,-.07367,-.10208,1.10813,-.00605,-.00327,-.07276,1.07602);
const A=input.clone().invert(),B=output.clone().invert();
const fit=(x:number)=>(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);
export function invACES(rgb:readonly number[]){
 if(rgb.some(k=>k<3||k>252))return;
 const x=new T.Vector3(...rgb.map(n=>l(n/255))).applyMatrix3(B);
 const im=x.toArray().map(t=>{
  // Positive root of the exact r187 channel fit quadratic.
  const a=1-.983729*t,b=.0245786-.4329510*t,c=-.000090537-.238081*t;
  const d=b*b-4*a*c;if(!(a>0&&d>0))return NaN;
  return (-b+Math.sqrt(d))/(2*a);
 });
 if(!im.every(Number.isFinite))return;
 const q=new T.Vector3(...im).applyMatrix3(A).multiplyScalar(.6);
 return q.toArray().every(i=>i>=0&&Number.isFinite(i))?q:undefined;
}
export function outACES(rgb:T.Vector3){
 const q=rgb.clone().multiplyScalar(1/.6).applyMatrix3(input);
 return new T.Vector3(...q.toArray().map(fit)).applyMatrix3(output).toArray().map(i=>Math.round(255*sat(g(sat(i)))));
}
export function diffuseratio(uvX:number,uvY:number,light:T.Vector3){
 const x=(Math.min(.996,Math.max(.004,uvX))-.5)*1.55,y=(Math.min(.996,Math.max(.004,uvY))-.5)*1.68,
  N=new T.Vector3(x,y,Math.sqrt(Math.max(.03,1-x*x-y*y))).normalize(),cos=Math.min(1,Math.max(-.45,N.dot(light))),
  r=base+delta*sm(-.27,.82,cos);
 return subtractDirect(r,1)/r;
}

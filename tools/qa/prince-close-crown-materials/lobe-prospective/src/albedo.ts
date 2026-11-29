import * as T from 'three';
import {sat} from './physics.ts';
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

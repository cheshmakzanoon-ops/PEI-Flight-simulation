/** Narrow initial close-camera eligibility, after actual geometry preflight.
 * Along/cross/basis describe a virtual Chase pose, not flying instructions. */
const P0=[1.2702701485640462, 0, 0, 0, 0, 2.00568970825902, 0, 0, 0, 0, -1.0000004571429617, -1, 0, 0, -0.16000003657143694, 0] .map(Math.fround);
const reference=[-34615.59787669478, 7068.9880122424765];
const alongAxis=[0.9993908270190958, -0.03489949670250108];
const crossAxis=[0.03489949670250108, 0.9993908270190958];
const forward=[0.034239194427683466, 0.1043488253839036, -0.993951206149448, -9.974659986866636e-18, 0.9945343345596146, 0.10441004445006341, 0.999413666889213, -0.003574915812128778, 0.0340520544459935];
const ease=(lo:number,hi:number,x:number)=>{
 const r=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
 return r*r*r*(10+r*(-15+6*r));
};
export function eastFrontReveal(P:readonly number[],V:readonly number[]){
 if(P.length!==16||V.length!==16||!P.every((x,i)=>x===P0[i])||!V.every(Number.isFinite))return 0;
 const eye=[0,4,8].map(k=>-V.slice(k,k+3).reduce((v,x,i)=>v+x*V[12+i],0));
 const dx=eye[0]-reference[0],dz=eye[2]-reference[1];
 const a=dx*alongAxis[0]+dz*alongAxis[1],b=dx*crossAxis[0]+dz*crossAxis[1];
 const axes=[V[0],V[1],V[2],V[4],V[5],V[6],V[8],V[9],V[10]];
 const fit=axes.reduce((v,x,i)=>v+x*forward[i],0);
  const station=ease(134,164,a)*(1-ease(209,235,a));
 const cross=ease(.16,.8,b)*(1-ease(2.4,3.25,b));
 const height=ease(89.5,90.9,eye[1])*(1-ease(93,94.7,eye[1]));
 return Math.fround(station*cross*height*ease(2.99965,2.99985,fit));
}

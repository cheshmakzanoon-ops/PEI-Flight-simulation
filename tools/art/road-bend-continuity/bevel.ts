/** One detached continuation for a stock road corner. Neither loaded nor enabled by the player. */
type XZ=readonly [number,number];
type Edge=Readonly<{center:XZ,outer:XZ,side:-1|1,endY:number}>;
const inside=(x:number,lo:number,hi:number)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const f=Math.fround;
/**
 * Inputs must have already been selected from authenticated, adjacent stock
 * chords of ONE road row. Pass the original (as submitted) tile-local XY
 * endpoints, not a photo or new ground estimates. No extrapolation.
 */
export function originalRoadBevel(a:Edge,b:Edge){
 if(a.side!==b.side||!(a.side===1||a.side===-1)||!Number.isFinite(a.endY)||f(a.endY)!==a.endY||a.endY!==b.endY||
    [...a.center,...b.center,...a.outer,...b.outer].some(x=>!inside(x,-3000,3000)||f(x)!==x)||
    a.center[0]!==b.center[0]||a.center[1]!==b.center[1])return;
 const [x,z]=a.center,l=[a.outer[0]-x,a.outer[1]-z],r=[b.outer[0]-x,b.outer[1]-z];
 if(![Math.hypot(...l),Math.hypot(...r)].every(d=>inside(d,1.99,6.41))||
    Math.abs(Math.hypot(...l)-Math.hypot(...r))>0.002)return;
 const det=l[0]*r[1]-l[1]*r[0],area=Math.abs(det)*.5;
 if(!inside(area,3,21)||!inside(Math.hypot(l[0]-r[0],l[1]-r[1]),1.4,12))return;
 const left=det<0?a.outer:b.outer,right=det<0?b.outer:a.outer;
 return Object.freeze({
   positions:new Float32Array([x,a.endY,z,left[0],a.endY,left[1],right[0],a.endY,right[1]]),
   // The same signed cross-road coordinate as the adjoining stock vertices.
   roadSurface:new Int8Array([0,64,a.side*127,64,a.side*127,64]),area
 });
}

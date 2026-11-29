/**
 * 2020 CanElevation road-surface profile for the eastern visible crossing.
 * Relative station r is negative toward New Brunswick. This is scenery only,
 * not a terrain, flight-contact, navigation or marine-clearance calculation.
 */
export const EAST_VISUAL_GRADE=Object.freeze({
  plateau:40.47653,curveStart:-1573.789,curveLength:474.699,downhill:.02140174,
  westEdge:-2150,westCore:-1700,shoreCrossing:-194.43374541125416,seamLength:120,
  // Inward endpoints of the two frozen original faces that straddle the
  // influence limits. Never split or expand asphalt, cap or fallback stripe.
  westNative:-2132.0058380114697,eastNative:-197.81497466085784,
});
const p=EAST_VISUAL_GRADE;
const saturate=(x:number)=>Math.max(0,Math.min(1,x));
const fade=(t:number)=>{t=saturate(t);return t*t*t*(10+t*(6*t-15));};
function source(r:number){
 const x=r-p.curveStart,v=Math.min(p.curveLength,Math.max(0,x));
 return p.plateau-p.downhill*v*v/(2*p.curveLength)-p.downhill*Math.max(0,x-p.curveLength);
}
const end=p.eastNative,begin=end-p.seamLength;
// The existing local shore approach at this join is exactly 9+31*smoothstep(-r/630).
const endT=-end/630,a=source(begin),b=9+31*endT*endT*(3-2*endT),m0=-p.downhill,m1=-31*6*endT*(1-endT)/630;
/** Keep the historical inland road/abutment exactly as before. Between the
 * frozen source/stock intersection and the sea do not lower an already-low
 * stock surface. Shore blending is artistic, not a measured approach corridor. */
export function easternBridgeVisualElevation(r:number,old:number){
 if(!Number.isFinite(r)||!Number.isFinite(old)||r<=p.westNative+1e-9||r>=end-1e-9)return old;
 if(r<=p.westCore)return old+(source(r)-old)*fade((r-p.westNative)/(p.westCore-p.westNative));
 if(r<=begin)return source(r);
 const t=(r-begin)/p.seamLength,t2=t*t,t3=t2*t;
 const hermite=(2*t3-3*t2+1)*a+(t3-2*t2+t)*p.seamLength*m0+(-2*t3+3*t2)*b+(t3-t2)*p.seamLength*m1;
 return hermite;
}
/** Development-revision check, not an authentication primitive. Bind the
 * surveyed station table to its public centreline AND millimetre scene frame.
 * A changed mapping safely leaves the legacy artwork in place. */
export function matchesEastBridgeRegistration(line:readonly (readonly [number,number])[],mapped:readonly {x:number;z:number}[],length:number){
 if(line.length!==43||mapped.length!==line.length||Math.abs(length-12923.91167784272)>1e-6||!Number.isFinite(length))return false;
 let hash=2166136261;
 for(let j=0;j<line.length;j++){
  const nums=[line[j][0]*1e7,line[j][1]*1e7,mapped[j].x*1e3,mapped[j].z*1e3];
  for(const v of nums){if(!Number.isFinite(v))return false;const n=Math.round(v);for(let k=0;k<4;k++){hash^=(n>>>(k*8))&255;hash=Math.imul(hash,16777619)>>>0;}}
 }
 return hash===0x24bc474d;
}

import {ISSUED} from './issued.generated.ts';
export const PROFILE=Object.freeze({
 knots:10,coreLift:.082,tipLift:.018,half:.675,foot:-.025,
 shoulderInfluence:.64,softPixels:[.32,1.26] as const,
});
export type Run=0|1|2;
export const clamp01=(x:number)=>Math.max(0,Math.min(1,x));
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const ease01=(x:number)=>{const t=clamp01(x);return t*t*(3-2*t);};
export const smooth=(a:number,b:number,x:number)=>ease01((x-a)/(b-a));
/** Models actual piecewise linear sections at the issued station, not the
 * unsampled cubic, not an 8.2cm flat lift, not a survey or native readback. */
export function modeledContactAt(run:Run,stationM:number){
 const r=ISSUED[run];if(!r||!Number.isFinite(stationM))return;
 const [lo,hi,lead,tail]=r.profile,begin=(stationM-lo)/lead,end=(hi-stationM)/tail,n=PROFILE.knots;
 if(stationM<lo-.00003||stationM>hi+.00003)return;
 const u=clamp01(Math.min(begin,end))*n,k=Math.floor(u),a=k/n,b=Math.min(1,(k+1)/n);
 const core=mix(ease01(a),ease01(b),u-k);
 return {core,liftM:mix(PROFILE.tipLift,PROFILE.coreLift,core),
  halfM:PROFILE.half*mix(r.tips[begin<1?0:1],1,core)};
}
export type Derivatives=Readonly<{dx:readonly [cross:number,station:number,worldY:number];
 dy:readonly [cross:number,station:number,worldY:number]}>;
export function terminalShoulder(side:boolean,modeledLiftM:number,d:Derivatives){
 // Screen-space linearized projected span at this fragment. Along wall
 // coordinate stays regular on the side edges AND the terminal end cap.
 const hx=d.dx[0]+d.dx[1],hy=d.dy[0]+d.dy[1];
 const g=Math.hypot(hx,hy),det=Math.abs(hx*d.dy[2]-hy*d.dx[2]);
 const valid=Number.isFinite(g)&&Number.isFinite(det)&&g>=2e-7&&det>=2e-7&&
  modeledLiftM>=PROFILE.tipLift-1e-8&&modeledLiftM<=PROFILE.coreLift+1e-8;
 const projectedLiftPx=valid?modeledLiftM*g/Math.max(det,1e-7):0;
 return {valid,projectedLiftPx,lightingNormalBlend:valid&&side?PROFILE.shoulderInfluence*(1-smooth(...PROFILE.softPixels,projectedLiftPx)):0};
}

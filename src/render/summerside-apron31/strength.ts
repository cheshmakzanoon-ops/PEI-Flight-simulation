/** Local ordinary-flight material fade. No change to geometry, weather,
 * rendering distance, camera or controls. True measured 1× windows lie at gain 1. */
const edge=(x:number,a:number,b:number)=>{
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return 1-t*t*(3-2*t);
};
export function apron31Strength(x:number,y:number,z:number){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||y<0)return 0;
 return edge(Math.hypot(x+45452,z-11992),285,385)*edge(y,128,213);
}

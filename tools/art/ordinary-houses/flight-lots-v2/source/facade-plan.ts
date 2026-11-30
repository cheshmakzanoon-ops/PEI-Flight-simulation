/** Proposed local joinery on an existing virtual wall. The physical support
 * is in metres; no present-day building identity, actual usage, entrance
 * survey, frontage, current condition or road access follows from it. */
type Frontage=Readonly<{distanceM:number;outwardCosine:number;mapped:boolean}>;
type Wall=Readonly<{widthM:number;eaveM:number;key:number;frontage?:Frontage}>;
export type Opening=Readonly<{
 role:'panel-door'|'picture'|'sash'|'utility';left:number;right:number;bottom:number;top:number;
 recessM:number;mullions:0|1|2;
}>;
const family=['painted clapboard','weathered cedar','smooth plaster','vertical siding'] as const;
const margin=.48;
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const round=(x:number)=>Math.round(x*1000)/1000;
function split(x:number){
 let s=x>>>0;
 return ()=>{s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;};
}
const finite=(v:number)=>Number.isFinite(v);
function intervalFits(a:number,b:number,from:number,to:number){
 return a>=from&&b<=to&&b>a;
}
const conflicts=(a:Opening,b:Opening)=>
 a.right+.19>b.left&&b.right+.19>a.left&&a.top+.17>b.bottom&&b.top+.17>a.bottom;
export function ordinaryFacadePlan(wall:Wall){
 const {widthM:w,eaveM:h,key}=wall;
 if(!finite(w)||!finite(h)||!Number.isSafeInteger(key)||w<2.2||w>27||h<2.7||h>10.75)return;
 const r=split(key),skin=family[Math.floor(r()*family.length)],tone=.92+.16*r();
 const f=wall.frontage;
 const front=!!f?.mapped&&finite(f.distanceM)&&f.distanceM>=2&&f.distanceM<=31&&
   finite(f.outwardCosine)&&f.outwardCosine>=.57&&f.outwardCosine<=1;
 const ground=.33+.14*r(), floors=h<5.45?1:h<8.15?2:3;
 const openings:Opening[]=[];
 const add=(a:Opening)=>{
  const rect={...a,left:round(a.left),right:round(a.right),bottom:round(a.bottom),top:round(a.top),recessM:round(a.recessM)};
  if(!intervalFits(rect.left,rect.right,margin,w-margin)||!intervalFits(rect.bottom,rect.top,ground,h-.4)||openings.some(a=>conflicts(a,rect)))return false;
  openings.push(Object.freeze(rect));return true;
 };
 // A single illustrated door only on a confidently street-facing wall
 // with room for a safe margin. No stair/open passage or modeled street access.
 if(front&&w>4.4){
  const door=.86+.17*r(), center=w*(r()<.5?.26:.72);
  add({role:'panel-door',left:center-door/2,right:center+door/2,bottom:ground+.08,top:ground+2.16,
   recessM:.082+.038*r(),mullions:0});
 }
 const nominal=(h-ground-.5)/floors;
 for(let floor=0;floor<floors;floor++){
  const row=ground+floor*nominal;
  const slots=clamp(Math.floor(w/(front?3.08:3.8)),1,6);
  const span=(w-2*margin)/slots;
  for(let i=0;i<slots;i++){
   // Relatively few secondary apertures; a short utility aperture is not
   // another office grid position. Wide street bays are grouped selectively.
   if(!front&&slots>1&&r()<.24)continue;
   const utility=!front&&r()<.28, picture=!utility&&front&&floor===0&&w>5.75&&r()<.41;
   const aperture=Math.min(span-.32,(utility?.55:picture?1.72:1.02)+r()*(picture?.30:.23));
   const center=margin+span*(i+.5)+(r()-.5)*Math.min(.37,span*.20);
   const foot=row+(utility?1.35:picture?.71:.83)+(r()-.5)*.10;
   const head=Math.min(foot+(utility?.55:picture?1.17:1.33)+(r()-.5)*.14,row+nominal-.16,h-.44);
   if(aperture<.47||head-foot<.44)continue;
   add({role:utility?'utility':picture?'picture':'sash',left:center-aperture/2,right:center+aperture/2,
    bottom:foot,top:head,recessM:.063+.067*r(),mullions:picture?2:utility?0:1});
  }
 }
 return Object.freeze({front,floors,skin,nearTone:round(tone),baseM:round(ground),
   openings:Object.freeze(openings.sort((a,b)=>a.bottom-b.bottom||a.left-b.left))});
}

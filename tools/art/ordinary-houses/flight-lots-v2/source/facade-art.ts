import type {Opening} from './facade-plan.ts';

type Bay=readonly [floor:number,station:number,widthM:number,leaves:1|2|3,recessM:number];
type Datum=readonly [sillY:number,headY:number];
type Palette=Readonly<{side:readonly[number,number,number];trim:readonly[number,number,number];
 base:readonly[number,number,number];reveal:readonly[number,number,number];
 paneLow:readonly[number,number,number];paneHigh:readonly[number,number,number];
 wash:readonly[number,number,number];baseY:number;pitch:number;phase:number}>;
const freeze=<T extends object>(q:T)=>Object.freeze(q);
export const LOT_PALETTES:readonly Palette[]=freeze([
 freeze({side:freeze([.474,.425,.346] as const),trim:freeze([.696,.652,.546] as const),
 base:freeze([.237,.222,.205] as const),reveal:freeze([.433,.393,.320] as const),
 paneLow:freeze([.052,.080,.095] as const),paneHigh:freeze([.148,.223,.248] as const),
 wash:freeze([.983,.966,.938] as const),baseY:33.51,pitch:.218,phase:.037}),
 freeze({side:freeze([.544,.454,.306] as const),trim:freeze([.753,.680,.526] as const),
 base:freeze([.276,.240,.188] as const),reveal:freeze([.478,.403,.300] as const),
 paneLow:freeze([.063,.088,.101] as const),paneHigh:freeze([.166,.239,.241] as const),
 wash:freeze([.979,.951,.897] as const),baseY:32.38,pitch:.232,phase:.116}),
]);
// The modeled /85 corner has one eave and uses these exact three horizontal
// authored datums on both sides. Not site observations or actual storeys.
const tiers85:readonly Datum[]=[[34.27,35.98],[37.12,38.68],[39.81,41.13]];
const tiers132:readonly Datum[]=[[32.98,34.76],[35.89,37.36]];
const side2:readonly Bay[]=[
 [0,.268,1.94,2,.111],[0,.739,1.24,1,.102],
 [1,.268,1.23,1,.109],[1,.739,1.86,2,.111],
 [2,.268,1.14,1,.100],[2,.739,1.02,1,.096],
];
const side3:readonly Bay[]=[
 [0,.153,1.24,1,.106],[0,.431,2.42,3,.119],[0,.774,1.50,1,.109],
 [1,.290,2.01,2,.117],[1,.774,1.39,1,.104],
 [2,.290,1.33,1,.101],[2,.774,1.21,1,.100],
];
const short3:readonly Bay[]=[
 [0,.174,1.27,1,.103],[0,.466,2.24,3,.116],[0,.819,1.14,1,.102],
 [1,.271,1.90,2,.110],[1,.761,1.40,1,.106],
];
export const LOT_OUTLINE_BUDGET=350;
export const LOT_AUTHORED_TRIANGLES=294;
export type Sash=Opening&Readonly<{floor:number;leaves:1|2|3;sillY:number;headY:number}>;
type Input=Readonly<{id:number;side:number;widthM:number;toeL:number;toeR:number;eaveL:number;eaveR:number}>;
export function authoredLotFacade(b:Input){
 const k=b.id+':'+b.side,lot=b.id===85?0:1,
  pattern=k==='85:2'?side2:k==='85:3'?side3:k==='132:3'?short3:undefined;
 if(!pattern||![b.widthM,b.toeL,b.toeR,b.eaveL,b.eaveR].every(Number.isFinite)||
    b.widthM<8||b.widthM>12||Math.max(b.toeL,b.toeR)>=LOT_PALETTES[lot].baseY-.34||
    Math.min(b.eaveL,b.eaveR)<=LOT_PALETTES[lot].baseY+4)return;
 const roof=Math.min(b.eaveL,b.eaveR),toe=Math.max(b.toeL,b.toeR),layers=lot===0?tiers85:tiers132;
 const openings:Sash[]=pattern.map(([floor,station,widthM,leaves,recessM])=>{
  // Shared absolute bands; the mesher expects heights above its higher toe.
  const [sillY,headY]=layers[floor],center=station*b.widthM;
  return freeze({role:leaves===3?'picture':'sash',left:center-widthM/2,right:center+widthM/2,
   bottom:sillY-toe,top:headY-toe,recessM,mullions:(leaves-1) as 0|1|2,floor,leaves,sillY,headY});
 });
 if(openings.some(o=>o.left<.49||o.right>b.widthM-.49||o.sillY<toe+.70||o.headY>roof-.68)||
    openings.some((p,i)=>openings.slice(i+1).some(q=>p.right+.19>q.left&&q.right+.19>p.left&&p.top+.18>q.bottom&&q.top+.18>p.bottom)))return;
 return freeze({lot,sideKey:k,openings:freeze(openings),patchTris:2+16*openings.length});
}

export const lotSaturate=(x:number)=>Math.min(1,Math.max(0,x));
/** Exact integral of a constant coloured strip over a derivative pixel
 * interval; mirrored in GLSL. Not external images or renderer evidence. */
export function lotBand(x:number,footprint:number,lo:number,hi:number){
 const d=Math.max(.0001,footprint);
 return lotSaturate((Math.min(x+d*.5,hi)-Math.max(x-d*.5,lo))/d);
}
const scl=(x:number,p:number)=>lotBand(x,p,0,.138);
export function lotSashMask(u:number,v:number,w:number,h:number,leaves:1|2|3,fu:number,fv:number){
 const edge=Math.max(lotBand(u,fu,0,.148),lotBand(w-u,fu,0,.148),
   lotBand(h-v,fv,0,.130),scl(v,fv),lotBand(v,fv,.138,.211)*.55);
 const bars=leaves===1?lotBand(v-.49*h,fv,-.063,.063):
  leaves===2?Math.max(lotBand(u-.535*w,fu,-.075,.075),lotBand(v-.72*h,fv,-.048,.048)):
   Math.max(lotBand(u-.245*w,fu,-.073,.073),lotBand(u-.755*w,fu,-.073,.073),lotBand(v-.739*h,fv,-.051,.051));
 return Math.max(edge,bars);
}

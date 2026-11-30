type Vec=readonly[number,number,number];
type Bay=readonly [tier:number,station:number,widthM:number,leaves:1|2|3,depthM:number,raise?:number,drop?:number];
type Tone=Readonly<{skin:Vec;trim:Vec;base:Vec;recess:Vec;pane:Vec;sky:Vec;tiers:readonly (readonly [number,number])[];
 bands:readonly [number,number]; pitch:number;phase:number}>;
const S=(v:Vec)=>Object.freeze(v);
const pair=<T extends readonly unknown[]>(a:T)=>Object.freeze(a);
export const COLORS:readonly Tone[]=Object.freeze([
 Object.freeze({skin:S([.404,.456,.365]),trim:S([.673,.655,.523]),base:S([.275,.277,.237]),
  recess:S([.374,.405,.325]),pane:S([.062,.094,.095]),sky:S([.176,.242,.243]),tiers:pair([[36.09,37.88],[39.04,40.59],[41.56,42.90]] as const),
  bands:pair([38.52,41.15] as const),pitch:.231,phase:.123}),
 Object.freeze({skin:S([.535,.448,.325]),trim:S([.39,.48,.38]),base:S([.253,.226,.178]),
  recess:S([.335,.350,.265]),pane:S([.068,.094,.092]),sky:S([.193,.264,.258]),tiers:pair([[36.17,38.12],[39.26,40.69]] as const),
  bands:pair([38.75,0] as const),pitch:.265,phase:.061}),
 Object.freeze({skin:S([.342,.401,.430]),trim:S([.637,.623,.575]),base:S([.207,.245,.267]),
  recess:S([.335,.371,.370]),pane:S([.064,.101,.122]),sky:S([.158,.217,.267]),tiers:pair([[39.98,41.76],[42.40,43.80]] as const),
  bands:pair([42.08,0] as const),pitch:.326,phase:.188}),
 Object.freeze({skin:S([.463,.328,.259]),trim:S([.637,.569,.472]),base:S([.257,.257,.230]),
  recess:S([.380,.337,.300]),pane:S([.077,.111,.123]),sky:S([.178,.249,.277]),tiers:pair([[40.86,42.69],[43.79,45.45],[46.44,47.75]] as const),
  bands:pair([43.23,45.96] as const),pitch:.273,phase:.016}),
]);
export const OWNER_IDS=Object.freeze([64,206,59,5] as const);
type Exact='64/2'|'64/3'|'64/5'|'64/7'|'206/0'|'206/3'|'59/4'|'59/5'|'5/4'|'5/7';
export const RANGE_TABLE=Object.freeze({
 '64/2':4470,'64/3':4476,'64/5':4488,'64/7':4500,'206/0':13191,'206/3':13209,'59/4':4194,'59/5':4200,'5/4':336,'5/7':354,
});
const windows:Readonly<Record<Exact,readonly Bay[]>>=Object.freeze({
 '64/2':[[0,.221,1.21,1,.168],[0,.662,2.28,3,.180],[1,.280,1.46,2,.173],[1,.711,1.08,1,.162,0,.048],
         [2,.278,1.01,1,.160,.025,.02],[2,.731,1.39,2,.167]],
 '64/3':[[0,.492,1.68,2,.168],[1,.531,1.31,1,.162,.05,.115],[2,.470,.91,1,.150,.02,.06]],
 '64/5':[[0,.282,1.63,2,.175],[0,.753,.94,1,.166,.09,.16],[1,.273,1.14,1,.17],[1,.745,1.41,2,.17],
         [2,.473,1.75,2,.163,.018,0]],
 '64/7':[[0,.408,2.13,2,.186,.122,0],[1,.385,1.58,2,.173],[2,.488,1.06,1,.159,.055,.08]],
 '206/0':[[0,.492,1.82,2,.173],[1,.547,1.31,2,.159]],
 '206/3':[[0,.217,1.00,1,.168,.21,.17],[0,.669,1.70,2,.187],[1,.433,1.59,2,.163,.02,0]],
 '59/4':[[0,.475,2.11,2,.185],[1,.548,1.33,1,.167,.06,.04]],
 '59/5':[[0,.172,1.44,2,.178],[0,.586,2.04,3,.182],[0,.849,.84,1,.161,.18,.24],
         [1,.208,1.21,1,.167],[1,.571,1.34,1,.169],[1,.804,1.43,2,.174]],
 '5/4':[[0,.157,1.16,1,.174,.13,.07],[0,.493,2.60,3,.197],[0,.818,1.54,2,.181],
        [1,.258,1.52,2,.184],[1,.656,2.05,2,.194],
        [2,.176,1.00,1,.161,.04,.08],[2,.515,1.42,2,.171],[2,.838,.93,1,.165,.015,.057]],
 // Extremely oblique port return: coat/base/eave only instead of
 // advertising subpixel black window marks as a useful second façade.
 '5/7':[],
});
export type Opening=Readonly<{tier:number;lo:number;hi:number;bottom:number;top:number;leaves:1|2|3;depth:number}>;
export function designFace(id:number,side:number,width:number,minVisible:number,minRoof:number){
 const key=(id+'/'+side) as Exact,i=OWNER_IDS.findIndex(x=>x===id),record=windows[key],tone=COLORS[i];
 if(i<0||!record||!Number.isFinite(width)||width<3||width>17)return;
 const apertures=record.map(([tier,station,w,leaves,depth,raise=0,drop=0])=>{
  const cx=station*width,y=tone.tiers[tier];
  return Object.freeze({tier,lo:cx-w/2,hi:cx+w/2,bottom:y[0]+raise,top:y[1]-drop,leaves,depth});
 });
 if(apertures.some(x=>x.lo<.43||x.hi>width-.43||x.bottom<minVisible+.47||x.top>minRoof-.50||
     x.top-x.bottom<1.10||x.hi-x.lo<.76||x.depth<.145||x.depth>.202))return;
 if(apertures.some((p,i)=>apertures.slice(i+1).some(q=>p.hi+.27>q.lo&&q.hi+.27>p.lo&&p.top+.21>q.bottom&&q.top+.21>p.bottom)))return;
 return Object.freeze({tierCount:tone.tiers.length,style:i,key,apertures:Object.freeze(apertures)});
}

type Port<M extends object>=Readonly<{material:M;current:()=>boolean}>;
type DrawRange={start:number;count:number};
type Geometry={drawRange:DrawRange;setDrawRange:(start:number,count:number)=>unknown};
type DrawPlan<G extends Geometry,M extends object>=Readonly<{
 uploaded:G;old:G;donor:M;isExactUpload:()=>boolean;
 enhanced?:Port<M>&{peersReturned:()=>boolean;gain:{value:number};dirty:()=>void};
 incumbent?:Port<M>&{count:number;withinPrefix:()=>boolean};
 foundation?:Port<M>&{count:number;withinPrefix:()=>boolean};
}>;
const live=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
/** At the exact existing sorted Q only. This function never schedules a
 * second render, retries a native draw, or treats metadata as completion. */
export function issueRoadsideSorted<G extends Geometry,M extends object>(p:DrawPlan<G,M>,call:(g:G,m:M)=>void){
 const {uploaded:g,enhanced:v}=p;
 if(g!==p.old&&g.drawRange.start===0&&g.drawRange.count===Infinity&&live(p.isExactUpload)){
  if(v&&v.gain.value===0&&live(v.current)&&live(v.peersReturned)){
   try{v.gain.value=1;v.dirty();call(g,v.material);return 'enhanced' as const;}
   finally{v.gain.value=0;v.dirty();}
  }
  const tryPrefix=(q:DrawPlan<G,M>['incumbent'])=>{
   if(!q||!Number.isSafeInteger(q.count)||q.count<=0||q.count%3||!live(q.current))return false;
   try{
    g.setDrawRange(0,q.count);
    if(!live(q.withinPrefix))return false;
    call(g,q.material);return true;
   }finally{g.setDrawRange(0,Infinity);}
  };
  if(tryPrefix(p.incumbent))return 'incumbent' as const;
  if(tryPrefix(p.foundation))return 'foundation' as const;
 }
 call(p.old,p.donor);return 'ordinary' as const;
}

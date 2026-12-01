/** Verify only wholly original stationary Dispatch readiness. Never create
 * a new renderer, advance a clock, move the camera or change real UI mode. */
export function cohortBits(mode:string){
 if(mode==='whole')return 0;
 if(mode==='near-wharf-ordinary')return 1;
 if(mode==='station-ordinary')return 2;
 if(mode==='wharf-and-station-ordinary')return 3;
 return -1;
}
export function ordinaryCohortExpansion(old:string,next:string){
 const a=cohortBits(old),b=cohortBits(next);
 return a>=0&&b>=0&&a!==b&&(a&b)===a;
}
export function frameSettler(min=3){
 let current:unknown,count=0;
 return {paint(ok:boolean,slot:unknown){
  if(!ok){current=undefined;count=0;return;}
  if(current!==slot){current=slot;count=1;return;}
  count=Math.min(count+1,min);
 },ready:(ok:boolean,slot:unknown)=>ok&&current===slot&&count===min,
 clear:()=>{current=undefined;count=0;}};
}

/** Do not spend the single verified optional asset attempt on a tile still
 * being swapped by ordinary streamed world bootstrap. */
export class StableDispatchOwner {
 private last?:{object:object;geometry:object;material:object;frame:number;settled:number};
 see(object:object,geometry:object,material:object,frame:number){
  if(!Number.isSafeInteger(frame)||frame<1){this.clear();return false;}
  const q=this.last;
  if(q&&q.object===object&&q.geometry===geometry&&q.material===material&&frame>=q.frame){
   if(frame>q.frame){q.frame=frame;q.settled=Math.min(3,q.settled+1);}
   return q.settled>=3;
  }
  this.last={object,geometry,material,frame,settled:1};return false;
 }
 clear(){this.last=undefined;}
}
/** Unsupported data from a still-current owner is held for the menu. An
 * invalidated streamed owner didn't get a valid attempt and can be re-armed. */
export const holdsDispatchAttempt=(current:boolean,hardFailure:boolean)=>current&&hardFailure;

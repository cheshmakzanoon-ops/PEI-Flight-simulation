export type ScopedRoadState='lost'|'owned-peer-wait'|'owned-top-predecessor'|'drawing';
/** The original released street may retain its exact consumed lease while its
 * live terrain/sidewalk proof settles. A ready-at-Begin façade can wait for the
 * first matching draw, not for a replacement owner or late network result. */
export function firstRoadBracket(){
 let used=false,waiting=0;
 return {
  paint(state:ScopedRoadState):'art'|'stock'|'retire'{
   if(state==='lost')return 'retire';
   if(state==='owned-top-predecessor')return used?'retire':'stock';
   if(state==='owned-peer-wait')return used||++waiting>96?'retire':'stock';
   used=true;return 'art';
  },
  reset(){used=false;waiting=0;},
 };
}

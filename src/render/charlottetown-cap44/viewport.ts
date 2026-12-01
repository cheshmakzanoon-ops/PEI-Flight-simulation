// Detached table: do not admit a raster until native validation.
export const charlottetownRasters=[{"width":1080,"height":640,"P":[1.1885569095611572,0,0,0,0,2.0056896209716797,0,0,0,0,-1.0000004768371582,-1,0,0,-0.1600000411272049,0]},{"width":1280,"height":720,"P":[1.1282004117965698,0,0,0,0,2.0056896209716797,0,0,0,0,-1.0000004768371582,-1,0,0,-0.1600000411272049,0]}] as const;
export function charlottetownRaster(w:number,h:number){return charlottetownRasters.find(a=>a.width===w&&a.height===h);}
/** Switching between two recognized view sizes is still an owner change.
 * Unknown/resize flight state never opportunistically reacquires midflight. */
export function charlottetownRasterLatch(){
 let key:string|undefined;
 return {admit(mode:'dispatch'|'flight',w:number,h:number){
  const next=w+'×'+h;
  if(mode==='flight')return next===key;
  if(key!==undefined&&next!==key){key=next;return false;}
  key=next;return true;
 },forgetDispatch(){key=undefined;}};
}

import type {Site} from '../sim/places.ts';

export const MONTAGUE_CIVIC_SITE:Readonly<Site>=Object.freeze({
 id:'montague-civic-bays',name:'Montague · former Town Hall',region:'Kings County',
 lon:-62.64456070469641,lat:46.167600687826074,heading:204.74761485126,height:56,
 note:'Virtual sightseeing from the north. Use Chase and look just below the aircraft for the former Town Hall and its three fire-truck bays. Not an aviation route.',
});
export const MONTAGUE_CIVIC_LABEL='Former Town Hall scenery';
export const MONTAGUE_CIVIC_WIRE=Object.freeze({
 index:'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0',
 atlas:'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557',
 tile:'q103301',offset:1824319,bytes:26654,count:582,
 chunk:'9328d7a65c09a8524cea35200205b08985a3589e2ee137d070e404e774981bfa',
});
const start={x:42636.96066000538,z:36949.86778030008,y:12.0830274577843};

// A bookmark-only pass. Explicitly distinct from the old Bridge and River
// routes, and not a consent token for any imagery, terrain or scenery preview.
export function montagueCivicRequested(search:string){
 if(!search.startsWith('?'))return false;
 let route=false,standard=false,diagnostics=false;
 for(const part of search.slice(1).split('&')){
  if(part==='departure=montague-civic-bays'&&!route)route=true;
  else if(part==='scenery=standard'&&!standard)standard=true;
  else if((part==='diagnostics'||part==='diagnostics=')&&!diagnostics)diagnostics=true;
  else return false;
 }
 return route;
}
export function montagueCivicSiteAdmitted(q:{terrainAndCover:boolean;startOnLand:boolean;x:number;z:number;y:number}){
 return q.terrainAndCover&&q.startOnLand&&Math.abs(q.x-start.x)<=1e-10&&Math.abs(q.z-start.z)<=1e-10&&Math.abs(q.y-start.y)<=1e-5;
}
// These are two independently qualified raster sizes, not a range.
export function montagueCivicRasterDimensions(q:{width:number;height:number;cssWidth:number;cssHeight:number;
 deviceRatio:number;rendererRatio:number;cameraAspect:number}){
 return q.deviceRatio===1&&q.rendererRatio===1&&q.width===q.cssWidth&&q.height===q.cssHeight&&
  q.cameraAspect===q.width/q.height&&((q.width===1080&&q.height===700)||(q.width===1280&&q.height===720));
}
export async function montagueCivicDigest(data:ArrayBuffer,pin:string){
 if(!globalThis.crypto?.subtle)return false;
 const h=await crypto.subtle.digest('SHA-256',data);
 return Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('')===pin;
}

import type {Site} from '../sim/places.ts';
import {CAPE_TRYON_SKY_SEAT_STOCK,withoutCapeTryonSkySeatStock,withoutNewGlasgowRoofStock} from './scenery-profile.ts';
export const NORTH_CAPE_LIGHT_ROUTE='northcape-light-low';
export const NORTH_CAPE_LIGHT_OFFER='northCapeLightPreview',NORTH_CAPE_LIGHT_STOCK='stockNorthCapeLight';
export const NORTH_CAPE_LIGHT_LABEL='North Cape lighthouse';
/** The old explicit course, including its original offshore spawn. No flight-control change. */
export const NORTH_CAPE_LIGHT_SITE:Site=Object.freeze({
 id:NORTH_CAPE_LIGHT_ROUTE,name:'North Cape · lighthouse low pass',region:'Prince County',
 lon:-63.9899933905085,lat:47.056930528550176,heading:270,height:57,
 note:'Virtual offshore course near North Cape. The original lighthouse artwork is historical interpretation, not a navigation aid.',
});
const allowed=new Set(['departure','scenery','diagnostics',NORTH_CAPE_LIGHT_OFFER,NORTH_CAPE_LIGHT_STOCK]);
const own=(piece:string,key:string)=>new URLSearchParams('&'+piece).has(key);
const pieces=(raw:string)=>raw.replace(/^\?/,'').split('&');
const strip=(raw:string,keys:readonly string[])=>{
 if(!keys.some(k=>new URLSearchParams(raw).has(k)))return raw;
 const kept=pieces(raw).filter(p=>!keys.some(k=>own(p,k))).join('&');
 return raw.startsWith('?')&&kept?'?'+kept:kept;
};
/** Only the new stock comparator is invisible to direct peer consent.
 * Keep the historical explicit offer visible to all old raw readers. */
export const withoutNorthCapeLightStock=(raw:string)=>strip(raw,[NORTH_CAPE_LIGHT_STOCK]);
export const withoutNorthCapeLightTokens=(raw:string)=>strip(raw,[NORTH_CAPE_LIGHT_OFFER,NORTH_CAPE_LIGHT_STOCK]);
/** Preserve the exact local off switch when an unrelated Dispatch control
 * builds a new address; malformed inputs cannot become canonical here. */
export function retainNorthCapeLightStock(target:string,original:string){
 const tags=pieces(original).filter(p=>own(p,NORTH_CAPE_LIGHT_STOCK));
 return tags.length?[target.replace(/^\?/,''),...tags].filter(Boolean).join('&'):target;
}
/** Decide eligibility on the original query, not after other features strip
 * their switches. Only the two declared independent stock controls may pass. */
export function northCapeLightOption(raw:string){
 const other=new URLSearchParams(raw).getAll(CAPE_TRYON_SKY_SEAT_STOCK);
 const q=new URLSearchParams(withoutNewGlasgowRoofStock(withoutCapeTryonSkySeatStock(raw)));
 const offers=q.getAll(NORTH_CAPE_LIGHT_OFFER),stocks=q.getAll(NORTH_CAPE_LIGHT_STOCK);
 const modes=q.getAll('scenery'),explicit=offers.length===1&&offers[0]==='';
 const route=other.length<=1&&other.every(v=>v==='')&&
  offers.length<=1&&offers.every(v=>v==='')&&stocks.length<=1&&stocks.every(v=>v==='')&&
  q.getAll('departure').length<=1&&q.getAll('diagnostics').length<=1&&modes.length<=1&&
  modes.every(v=>v===''||v==='standard')&&[...q.keys()].every(k=>allowed.has(k));
 return {route,visible:route&&!stocks.length,explicit,standardSearch:withoutNorthCapeLightTokens(raw)};
}
/** Keep the exact offshore course and existing supported arguments on both sides. */
export function northCapeLightComparison(href:string){
 const u=new URL(href),view=northCapeLightOption(u.search);
 if(!view.route)return;
 const next=pieces(u.search).filter(p=>p&&!own(p,'departure')&&!own(p,NORTH_CAPE_LIGHT_STOCK));
 next.push('departure='+NORTH_CAPE_LIGHT_ROUTE);
 if(view.visible)next.push(NORTH_CAPE_LIGHT_STOCK);
 u.search=next.join('&');
 return {url:u.href,original:!view.visible};
}

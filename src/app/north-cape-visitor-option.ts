import {northCapeLightOption,NORTH_CAPE_LIGHT_ROUTE} from './north-cape-light-option.ts';

export const NORTH_CAPE_VISITOR_OFFER='northCapeVisitorSteel';

export function northCapeVisitorOption(raw:string){
 const stock={requested:false,peerSearch:raw};
 const q=new URLSearchParams(raw),offers=q.getAll(NORTH_CAPE_VISITOR_OFFER);
 if(offers.length!==1||offers[0]!==''||q.getAll('departure').length!==1||
    q.get('departure')!==NORTH_CAPE_LIGHT_ROUTE)return stock;
 const pieces=raw.replace(/^\?/,'').split('&');
 if(!pieces.includes(NORTH_CAPE_VISITOR_OFFER))return stock;
 const kept=pieces.filter(part=>part!==NORTH_CAPE_VISITOR_OFFER).join('&');
 const peerSearch=kept&&raw.startsWith('?')?'?'+kept:kept;
 // Never turn a malformed or foreign query into a different peer profile.
 return northCapeLightOption(peerSearch).visible?{requested:true,peerSearch}:stock;
}

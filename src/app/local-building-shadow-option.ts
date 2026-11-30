import {SITES,CAPE_EGMONT_COASTAL_DEPARTURE,CAPITAL_NORTH_ROOFS_DEPARTURE,KINGS_MAPPED_FARMLAND_DEPARTURE,
 NEW_GLASGOW_FIELD_EDGE_DEPARTURE,NEW_GLASGOW_RIVER_CLYDE_DEPARTURE,PRINCE_MAPPED_FARMLAND_DEPARTURE,
 TIGNISH_NEIGHBOUR_ROOF_DEPARTURE,WOOD_ISLANDS_HARBOUR_DEPARTURE} from '../sim/places.ts';

export const LOCAL_BUILDING_SHADOWS='localBuildingShadows';
const legacy='buildingShadows';
const allowed=new Set(['departure','scenery','diagnostics']);
// These departures have the same entry in both boot profiles. In particular,
// a plain bookmark to an optional-source/gated course is not enough.
const sharedDepartures=new Set([...SITES,CAPE_EGMONT_COASTAL_DEPARTURE,CAPITAL_NORTH_ROOFS_DEPARTURE,
 KINGS_MAPPED_FARMLAND_DEPARTURE,NEW_GLASGOW_FIELD_EDGE_DEPARTURE,NEW_GLASGOW_RIVER_CLYDE_DEPARTURE,
 PRINCE_MAPPED_FARMLAND_DEPARTURE,TIGNISH_NEIGHBOUR_ROOF_DEPARTURE,WOOD_ISLANDS_HARBOUR_DEPARTURE].map(s=>s.id));

const parts=(s:string)=>s.replace(/^\?/,'').split('&');
const own=(part:string,key:string)=>new URLSearchParams('&'+part).has(key);
const join=(rows:string[])=>rows.some(Boolean)?'?'+rows.join('&'):'';
function plainStandard(q:URLSearchParams){
 return [...q.keys()].every(k=>allowed.has(k)&&q.getAll(k).length===1)&&
  (q.get('scenery')===null||q.get('scenery')===''||q.get('scenery')==='standard');
}

export function localBuildingShadowOption(raw:string){
 const q=new URLSearchParams(raw),tokens=q.getAll(LOCAL_BUILDING_SHADOWS),selected=tokens.length>0;
 const refused={selected,requested:false,stockSearch:raw,previewSearch:raw};
 if(tokens.length!==1||tokens[0]!==''||!parts(raw).includes(LOCAL_BUILDING_SHADOWS))return refused;
 q.delete(LOCAL_BUILDING_SHADOWS);
 if(!plainStandard(q)||q.has('departure')&&!sharedDepartures.has(q.get('departure')!))return refused;
 return {selected:true,requested:true,
  stockSearch:join(parts(raw).filter(p=>p!==LOCAL_BUILDING_SHADOWS)),
  previewSearch:join(parts(raw).map(p=>p===LOCAL_BUILDING_SHADOWS?legacy:p))};
}

// Match the unmodified local renderer's 1536² target. This is an allocation
// limit check, not a performance guarantee or a claim that casters are present.
export const localBuildingShadowSupported=(maxTextureSize:number)=>Number.isFinite(maxTextureSize)&&maxTextureSize>=1536;
export function localBuildingShadowRuntimeSearch(option:ReturnType<typeof localBuildingShadowOption>,maxTextureSize:number){
 return option.requested&&localBuildingShadowSupported(maxTextureSize)?option.previewSearch:option.stockSearch;
}

type ShadowControlState='available'|'selected'|'held'|'unsupported-selected'|'legacy'|'settings'|'departure'|'unsupported'|'pending';
type ShadowControl=Readonly<{state:ShadowControlState;href?:string}>;
function change(url:URL,route:string,enable:boolean){
 const keep=parts(url.search).filter(p=>p&&!own(p,LOCAL_BUILDING_SHADOWS)&&!own(p,'departure'));
 keep.push('departure='+encodeURIComponent(route));
 if(enable)keep.push(LOCAL_BUILDING_SHADOWS);
 url.search=join(keep);
 return url.href;
}
/** The original, un-normalized page URL is the source of consent. The
 * separate button does not edit a saved study or discard a pending choice. */
export function localBuildingShadowControl(href:string,route:string,supported:boolean,pending=false):ShadowControl{
 const url=new URL(href),q=url.searchParams,option=localBuildingShadowOption(url.search);
 if(pending)return {state:'pending'};
 if(option.selected)return {state:!option.requested?'held':supported?'selected':'unsupported-selected',
  href:change(url,route,false)};
 if(q.has(legacy))return {state:'legacy'};
 if(!plainStandard(q))return {state:'settings'};
 if(!sharedDepartures.has(route))return {state:'departure'};
 if(!supported)return {state:'unsupported'};
 return {state:'available',href:change(url,route,true)};
}

import {sourisCivicFrontOption,SOURIS_CIVIC_ROUTE,SOURIS_CIVIC_TOKEN} from '../render/souris-civic-route-preview.ts';
import {NORTH_CAPE_LIGHT_ROUTE,northCapeLightComparison,withoutNorthCapeLightStock} from './north-cape-light-option.ts';
import {withoutCapeTryonSkySeatStock} from './scenery-profile.ts';
import {GEORGETOWN_AIR_ROUTE,GEORGETOWN_AIR_TOKEN,georgetownAirOption} from '../render/georgetown-woodland-air/option.ts';
import {SEACOW_CLAY_ROUTE,SEACOW_CLAY_TOKEN,seacowClayOptions} from '../render/seacow-clay-preview/option.ts';
import {woodDryGradeOption} from './wood-dry-grade-option.ts';
import {HANGAR9_OPTION,HANGAR9_ROUTE,hangar9Consent} from './hangar9-preview-option.ts';
import {EAST_RIM_OPTION,EAST_RIM_ROUTE,EAST_RIM_STOCK,eastRimConsent,eastRoofChoice} from './east-roof-rim-option.ts';
import {RAIL_SHINGLE_OPTION,RAIL_SHINGLE_ROUTE,railShingleConsent} from './rail-shingle-option.ts';

const CARDS=[
 {route:GEORGETOWN_AIR_ROUTE,flag:GEORGETOWN_AIR_TOKEN,accept:(raw:string)=>georgetownAirOption(raw).requested,
  title:'Georgetown distant woodland',description:'See how the air softens distant trees. In Chase, use 1,200 × 760 or 1,280 × 720 at 1×, or 960 × 608 on a 2× display. Other sizes use the original trees. Nearby trees and flying stay the same.',
  selectedDescription:'Wait for Georgetown woodland airlight to be ready, then begin in Chase. Other game sizes, pixel ratios, cameras or unavailable assets use the original trees.'},
 {route:SEACOW_CLAY_ROUTE,flag:SEACOW_CLAY_TOKEN,accept:(raw:string)=>seacowClayOptions(raw).requested,
  title:'Seacow Head clay material',
  description:'Try a local clay finish in Chase view. The cliff shape, water and flight controls stay the same.',
  selectedDescription:'Wait for the clay preview to be ready, then begin. Switching away from Chase restores the original coast for that flight.'},
 {route:'wood-islands-harbour',flag:'woodIslandsDryGrade',accept:(raw:string)=>woodDryGradeOption(raw).allowed,
  title:'Wood Islands dry terrain',description:'Surveyed dry-bank contours. This option also changes aircraft ground contact in that area.',
  selectedDescription:'Wait for Wood Islands dry terrain to be ready before beginning. It changes local aircraft ground contact.'},
 {route:HANGAR9_ROUTE,flag:HANGAR9_OPTION,accept:hangar9Consent,title:'Hangar 9 apron finish',
  description:'Compare a painted apron wall from Chase view. The roof, other faces and runway stay the same.'},
 {route:EAST_RIM_ROUTE,flag:EAST_RIM_OPTION,accept:eastRimConsent,title:'East Point roof forms',
  description:'See two roofs rebuilt from dated elevation data. Nearby scenery and flight controls stay the same.'},
 {route:RAIL_SHINGLE_ROUTE,flag:RAIL_SHINGLE_OPTION,accept:railShingleConsent,title:'Summerside station roof finish',
  description:'See a finish that makes the station roof folds easier to read. The roof shape and flight controls stay the same.'},
] as const;
type Status='available'|'selected'|'blocked';
export type LandmarkPreviewCard=Readonly<{title:string;description:string;status:Status;url?:string;action?:string;selectedDescription?:string}>;

function pieces(q:string){return q.replace(/^\?/,'').split('&').filter(Boolean);}
const isKey=(piece:string,key:string)=>new URLSearchParams('&'+piece).has(key);
const peerConsent=(raw:string)=>withoutCapeTryonSkySeatStock(withoutNorthCapeLightStock(raw));
/** Convenience controls only. Admission is still owned by each renderer's
 * original raw consent test, without adding new combinations or defaults. */
export function landmarkPreviewCard(originalHref:string,selectedRoute:string):LandmarkPreviewCard|undefined{
 if(selectedRoute===SOURIS_CIVIC_ROUTE){
  const url=new URL(originalHref),raw=url.search,parts=raw?raw.slice(1).split('&'):[];
  const title='Souris Town Hall frontage';
  const description='See the documented lower Main Street frontage in the desktop 1× 1080 × 700 Chase view. The upper floors, roof, streets and flight stay unchanged.';
  const selected=sourisCivicFrontOption(raw);
  if(selected.asked){
   url.search=selected.stockSearch;
   return {title,description,status:'selected',url:url.href,action:'Use original frontage',
    selectedDescription:'Wait for Town Hall frontage to be ready, then begin in Chase. Leaving Chase restores the original. To see the detail again, turn the preview off and back on.'};
  }
  const departures=parts.filter(q=>/^departure=[a-z0-9-]+$/.test(q));
  const debug=parts.filter(q=>q==='diagnostics');
  if(departures.length>1||debug.length>1||departures.length+debug.length!==parts.length)
   return {title,description,status:'blocked'};
  const candidate='?'+[...debug,'departure='+SOURIS_CIVIC_ROUTE,SOURIS_CIVIC_TOKEN].join('&');
  if(!sourisCivicFrontOption(candidate).asked)return {title,description,status:'blocked'};
  url.search=candidate;return {title,description,status:'available',action:'Try lower Main Street frontage',url:url.href};
 }
 if(selectedRoute===NORTH_CAPE_LIGHT_ROUTE){
  const compare=northCapeLightComparison(originalHref),title='North Cape lighthouse';
  const description='An authored lighthouse on the existing ground. Flight controls, water and turbines are unchanged.';
  if(!compare)return {title,description,status:'blocked'};
  return {title,description,selectedDescription:'Wait for the lighthouse to be ready, then begin in Chase. Start early for the original scenery.',
   status:compare.original?'available':'selected',action:compare.original?'Show Standard lighthouse':'Use original scenery',url:compare.url};
 }
 const card=CARDS.find(row=>row.route===selectedRoute);if(!card)return;
 const u=new URL(originalHref),raw=peerConsent(u.search),params=new URLSearchParams(raw);
 const describe=(status:Status,url?:string):LandmarkPreviewCard=>({title:card.title,description:card.description,status,url,
  ...('selectedDescription'in card?{selectedDescription:card.selectedDescription}:{})});
 const selected=card.accept(raw),parts=pieces(u.search);
 if(card.flag===EAST_RIM_OPTION){
  const mode=eastRoofChoice(raw);
  if(mode!=='other'||selected){
   const showStock=mode==='standard'||selected,action=showStock?(selected?'Use original flat roofs':'Use original flat roof'):'Use Standard roof form';
   const next=parts.filter(p=>!isKey(p,'departure')&&!isKey(p,EAST_RIM_STOCK)&&!isKey(p,EAST_RIM_OPTION));
   next.push('departure='+encodeURIComponent(selectedRoute));if(showStock)next.push(EAST_RIM_STOCK+'=1');
   u.search=next.join('&');
   const description=selected?'The explicit Chase preview is selected. Wait for its ready message before beginning.':
    showStock?'Standard streams one pitched village roof supported by elevation measurements. The original building stays visible while it loads.':
    'Showing the original flat building. Use Standard to restore the elevation-based roof form.';
   return {title:'East Point roof forms',status:showStock?'selected':'available',description,selectedDescription:description,action,url:u.href};
  }
 }
 if(selected){
  u.search=parts.filter(p=>!isKey(p,card.flag)).join('&');
  return describe('selected',u.href);
 }
 // Do not normalize conflicting previews, repeated departure, or invented
 // chronology into an authorization that the address itself didn't grant.
 if(params.has(card.flag)||params.getAll('departure').length>1)return describe('blocked');
 const next=parts.filter(p=>!isKey(p,'departure'));
 next.push('departure='+encodeURIComponent(selectedRoute),card.flag+'=1');
 const candidate='?'+next.join('&');
 if(!card.accept(peerConsent(candidate)))return describe('blocked');
 u.search=candidate;
 return describe('available',u.href);
}

import { regionalCanopyRequested, standardRegionalCanopyRequested, explicitDuneGrassRequested, sceneryOptions, standardBasinSandRequested, standardDuneGrassRequested, queensFieldPassRequested, princeFieldPassRequested, seacowExteriorRequested, princeLandscapeState, standardPrinceLandscapeRequested, PRINCE_LANDSCAPE_ROUTE, kingsRidgeLensState, KINGS_RIDGE_ROUTE, indianRiverLensState, INDIAN_RIVER_ROUTE, standardSeacowExteriorRequested, SEACOW_ROUTE, dalvayWaterRequested, standardDalvayWaterRequested, olearyExteriorRequested } from './scenery-profile.ts';
import { pointPrimRequested } from '../render/point-prim/admit.ts';
import {CAPITAL_NORTH_ROOFS_DEPARTURE,TIGNISH_NEIGHBOUR_ROOF_DEPARTURE,type Site} from '../sim/places.ts';

const coastalGrass = new Set(['prince-coastal-grass', 'queens-coastal-grass', 'kings-coastal-grass']);

/** Describe the selected settings, not the actual success of streamed data.
 * A missing source may still leave the stock scenery in the running game. */
export function departureBriefing(site: Site, search: string, localBuildingShadows = false): string {
  if (localBuildingShadows && site.id === CAPITAL_NORTH_ROOFS_DEPARTURE.id) {
    return 'Cross northwest over the northern neighbourhoods. The shadow preview uses the original roof shapes, without the measured roof detail. Virtual sightseeing only.';
  }
  if (localBuildingShadows && site.id === TIGNISH_NEIGHBOUR_ROOF_DEPARTURE.id) {
    return 'Fly northwest across Tignish. The shadow preview uses the original roof shapes, without the measured roof detail. Virtual sightseeing only.';
  }
  const options = sceneryOptions(search);
  if (site.id === 'prince-mapped-farmland-pass' && princeFieldPassRequested(options)) {
    return site.note + ' Look for close furrows as the verified field detail streams in.';
  }
  if (site.id === 'queens-fields' && queensFieldPassRequested(options)) {
    return 'A low inland pass. Look for fine furrows on the mapped fields as the verified detail streams in.';
  }
  if (site.id === 'oleary-railway-low') {
    return site.note + (olearyExteriorRequested(options) ?
      ' The optional station exterior is selected.' :
      ' This flight uses the stock station exterior.');
  }
  if (site.id === 'dalvay-lake-coastal-pass') {
    return site.note + (dalvayWaterRequested(options) ?
      ' The lake reflection preview is enabled in these scenery settings.' :
      standardDalvayWaterRequested(options)?
      ' Lake reflections can appear on this flight after verification.' :
      ' The lake reflection preview is off in these scenery settings.');
  }
  if(site.id===PRINCE_LANDSCAPE_ROUTE&&(princeLandscapeState(search).active||standardPrinceLandscapeRequested(search)))
    return 'Fly over the selected Prince County grassland. If the measured field is ready before Begin, it changes the local ground surface and contact.';
  if(site.id===KINGS_RIDGE_ROUTE&&kingsRidgeLensState(search).active){
    return 'Start offshore at 126 metres. The separate preview changes the shape and local ground contact of the measured dry ridge.';
  }
  if (site.id === INDIAN_RIVER_ROUTE && indianRiverLensState(search).active) {
    return 'Fly over farm country from the west. The preview shows the survey-informed exterior and measured 2020 ground. It changes local ground contact.';
  }
  if (site.id === SEACOW_ROUTE) {
    return site.note + (seacowExteriorRequested(options) || standardSeacowExteriorRequested(options) ?
      ' Look for the tapered white tower and red lantern as the exterior streams in.' :
      ' The authored exterior is off with these scenery settings.');
  }
  if (site.id === 'point-prim-offshore') {
    return site.note + (pointPrimRequested(options) ?
      ' The surveyed lighthouse and its small dry-ground correction can appear on approach.' :
      ' The surveyed lighthouse is off with these scenery settings.');
  }
  if (site.id === 'basin-head-low') {
    const inlet = options.has('basinChannel') && !options.has('noBasinBank') ?
      ' The separate inlet preview is selected: look for the Cannery and footbridge.' : '';
    const sand = options.has('basinSand') || standardBasinSandRequested(options) ?
      ' Look for the pale sand on the seaward beach as you approach.' :
      ' The pale sand treatment is off with these scenery settings.';
    return site.note + inlet + sand;
  }
  if (site.id === 'queens-canopy-pass' || site.id === 'kings-canopy-pass') {
    return site.note + (standardRegionalCanopyRequested(options) || regionalCanopyRequested(options) ?
      ' Look for denser crowns above the measured stand; the clearings stay open.' :
      ' The measured canopy treatment is off with these scenery settings.');
  }
  if (coastalGrass.has(site.id)) {
    return site.note + (explicitDuneGrassRequested(options) || standardDuneGrassRequested(options) ?
      ' Look for close grass detail over the surveyed coastal plots.' :
      ' The close grass treatment is off with these scenery settings.');
  }
  return site.note;
}

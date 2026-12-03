import {WEST_DAYLIGHT_WORKBENCH} from './render/kensington-west-daylight/authority.ts';
import type {prepareWestGroundDaylight} from './render/kensington-west-daylight/prepare-west-ground-daylight.ts';
import {WEST_HISTORICAL_ROAD_WORKBENCH} from './render/kensington-west-street/authority.ts';
import type {prepareHistoricalVictoriaRoad} from './render/kensington-west-street/prepare-historical-victoria-road.ts';
import type {paintConservedWestStreet} from './render/kensington-west-street/conserved-composition.ts';
import type {prepareVictorianE1} from './render/kensington-victorian-e1-study/prepare-victorian-e1.ts';
import {VICTORIAN_BLOCK_WORKBENCH} from './render/kensington-victorian-block/authority.ts';
import type {PreparedBlock} from './render/kensington-victorian-block/prepare.ts';
import type {paintVictorianBlock} from './render/kensington-victorian-block/sorted-private.ts';
import {exactEastRows as captureEastBuildingsAndPeers,type Offer as EastBuildingOffer,type WalkOverlay as EastWalkOverlay} from './render/kensington-east-buildings/sorted-east.ts';
import type {qualifyEastGround} from './render/kensington-east-light/qualify-east-ground.ts';
import type {prepareEastCourseOption} from './render/kensington-east-course/prepare-course-option.ts';
import {eastFrontReveal} from './render/kensington-east-buildings/near-frontages.ts';
import type {Prepared as EastPreparedFaces} from './render/kensington-east-buildings/prepare-clean-facades.ts';
import type {qualifyEastDistrict} from './render/kensington-east-district/qualify-district-material.ts';
import {KENSINGTON_MAPLE_DEPARTURE,EAST_KENSINGTON_GABLES_REVIEW} from './sim/places.ts';
import {makeMapleFlightSeat} from './render/maple-lane/maple-flight-seat.ts';
import {makeRoadFinishSession} from './render/maple-lane/road-finish/road-finish-session.ts';
import {type Offer as MapleRoadOffer} from './render/maple-lane/road-finish/dual-maple-draw.ts';
import {type Offer as MapleGroundOffer} from './render/maple-lane/ground-light/shared-maple-paint.ts';
import {captureEastGroundAndRoad,type Offer as EastStreetOffer} from './render/kensington-east-light/east-ground-and-road.ts';
import {makeGroundFinishSession} from './render/maple-lane/ground-light/ground-flight-session.ts';
import {reviewedGroundTexturePolicy} from './render/maple-lane/ground-light/reviewed-stock-epoch.ts';

import {ResidentialStreetSeat} from './render/queens-north-street/street-seat.ts';
import {NORTH_STREET_ROUTE,type NorthStreetSource} from './render/queens-north-street/source.ts';
import {sourisViewport} from './render/souris-harbour/viewport.ts';
import {streetHostBox} from './render/queens-harbour-walls/street-raster-size.ts';
import {classifyStreetRaster} from './render/queens-harbour-walls/desktop-raster.ts';
import {prepareQueensReturn} from './render/queens-harbour-walls/return.ts';
import {QueensApronSeat} from './render/queens-parking-apron/seat.ts';
import {QueensQuietRoadSeat} from './render/queens-road-finish/seat.ts';
import {QueensWallSeat} from './render/queens-harbour-walls/seat.ts';
import {reviewedSummerFour} from './render/summerside-block/review.ts';
import {reviewedSummerApron31} from './render/summerside-apron31/review.ts';
import {ApronSeat,type Phase as Apron31Phase} from './render/summerside-apron31/apron-seat.ts';
import {apron31Strength} from './render/summerside-apron31/strength.ts';
import type {SummersideBlock} from './render/summerside-block/session.ts';
import {reviewedSummerFacade} from './render/summerside-building/review.ts';
import {SummersideFacade,type WaterfrontBuildingSource} from './render/summerside-building/session.ts';
import {SpinnakersStreet,SPINNAKERS_STREET_ROUTE,SPINNAKERS_STREET_PROJECTION} from './render/summerside-street-grade/session.ts';
import type {SourisContactSession} from './render/souris-harbour-contact/session.ts';
import {CAP44_ROUTE,CharlottetownCap44} from './render/charlottetown-cap44/session.ts';
import {charlottetownRaster,charlottetownRasterLatch} from './render/charlottetown-cap44/viewport.ts';
import {reviewedSourisRoadside} from './render/souris-harbour-roadside/reviewed.ts';
import type {RoadsidePaint} from './render/souris-harbour-roadside/roadside-frame.ts';
import {SourisHarbourSession} from './render/souris-harbour/session.ts';
import {SourisCornerSession} from './render/souris-road-join/session.ts';
import {SourisJunctionPavement} from './render/souris-road-join/junction/session.ts';
import {SOURIS_JOIN_PROJECTION,SOURIS_JOIN_ROUTE} from './render/souris-road-join/geometry.ts';
import {optionalRoadAdmission} from './render/oleary-pavement/road-admission.ts';
import {makeOlearyServiceLink} from './render/oleary-service-link/candidate.ts';
import {allowsStandardSide4,Side4Session,SOURIS_SIDE4_ROUTE} from './render/souris-side4/side4-policy.ts';
import type {CurrentSide4Offer,PreparedSide4} from './render/souris-side4/assembled-side4.mjs';
import {hasSourisWestRoadReview} from './render/souris-west-road/review.ts';
import {makeSourisWestRoadSession} from './render/souris-west-road/session.ts';
import {makeHarbourviewSession} from './render/harbourview-wear/harbourview-session.ts';
import{makeRusticoTimberSession}from'./render/rustico-timber-finish/session.ts';
import{lendOriginalOpaqueRows,capturePristineOpaqueSort}from'./render/rustico-timber-finish/shared-post-sort-loan.ts';
import {SourisCivicRoutePreview,sourisCivicFrontOption,SOURIS_CIVIC_ROUTE} from './render/souris-civic-route-preview.ts';
import {PrinceStandardSweep} from './render/prince-grassland/standard-sweep.ts';
import {forestViewportDeviceStillMatches,forestViewportMode} from './render/georgetown-woodland-air/viewport.ts';
import {georgetownAirOption,GEORGETOWN_AIR_ROUTE,GEORGETOWN_AIR_LABEL} from './render/georgetown-woodland-air/option.ts';
import type {GeorgetownWoodlandAir} from './render/georgetown-woodland-air/controller.ts';
import {seacowClayOptions,SEACOW_CLAY_ROUTE,SEACOW_CLAY_LABEL} from './render/seacow-clay-preview/option.ts';
import type {SeacowClayPreview} from './render/seacow-clay-preview/controller.ts';
import {standardKingsFieldShoulder} from './app/scenery-profile.ts';
import {CYYG10_GROUND_SITE,cyyg10BlocksRequested,cyyg10Registration} from './render/cyyg10-white-blocks.ts';
import {ELMIRA_STATION_SITE,elmiraRequested} from './render/elmira-station/site.ts';
import{mappedCrossingsRequested}from'./render/mapped-crossings.ts';
import {WRIGHTS_FRONT_SITE,wrightsFront} from './render/wrights-front-seat.ts';
import {mountVictoriaGroup} from './render/victoria-canopy/mount.ts';
import {VICTORIA_LIGHT_SITE,victoriaAtlas,victoriaMuseum,victoriaStandard} from './render/victoria-light/mount.ts';
import {woodDryGradeOption} from './app/wood-dry-grade-option.ts';
import {tignishRoofRequested} from './render/tignish-neighbour-roofs.ts';
import {HANGAR9_ROUTE,hangar9Consent,hangar9StockSearch} from './app/hangar9-preview-option.ts';
import {Hangar9Preview} from './render/hangar9-preview.ts';
import {EAST_RIM_ROUTE,eastRimConsent,eastRimStockSearch,eastRoofChoice} from './app/east-roof-rim-option.ts';
import type {EastRimOwner,EastRimPreview} from './render/east-roof-rim-preview.ts';
import {RAIL_SHINGLE_ROUTE,railShingleConsent,railShingleStockSearch} from './app/rail-shingle-option.ts';
import type {RailShinglePreview} from './render/rail-shingle-preview.ts';
import {northCapeLightOption,NORTH_CAPE_LIGHT_ROUTE,NORTH_CAPE_LIGHT_SITE,NORTH_CAPE_LIGHT_LABEL,withoutNorthCapeLightStock,withoutNorthCapeLightTokens,retainNorthCapeLightStock} from './app/north-cape-light-option.ts';
import { eastPointWallOption, makeEastPointWallPreview } from './render/east-wall-preview.ts';
import {BASIN_CANNERY_ROUTE,basinCanneryFinishConsent,withoutBasinCanneryToken} from './app/basin-cannery-option.ts';
import {basinStandardCoastOption} from './app/basin-standard-coast-option.ts';
import type {BasinCanneryFinish} from './render/basin-cannery-finish.ts';
import {SeawardRoofLease,SEAWARD_ROUTE,standardSeawardRoof} from './render/quartermaster-seaward/lease.ts';
import {standardSourisKnightRequested} from './app/scenery-profile.ts';
import {kingsDunesFieldPassRequested} from './app/scenery-profile.ts';
import {CAVENDISH_STANDARD_WATER_ROUTE,standardCavendishWaterRequested} from './app/scenery-profile.ts';
import type {CavendishWaterSeat} from './render/cavendish-water-seat.ts';
import {supportsOpaqueCoverage} from './render/opaque-coverage-alpha.ts';
import {supportsOpaqueCanopyCoverage} from './render/canopy-coverage-alpha.ts';
import {DispatchStand,dispatchStandPlan} from './render/dispatch-stand-height.ts';
import {QUEENS_DISPATCH_STAND,queensDispatchStandProfile} from './render/queens-dispatch-contract.ts';
import {standardDispatchWoodlandRequested} from './app/scenery-profile.ts';
import {verifiedPrinceOverview} from './render/prince-grassland/source.ts';
import {northCapeStandOption} from './app/north-cape-stand-option.ts';
import {northCapeVisitorOption} from './app/north-cape-visitor-option.ts';
import {supportedVisitorViewport} from './render/north-cape-visitor-steel/viewport.ts';
import type {NorthCapeStandReview} from './render/north-cape-stand/review.ts';
import {olearyLinkPrograms} from './render/oleary-railway/program-gate.ts';
import {olearyIndustrialDry} from './render/oleary-railway/industrial-seat.ts';
import {standardWharfLoader,standardWharfRequested} from './render/spinnakers-standard.ts';
import {olearyCloseCamera,olearyGradeCenter,olearySiteAllows} from './render/oleary-railway/authority.ts';
import {princeSkyBudget} from './render/prince-roof-sky-budget.ts';
import {standardPrinceSurveyRoof,standardPrinceRoofContact} from './app/scenery-profile.ts';
import {PASTURE,PanmurePastureFlight} from './render/panmure-pasture/flight.ts';
import {standardPanmurePastureRequested} from './app/scenery-profile.ts';
import {StandardNearshore} from './render/nearshore-standard.ts';
import {StandardMeadow,standardLandAtlasMatches} from './render/meadow-standard.ts';
import {StandardBasinSand} from './render/basin-head-sand.ts';
import {RegionalCanopies} from './render/regional-canopy/controller.ts';
import {REGIONAL_STANDS} from './render/regional-canopy/spec.ts';
import {regionalBase,regionalLayers} from './render/regional-canopy/ground.ts';
import {REGIONAL_CANOPY_DEPARTURES} from './render/regional-canopy/departures.ts';
import {POINT_PRIM_DEPARTURE,pointPrimBase,pointPrimLayers,pointPrimRequested,pointPrimDepartureAvailable} from './render/point-prim/admit.ts';
import {PointPrimFlight} from './render/point-prim/flight.ts';
import {IndianRiverDeparture} from './app/indian-river-departure.ts';
import {OpticalDeparture} from './app/optical-departure.ts';
import {QUAY_ROUTE,quartermasterQuayRequested} from './render/quartermaster-quay/finish.ts';
import {prepareQuartermasterQuay} from './render/quartermaster-quay/lease.ts';
import {PRINCE_LOW_FIELD_ROUTE,PRINCE_LOW_FIELD_TILE,withinPrinceLowField} from './render/prince-low-field-scope.ts';
import type {PrinceLowFieldView} from './render/prince-low-standard-field.ts';
import type {LiveIndianRiverCohort} from './render/indian-river/standard-cohort.ts';
import {authenticateSummersideFrontage,SUMMERSIDE_FRONTAGE_ROOT,summersideFrontageCompatible} from './render/summerside-open-ground.ts';
import {downtownSceneryCompatible} from './render/summerside-roof-source.ts';
import {aerialPerspectiveRequested,loadAerialModule} from './render/aerial-profile.ts';
import {sourisEastGround} from './render/souris-east/ground.ts';
import {shoreToneRequested} from './render/shore-tone.ts';
import {townWallMode,TOWN_WALL_CORE_AREAS} from './render/town-wall-optics.ts';
import {nearshoreFoamRequested} from './render/nearshore-foam.ts';
import {stDavidsRequested,stDavidsGround,stDavidsStandardRequested,standardStDavidsGround} from './render/st-davids/admit.ts';
import {ST_DAVIDS} from './render/st-davids/source.generated.ts';
import {GEORGETOWN_GROUND_SUN} from './render/st-davids/ground-sun.generated.ts';
import {georgetownSunMatches} from './render/st-davids/ground-sun.ts';
import {railRequested,railGround,railStandardRequested,standardRailGround} from './render/summerside-station/admit.ts';
import {SUMMERSIDE_STATION as RAIL} from './render/summerside-station/source.generated.ts';
import {DUNE_RELIEF} from './sim/dune-relief.generated.ts';
import {GREEN_GABLES_BARN as BARN} from './render/green-gables-barn-spec.ts';
import {CANOPY_FENCE} from './render/canopy-fence.generated.ts';
import {WORLD_COLS,WORLD_ROWS,SURVEY_LOD} from './sim/coastal-terrain.ts';
import {KINGS_DRY_CROWN} from './sim/kings-dry-crown.generated.ts';
import {kingsDryCrownHedges,kingsDryCrownInterior,kingsDryCrownRequested,kingsDryCrownSources,kingsDryCrownTerrainSources} from './sim/kings-dry-crown.ts';
import {HOG_WEST_GRADE} from './sim/hog-west-grade.generated.ts';
import {pinnedHogBuildingIndex} from './sim/hog-west-grade.ts';
import {loadHogPhoto,matchesHogPhoto,hogInfrastructureMatches,loadWestDuneOptics} from './render/hog-photo.ts';
import {CHURCH_SUN_MASK} from './render/indian-river/church-sun.generated.ts';
import {loadChurchGroundSun} from './render/indian-river/church-ground-sun.ts';
import {INDIAN_RIVER_GRADE} from './sim/indian-river-grade.generated.ts';
import {churchLandSource} from './render/indian-river/indian-river-guard.ts';
import {fetchGrassStudy,grassSourceAllows,provinceGrass} from './render/province-grass.ts';
import {GRASS_SOURCE_PINS} from './render/province-grass.generated.ts';
import {DRY_FRAME} from './render/dry-coast/soil.ts';
import {RUSTICO_GRADE} from './sim/rustico-grade.generated.ts';
import {loadGablesFairway,fairwayAtlasMatches,fairwayGeometryMatches} from './render/gables-fairway.ts';
import {gablesGravelAtlasMatches,gablesGravelGeometryMatches} from './render/gables-gravel.ts';
import {greenGablesBarnRequested,greenGablesBarnAtlasMatches,greenGablesBarnGate,greenGablesBarnStandardRequested,greenGablesBarnStandardGate} from './render/green-gables-barn-gate.ts';
import {GABLES_GRADE} from './sim/gables-grade.generated.ts';
import {BEACON_GRADE,BEACON_RECEIVERS} from './sim/beaconsfield-grade.generated.ts';
import {beaconsfieldGradeRequested} from './sim/beaconsfield-grade-admit.ts';
import type {MuseumShadowDelta} from './render/beaconsfield-grade/receiver.ts';
import {gradeAtlasMatches,loadBoundedGrade} from './sim/bounded-grade.ts';
import {CAVENDISH_WATER_CORE as DUNELANDS} from './sim/cavendish-water-core.generated.ts';
import {cavendishAtlasMatches,loadCavendishWaterCore} from './sim/cavendish-water-core.ts';
import {GREEN_GABLES_REVIEW as GABLES} from './render/green-gables-review-spec.ts';
import {FIELD_SITE_PINS} from './render/province-fields.generated.ts';
import {fetchProvinceDirectory,provinceFields,fieldLayersMatch} from './render/province-fields.ts';
import {cropFieldAtlasMatches,loadFieldPilot,loadFieldRelief} from './render/fields-pilot.ts';
import {georgetownSchoolWallNear} from './render/school-wall-finish.ts';
import {regionalCanopyRequested,standardRegionalCanopyRequested,sceneryDeparture,sceneryOptions,sceneryReviewBlock,NEW_GLASGOW_ROOF_STOCK,withoutNewGlasgowRoofStock,newGlasgowRoofToneRequested,rusticoHarbourRoofRequested,standardRusticoNeighbourRequested,sourisWestFacingRequested,olearyAccessRoofRequested,olearyCompoundRoofsRequested,georgetownSchoolWallsRequested} from './app/scenery-profile.ts';
import type {NorthCapeScenery} from './render/north-cape.ts';
import {NORTH_CAPE_SITES} from './render/north-cape-shadow.ts';
import {northCapeMode,northCapeAtlas,NorthCapeStream,NORTH_CAPE_COVER_DECODED_SHA} from './render/north-cape-stream.ts';
import {buildNorthBaywalk} from './render/north-baywalk.ts';
import {loadBaywalkCourt,BAYWALK_ROAD_SHA,BAYWALK_ROAD_ORDINAL,BAYWALK_ROAD_FLAGS} from './sim/baywalk-native.ts';
import {loadSpinnakersDeck,buildSpinnakersDeck,spinnakersDeckSurface} from './render/spinnakers-deck.ts';
import {createBasinCannery} from './render/basin-cannery.ts';
import {createBasinFootbridge} from './render/basin-footbridge.ts';
import {createBasinWharf} from './render/basin-wharf.ts';
import {ReliefPacks} from './sim/relief-pack.ts';
import { DIALS, dialAngle } from './render/instruments.ts';
import { equivalentAirspeed } from './sim/aerodynamics.ts';
import * as THREE from 'three';
import {hasIndependentOlearyExteriorApproval} from './render/oleary-inboard/admission.ts';
import {hasOlearyGroundContact,PAIR_FIELD} from './render/oleary-ground/admission.ts';
import {OlearyTwoExteriorSeat} from './render/oleary-inboard/lifecycle.ts';
import {loadBowleyPond} from './sim/bowley-pond.ts';
import { loadAtlas, World } from './render/world.ts';
import { loadForestHeights } from './sim/forest-heights.ts';
import { HedgeStream } from './sim/hedge-stream.ts';
import { ForestStream } from './sim/forest-stream.ts';
import {project as projectSite} from './sim/geo.ts';
import { createAircraft } from './render/aircraft.ts';
import { AircraftRunwayDepth } from './render/runway-aircraft-depth.ts';
import { addMainland } from './render/mainland.ts';
import {OCEAN_Y,type Terrain} from './sim/terrain.ts';
import { addLighthouseScenery } from './render/lighthouses.ts';
import { addBasilica } from './render/basilica.ts';
import { basilicaSiteSupports, mountBasilicaStudy } from './render/basilica-study-seat.ts';
import {DALVAY,DALVAY_STANDARD_RANGE,dalvaySiteSupports} from './render/dalvay-exterior-seat.ts';
import {SEACOW,seacowSiteSupports} from './render/seacow-exterior-seat.ts';
import {seacowDefaultFlight,standardSeacowExteriorRequested,foundersWestRequested,FOUNDERS_WEST_ROUTE,indianRiverLensState,indianRiverLensFlight,indianRiverCanCommit,standardIndianRiverRequested,INDIAN_RIVER_ROUTE,kingsRidgeLensState,kingsRidgeAirState,standardKingsRidgeRequested,KINGS_RIDGE_ROUTE,princeLandscapeState,standardPrinceLandscapeRequested,PRINCE_LANDSCAPE_ROUTE} from './app/scenery-profile.ts';
import {FOUNDERS_WEST} from './render/founders-west/authority.ts';
import {KNIGHT_SEAT,KNIGHT_STANDARD_ROUTE,knightGroundSupports} from './render/souris-knight-seat.ts';
import {olearyExteriorRequested,olearyIndustrialStudyRequested,olearyIndustrialStandardRequested,olearyStationStandardRequested,OLEARY_STANDARD_INDUSTRIAL_ROUTE,olearyWarehouseRequested,terminalWallPreviewRequested,dalvayWaterRequested,standardDalvayWaterRequested,DALVAY_STANDARD_ROUTE,dalvayExteriorRequested,dalvayGlazingRequested,standardDalvayExteriorRequested,dalvayDefaultFlight,sourisKnightRequested,seacowExteriorRequested,basilicaExteriorRequested,basilicaYardSunRequested} from './app/scenery-profile.ts';
import {regularRoadGround as basilicaGround} from './render/road-contact.ts';
import { addConfederationBridge } from './render/confederation.ts';
import {addQuartermasterDocks,loadQuartermasterDocks} from './render/quartermaster-docks.ts';
import { Vegetation } from './render/vegetation.ts';
import {mappedLaneCanopy,mappedLaneCanopyRequested} from './render/mapped-lane-canopy.ts';
import { Roads } from './render/roads.ts';
import { GravelSurfaceStudy } from './render/gravel-surface-study.ts';
import {loadSidewalks,Sidewalks} from './render/sidewalks.ts';
import {SIDEWALKS} from './render/sidewalks.generated.ts';
import {ConfederationTrail,confederationTrailRequested,confederationTerrainPins,confederationSceneryPins} from './render/confederation-trail.ts';
import {loadParkingSurfaces,ParkingSurfaces} from './render/parking-surfaces.ts';
import {MAPPED_PARKING} from './render/parking-surfaces.generated.ts';
import { Buildings } from './render/buildings.ts';
import { Input } from './app/input.ts';
import { EngineSound } from './app/sound.ts';
import { UI, bootUI, loadMsg, failUI } from './app/ui.ts';
import {windmillOmegaRadS} from './sim/windmilling.ts';
import { spawn, step, setEngineOut, FIXED_STEP } from './sim/flight.ts';
import { CAPITAL_NORTH_ROOFS_DEPARTURE, TIGNISH_NEIGHBOUR_ROOF_DEPARTURE, KINGS_MAPPED_FARMLAND_DEPARTURE, PRINCE_MAPPED_FARMLAND_DEPARTURE, WOOD_ISLANDS_HARBOUR_DEPARTURE, MONTAGUE_BRIDGE_DEPARTURE, NEW_GLASGOW_FIELD_EDGE_DEPARTURE, NEW_GLASGOW_RIVER_CLYDE_DEPARTURE, RUNWAYS, SITES as STOCK_SITES } from './sim/places.ts';
import { CAPE_EGMONT_COASTAL_DEPARTURE } from './sim/places.ts';
import { DALTON_CAMPUS_LABEL, DALTON_CAMPUS_ROUTE, daltonCampusReloadFallback, daltonCampusRequested,
 daltonCampusSiteAdmitted, daltonCampusTakeReady } from './app/dalton-campus-option.ts';
import { clamp, RAD, geographic } from './sim/geo.ts';
import {observerView} from './sim/observer-view.ts';
import {duneSandRequested,standardDuneReliefRequested,shoreFoamDetailRequested,orbyClosureRequested,canopyLightRequested,standardDuneGrassRequested,explicitDuneGrassRequested,standardBasinSandRequested,standardMeadowRequested,standardGravelSurfaceRequested,standardMiscoucheRequested,standardNearshoreRequested,standardOpenCoastRequested,standardOpenRipplesRequested,forestFloorProfile,standardTracadieOrtho,standardCountyOrtho,standardInlandOrtho,coastalMarshRequested} from './app/scenery-profile.ts';
import {verifyDecodedCover} from './sim/cover-proof.ts';
import {MappedFieldPass,QUEENS_MAPPED_PASS,PRINCE_MAPPED_PASS,KINGS_DUNES_MAPPED_PASS} from './render/kings-field-pass.ts';
import {kingsFieldPassRequested,queensFieldPassRequested,princeFieldPassRequested,standardPrinceLowFieldRequested} from './app/scenery-profile.ts';
import {SourisWetCurtain} from './render/souris-wet-curtain.ts';
import {standardRegionalWind,standardSourisShoreline,runway03PavementRequested,summersideRunwayPavementRequested,aircraftRunwayCastRequested,bordenCoastRequested,capeTryonRockRequested,capeTryonSkySeatRequested,capeTryonSkySeatStandardQuery,capeTryonSkySeatStandardDraw,withoutCapeTryonSkySeatStock,CAPE_TRYON_SKY_SEAT_STOCK} from './app/scenery-profile.ts';
import {RegionalWindStream} from './render/regional-wind-stream.ts';
import {RusticoStandardFlight,RUSTICO_LIGHT_ROUTE,standardRusticoLayers} from './render/north-rustico/flight.ts';
import {standardRusticoLighthouseRequested} from './app/scenery-profile.ts';
import {standardGreenGablesHouseRequested} from './app/scenery-profile.ts';
import {bowleyCoreRequested} from './app/scenery-profile.ts';
import {woodShorePreviewOption} from './app/wood-shore-preview-option.ts';
import {MONTAGUE_CIVIC_SITE,MONTAGUE_CIVIC_LABEL,montagueCivicRasterDimensions,montagueCivicRequested,montagueCivicSiteAdmitted} from './app/montague-civic-option.ts';
import {localBuildingShadowOption,localBuildingShadowRuntimeSearch,localBuildingShadowSupported} from './app/local-building-shadow-option.ts';
import './app/style.css';
bootUI();
function makeRenderer(){
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({canvas:document.querySelector<HTMLCanvasElement>('#world')!,antialias:true,alpha:false,logarithmicDepthBuffer:true,powerPreference:'high-performance'});}
 catch{throw Error('WebGL 2 is required. Enable hardware acceleration or open this page in a WebGL 2 browser.');}
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 return renderer;
}
import {envelopeRoute as ORDINARY_V2_SITE,observeEnvelopeOption} from './ordinary-flight/product-option.ts';
import {pickGeorgetownPreviewViewport} from './ordinary-flight/preview-viewport.ts';
import {mayTryStandardEnvelope,standardEnvelopeSearch,StandardEnvelopeAttempt} from './ordinary-flight/standard-option.ts';
async function run(){
 const productProfile=observeEnvelopeOption(location.search);
 const ordinaryViewport=pickGeorgetownPreviewViewport(innerWidth,innerHeight,devicePixelRatio);
 const enabledModules=productProfile.chosen&&ordinaryViewport?await Promise.all([
  import('./ordinary-flight/owner.ts'),import('./ordinary-flight/product-seat.ts')
 ]).catch(()=>undefined):undefined;
 const ordinaryGrant=!!enabledModules;
 const standardEnvelopeURL=location.search;
 const standardEnvelope=ordinaryViewport&&!ordinaryGrant&&standardEnvelopeSearch(standardEnvelopeURL)?new StandardEnvelopeAttempt():undefined;
 let standardModules:typeof enabledModules,standardModuleJob:Promise<typeof enabledModules>|undefined;
 const loadStandardEnvelope=()=>standardModuleJob??=(Promise.all([
  import('./ordinary-flight/owner.ts'),import('./ordinary-flight/product-seat.ts')
 ]).then(modules=>(standardModules=modules)).catch(()=>undefined));
 // Bookmarked Standard starts fetching alongside the world, never in its critical path.
 if(standardEnvelope&&new URLSearchParams(location.search).get('departure')===ORDINARY_V2_SITE)void loadStandardEnvelope();
 let normalEnvelopeBegin:(trusted:boolean,site:number)=>void=()=>{};
 let ordinaryBegin:(trusted:boolean)=>boolean=()=>false;
 let ordinaryClose:()=>void=()=>{};
 let ordinaryPreviewFeedback:HTMLElement|undefined;
 // Strip only our exact authorized literal flag inside the inherited
 // scenery graph; the URL and original rejected requests stay unchanged.
 const frontChoice=sourisCivicFrontOption(productProfile.internalStockSearch);
 const originalSearch=frontChoice.stockSearch,localShadow=localBuildingShadowOption(originalSearch);
 // Probe the same renderer early only for an admitted UI preview. Stock and
 // legacy retain their existing setup order; all old selectors see one profile.
 const shadowRenderer=localShadow.requested?makeRenderer():undefined;
 const incomingSearch=localBuildingShadowRuntimeSearch(localShadow,shadowRenderer?.capabilities.maxTextureSize??0);
 const capeVisitorOption=northCapeVisitorOption(incomingSearch),
  basinCoastOption=basinStandardCoastOption(capeVisitorOption.peerSearch);
 const daltonAsked=daltonCampusRequested(originalSearch),civicAsked=montagueCivicRequested(originalSearch);
 const tryonSearch=withoutNorthCapeLightStock(basinCoastOption.peerSearch),seatQuery=new URLSearchParams(tryonSearch);
 const seatStock=seatQuery.has(CAPE_TRYON_SKY_SEAT_STOCK),peerSearch=withoutCapeTryonSkySeatStock(tryonSearch);
 const forestAir=georgetownAirOption(peerSearch),forestBase=forestAir.requested?forestAir.stockSearch:peerSearch;
 const seacowClaySearch=forestBase,seacowClayOption=seacowClayOptions(seacowClaySearch);
 const woodDryOption=woodDryGradeOption(seacowClayOption.requested?seacowClayOption.stockSearch:forestBase);
 const woodShoreOption=woodShorePreviewOption(woodDryOption.stockSearch);
 const roofToneVeto=new URLSearchParams(peerSearch).has(NEW_GLASGOW_ROOF_STOCK);
 const rawScenerySearch=withoutNewGlasgowRoofStock(woodShoreOption.stockSearch);
 const eastWallOption=eastPointWallOption(rawScenerySearch),lightOption=northCapeLightOption(basinCoastOption.peerSearch),
  basinFinishAsked=basinCanneryFinishConsent(rawScenerySearch);
 // Decide consent independently on the original query. Only the stock
 // projection is passed through the owner-specific removals.
 const eastRimAsked=eastRimConsent(rawScenerySearch);
 const railShingleAsked=railShingleConsent(rawScenerySearch);
 const hangar9Asked=hangar9Consent(peerSearch);
 const standardSearch=hangar9StockSearch(railShingleStockSearch(eastRimStockSearch(withoutBasinCanneryToken(withoutNorthCapeLightTokens(eastWallOption.stockSearch)))));
 const standardURL=new URL(location.href),landmarkURL=new URL(location.href);
 if(basinCoastOption.selected||capeVisitorOption.requested)landmarkURL.search=basinCoastOption.peerSearch;
 if(!localShadow.requested&&standardSearch!==originalSearch)standardURL.search=standardSearch;
 if(roofToneVeto)standardURL.searchParams.set(NEW_GLASGOW_ROOF_STOCK,'');
 if(seatStock)standardURL.searchParams.set(CAPE_TRYON_SKY_SEAT_STOCK,'');
 const withLightStock=retainNorthCapeLightStock(standardURL.search,originalSearch);
 if(withLightStock!==standardURL.search)standardURL.search=withLightStock;
 const datedCapeStand=northCapeStandOption(standardSearch);
 const options=sceneryOptions(datedCapeStand.stockSearch),showBuildingShadows=options.has('buildingShadows');
 const reviewCapeSky=!seatStock&&capeTryonSkySeatRequested(options),
  standardCapeSky=capeTryonSkySeatStandardQuery(seatQuery);
 // Keep the same Point Prim approach in Standard and in its stock comparison.
 const pointPrimSites=pointPrimDepartureAvailable(options)?[...STOCK_SITES,POINT_PRIM_DEPARTURE]:STOCK_SITES;
 const SITES=[...pointPrimSites,...REGIONAL_CANOPY_DEPARTURES,KINGS_MAPPED_FARMLAND_DEPARTURE,PRINCE_MAPPED_FARMLAND_DEPARTURE,WOOD_ISLANDS_HARBOUR_DEPARTURE];
 const wantsPointPrim=pointPrimRequested(options);
 let woodSkyAddon:Readonly<{runtime:typeof import('./render/wood-sky-optional-runtime.ts');
  bounds:import('./render/wood-stock-shadow-bounds.ts').WoodStockShadowBounds}>|undefined;
 if(woodShoreOption.allowed&&!new URLSearchParams(peerSearch).has('woodIslandsDryGrade'))void import('./render/wood-sky-optional-runtime.ts').then(runtime=>{
  woodSkyAddon={runtime,bounds:new runtime.WoodStockShadowBounds()};
 }).catch(()=>{/** The optional route always remains flyable with stock scenery. */});

 const standardBreakers=shoreFoamDetailRequested(options);
 const directionalCanopy=canopyLightRequested(options);
 const capeMode=northCapeMode(options),capeExplicit=capeMode==='explicit';
 const explicitCapeModule=capeExplicit?loadAerialModule(()=>import('./render/north-cape.ts')):undefined;
 const standardTracadie=standardTracadieOrtho(options),standardCounties=standardCountyOrtho(options);
 const inlandOrtho=standardInlandOrtho(options);
 const orthoJob=standardTracadie||standardCounties||inlandOrtho||(options.has('orthophotoSeamStudy')&&options.get('scenery')!=='detail')?
   loadAerialModule(()=>import('./render/orthophoto-seams.ts')):undefined;
 const daylightWanted=aerialPerspectiveRequested(options);
 const daylightJob=daylightWanted?loadAerialModule(()=>import('./render/aerial-perspective-lab.ts')):undefined;
 const railAsked=railRequested(options),stDavidsAsked=stDavidsRequested(options);
 const frontageAllowed=summersideFrontageCompatible(options);
 let frontageProbe=false,frontageArmed=false;
 const tryMappedLaneCanopy=mappedLaneCanopyRequested(options),tryNearshoreFoam=nearshoreFoamRequested(options);
 const renderer=shadowRenderer??makeRenderer();
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(53,innerWidth/innerHeight,.08,350000),cameraUp=new THREE.Vector3(0,1,0);
 const hangar9Apron=hangar9Asked?new Hangar9Preview(renderer,scene,camera,olearyLinkPrograms(renderer,camera,scene,1,false,7400)):undefined;
 if(hangar9Apron)renderer.domElement.addEventListener('webglcontextlost',()=>hangar9Apron.invalidate());
 const seawardRoof=standardSeawardRoof(new URLSearchParams(standardSearch))?
  new SeawardRoofLease(renderer,scene,camera,
   async()=>await verifyDecodedCover(cover)===CANOPY_FENCE.pins.coverDecoded,
   olearyLinkPrograms(renderer,camera,scene,1,false,7400),
   (frame,lon,lat)=>{
    const route=SITES[activeSite],site=projectSite(lon,lat);
    return route?.id===SEAWARD_ROUTE&&route.lon===lon&&route.lat===lat&&route.height===115&&route.heading===34&&
     frame.x===site.x&&frame.z===site.z&&frame.heading===34*Math.PI/180;
   },()=>seawardFrame()):undefined;
 const woodland=loadForestHeights(import.meta.env.BASE_URL),forestStream=new ForestStream(import.meta.env.BASE_URL),hedgeStream=new HedgeStream(import.meta.env.BASE_URL);
 const gl=renderer.getContext();
 const crownAsked=options.has('woodlandCrownBase')&&!sceneryReviewBlock('woodlandCrownBase',options)&&
   options.has('woodland3D')&&gl.getParameter(gl.SAMPLES)>=2;
 const crownDeparture=crownAsked?sceneryDeparture(standardSearch,SITES.map(s=>s.id)):0;
 const miscoucheStart=options.get('departure')==='miscouche-woodlot-pass'?
  SITES.find(q=>q.id==='miscouche-woodlot-pass'):undefined;
 const regionalStart=REGIONAL_CANOPY_DEPARTURES.find(q=>q.id===options.get('departure'));
 // Seed the existing bounded woodland warm-up at the bookmarked flight
 // rather than Cavendish. Already-submitted crowns remain untouched.
 const bookmark=options.get('departure');
 const directDeparture=bookmark===CAPE_EGMONT_COASTAL_DEPARTURE.id?
  CAPE_EGMONT_COASTAL_DEPARTURE:SITES.find(q=>q.id===bookmark);
 const victorianOnly=location.search==='?departure=kensington-victorian-close-review'&&
  location.protocol==='http:'&&location.hostname==='127.0.0.1'&&!location.hash;
 const victorianStock={"id":"kensington-victorian-close-review","name":"Kensington \u00b7 Victorian house close review","region":"Prince County","lon":-63.63946778814822,"lat":46.43770390067294,"heading":179,"height":25,"note":"Private screenshot forecast. Virtual simulator flight, not a navigational route."};
 const originalBookmark=victorianOnly?victorianStock:
 bookmark===EAST_KENSINGTON_GABLES_REVIEW.id?EAST_KENSINGTON_GABLES_REVIEW:
  bookmark===KENSINGTON_MAPLE_DEPARTURE.id?KENSINGTON_MAPLE_DEPARTURE:directDeparture;
 const woodlandStart=crownDeparture?SITES[crownDeparture]:miscoucheStart??regionalStart??originalBookmark;
 const warmPoint=woodlandStart?projectSite(woodlandStart.lon,woodlandStart.lat):undefined;
 const startPoint=projectSite(SITES[0].lon,SITES[0].lat);
 // Do not warm the explicit approach using unverified terrain. The left
 // branch stays exactly the old bookmark behavior on every ordinary load.
 const warmForest=daltonAsked||civicAsked?undefined:forestStream.warm(warmPoint?.x??startPoint.x,warmPoint?.z??startPoint.z);
 const crownStream=crownAsked?new ForestStream(import.meta.env.BASE_URL,fetch,'crown'):undefined;
 if(crownStream){const p=warmPoint??startPoint;void crownStream.warm(p.x,p.z);}
 let crownX=Infinity,crownZ=Infinity;
 const cruiseCrownPrefetch=(x:number,z:number,agl:number)=>{
  if(!crownStream||agl>210||Math.hypot(x-crownX,z-crownZ)<420)return;
  crownX=x;crownZ=z;crownStream.update(x,z);
 };
 const worldBase=import.meta.env.BASE_URL+'world/';
 const hogJob=options.has('hogIslandPhotoStudy')&&!sceneryReviewBlock('hogIslandPhotoStudy',options)?loadHogPhoto(worldBase):undefined;
 const rollingAsked=options.has('seatedForestShadows')&&options.get('scenery')!=='detail'&&
  !['woodland3D','canopyLight','indianRiverReview','surveyRelief','inlandRelief','buildingShadows',
    'seatedRoads','northCapeWind','northRusticoLighthouseStudy','northRusticoSoil',
    'gablesGradeReview','greenGablesReview','greenGablesBarnReview','beaconsfieldReview','rusticoMassingReview','cavendishDetail','cavendishWaterReview','bowleySurveyPreview',
    'montagueFoundationPreview','basinChannel','northBaywalkPreview','spinnakersPreview','hogIslandPhotoStudy'].some(k=>options.has(k));
 const rollingLibrary=rollingAsked?import('./render/rolling-tree-shadows.ts').catch(()=>undefined):undefined;
 let rollingPreflight='off';
 if(rollingAsked)rollingPreflight='module';

 const grassCoastAsked=explicitDuneGrassRequested(options);
 const standardGrassCoast=standardDuneGrassRequested(options);
 const grassCoastJob=grassCoastAsked||standardGrassCoast?loadAerialModule(()=>import('./render/dune-grass-surface.ts')):undefined;
 const duneAsked=duneSandRequested(options);
 const duneModuleJob=duneAsked?loadAerialModule(()=>import('./render/dune-sand.ts')):undefined;
 const hogGroundAsked=options.has('hogIslandWestGround')&&!sceneryReviewBlock('hogIslandWestGround',options);
 const duneReliefAsked=!options.has('stockDuneRelief')&&options.has('duneReliefStudy')&&!sceneryReviewBlock('duneReliefStudy',options);
 const standardDuneRelief=standardDuneReliefRequested(options)&&String(SIDEWALKS.sha256)===CANOPY_FENCE.pins.sidewalk&&
  String(MAPPED_PARKING.sha256)===CANOPY_FENCE.pins.parking;
 const ridgePreview=kingsRidgeLensState(standardSearch).active;
 const standardRidge=standardKingsRidgeRequested(standardSearch)&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const standardRiver=standardIndianRiverRequested(standardSearch)&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const standardIndustrial=olearyIndustrialStandardRequested(new URLSearchParams(standardSearch))&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const standardOlearyStation=standardIndustrial&&olearyStationStandardRequested(new URLSearchParams(standardSearch));
 const princePreview=princeLandscapeState(standardSearch).active;
 const standardPrince=standardPrinceLandscapeRequested(standardSearch)&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const legacyKingsCrown=kingsDryCrownRequested(options);
 const crownGradeWanted=legacyKingsCrown||ridgePreview;
 const checkedGroundIndex=hogGroundAsked||duneReliefAsked?pinnedHogBuildingIndex(worldBase):undefined;
 const crownGradeJob=crownGradeWanted?Promise.all([loadBoundedGrade(KINGS_DRY_CROWN,worldBase),kingsDryCrownHedges(worldBase)]):undefined;
 const hogGroundJob=hogGroundAsked?Promise.all([loadBoundedGrade(HOG_WEST_GRADE,worldBase),checkedGroundIndex,loadWestDuneOptics(worldBase)]):undefined;
 const duneReliefJob=duneReliefAsked?Promise.all(DUNE_RELIEF.map(pin=>loadBoundedGrade(pin,worldBase))):undefined;
 const dockPack=loadQuartermasterDocks(worldBase),mappedSidewalks=loadSidewalks(worldBase),mappedParking=loadParkingSurfaces(worldBase);
 const useBasinBank=!options.has('noBasinBank');
 const localRiverLens=indianRiverLensState(standardSearch).active;
 const legacyChurch=options.has('indianRiverReview')&&!sceneryReviewBlock('indianRiverReview',options);
 const churchAsked=localRiverLens||legacyChurch;
 const churchSunJob=churchAsked&&CHURCH_SUN_MASK.gradeSha===INDIAN_RIVER_GRADE.sha256?loadChurchGroundSun(CHURCH_SUN_MASK,worldBase):undefined;
 const churchJob=churchAsked?Promise.all([loadBoundedGrade(INDIAN_RIVER_GRADE,worldBase),import('./render/indian-river/runtime.ts'),import('./render/indian-river/st-marys-shadows.ts')]).catch(()=>undefined):undefined;
 const useMontague=options.has('montagueFoundationPreview'),useBaywalk=options.has('spinnakersPreview')&&options.has('northBaywalkPreview');
 const preRoadJob=useMontague||useBaywalk||churchAsked||hogGroundAsked||duneReliefAsked||crownGradeWanted?Roads.prepareMontague():undefined;
 const montagueRoadJob=useMontague?preRoadJob:undefined;
 const spinnakersJob=options.has('spinnakersPreview')?loadSpinnakersDeck(worldBase):undefined;
 const civicBuildingJob=civicAsked?Buildings.prepareMontagueCivic():undefined;
 const preBuildingJob=civicBuildingJob??(useBaywalk?Buildings.prepareBaywalk():churchAsked?Buildings.prepareIndianRiver():
  crownGradeJob?.then(([make,hedges])=>make&&hedges?Buildings.prepareKingsDryCrown(fetch,ridgePreview?3300:1450):undefined));
 const baywalkJob=useBaywalk?Promise.all([loadBaywalkCourt(worldBase),spinnakersJob,preRoadJob,preBuildingJob])
  .then(([court,deck,road,buildings])=>court&&deck&&buildings&&road?.digest===BAYWALK_ROAD_SHA&&road.roads[BAYWALK_ROAD_ORDINAL]?.flags===BAYWALK_ROAD_FLAGS?
   {court,deck,road:road.roads[BAYWALK_ROAD_ORDINAL].points}:undefined):undefined;
 const tryBarn=greenGablesBarnRequested(options);
 const schoolFinishRequested=georgetownSchoolWallsRequested(options);
 const tryGreenGables=options.has('greenGablesReview')&&!sceneryReviewBlock('greenGablesReview',options);
 const provinceAllowed=options.has('provinceFieldsReview')&&!sceneryReviewBlock('provinceFieldsReview',options);
 const provinceJob=provinceAllowed?fetchProvinceDirectory(worldBase):undefined;
 const kingsFields=kingsFieldPassRequested(options)&&renderer.capabilities.maxTextures>=16?
   new MappedFieldPass(worldBase,renderer,scene,camera):undefined;
 const queensFields=queensFieldPassRequested(options)&&renderer.capabilities.maxTextures>=16?
   new MappedFieldPass(worldBase,renderer,scene,camera,QUEENS_MAPPED_PASS):undefined;
 const princeFields=princeFieldPassRequested(options)&&renderer.capabilities.maxTextures>=16?
   new MappedFieldPass(worldBase,renderer,scene,camera,PRINCE_MAPPED_PASS):undefined;
 const dunesFields=kingsDunesFieldPassRequested(new URLSearchParams(standardSearch))&&
  supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4&&renderer.capabilities.maxTextures>=16?
  new MappedFieldPass(worldBase,renderer,scene,camera,KINGS_DUNES_MAPPED_PASS):undefined;
 const routeFields=[kingsFields,queensFields,princeFields,dunesFields].filter(f=>f!==undefined);
 const grassRequested=options.has('sourceGrassStudy')&&!sceneryReviewBlock('sourceGrassStudy',options);
 const grassJob=grassRequested?fetchGrassStudy(worldBase):undefined;
 const fieldsJob=options.has('cropRowsReview')?loadFieldPilot(worldBase):undefined;
 // Province and three-site masks are separate choices. If both are requested
 // reuse the earlier choice's scan, never fetch it twice.
 const reliefJob=provinceAllowed?(fieldsJob?fieldsJob.then(p=>p??loadFieldRelief(worldBase)):loadFieldRelief(worldBase)):undefined;
 const ownersJob=provinceAllowed?import('./render/province-field-owners.ts')
  .then(m=>m.checkedFieldOwners(FIELD_SITE_PINS.owners)).catch(()=>false):undefined;
 const dunelandsCompatible=options.has('cavendishWaterReview')&&!sceneryReviewBlock('cavendishWaterReview',options);
 const dunelandsJob=dunelandsCompatible?loadCavendishWaterCore(DUNELANDS,worldBase):undefined;
 const tryTrail=options.has('gablesTrailReview')&&!options.has('surveyRelief')&&!options.has('inlandRelief');
 const tryGravel=options.has('gablesGravelReview')&&!options.has('surveyRelief')&&!options.has('inlandRelief');
 const fairwayJob=options.has('gablesFairwayReview')&&!options.has('surveyRelief')&&!options.has('inlandRelief')?loadGablesFairway(worldBase):undefined;
 const rusticoRequested=options.has('northRusticoLighthouseStudy')&&!sceneryReviewBlock('northRusticoLighthouseStudy',options);
 const rusticoJob=rusticoRequested?Promise.all([loadBoundedGrade(RUSTICO_GRADE,worldBase),import('./render/north-rustico/mount.ts')]).catch(()=>undefined):undefined;
 const museumAsked=beaconsfieldGradeRequested(options)&&gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=16;
 const gradeJob=options.has('gablesGradeReview')&&!options.has('surveyRelief')&&!options.has('inlandRelief')&&!showBuildingShadows?loadBoundedGrade(GABLES_GRADE,worldBase):undefined;
 const bowleyJob=bowleyCoreRequested(options)?loadBowleyPond(worldBase):undefined;
 const bowleyDefaultCore=!!bowleyJob&&!options.has('bowleySurveyPreview');
 const basinCoastHardware=basinCoastOption.requested&&renderer.capabilities.isWebGL2&&renderer.capabilities.logarithmicDepthBuffer&&
  !renderer.capabilities.reversedDepthBuffer&&renderer.capabilities.maxTextures>=16&&gl.getContextAttributes()?.depth===true&&
  !gl.isContextLost()&&gl.getParameter(gl.SAMPLES)===4;
 const basinCoastModule=basinCoastHardware?loadAerialModule(()=>import('./render/basin-standard-coast-boot.ts')):undefined;
 const {terrain,terrainSha,img,cover:originalCover,sky,certifiedSky,bench,southLake,sourisLighting,basinSand,bankGround:legacyBank,bowley}=await loadAtlas(
   loadMsg,options.has('inlandRelief'),options.has('basinSand'),useBasinBank&&options.has('basinChannel'),montagueRoadJob?.then(q=>!!q?.montagueVerified),options.has('basinWharf'),baywalkJob,bowleyJob,basinCoastHardware||tryMappedLaneCanopy||railAsked||stDavidsAsked||!!fieldsJob||provinceAllowed||tryGreenGables||tryBarn||!!dunelandsJob||!!gradeJob||museumAsked||!!rusticoJob||!!churchJob||!!grassJob||!!hogJob||!!hogGroundJob||tryGravel||tryTrail||!!fairwayJob||rollingAsked||duneReliefAsked||grassCoastAsked||crownGradeWanted||tryNearshoreFoam,daylightJob?async(url,decode)=>(await daylightJob)?.loadVerifiedAerialSky(url,decode):undefined);
 const basinCoast=await (await basinCoastModule)?.prepareBasinStandardCoast({enabled:!gl.isContextLost(),base:worldBase,
  terrain,terrainSha,cover:originalCover});
 const cover=basinCoast?.cover??originalCover,bankGround=basinCoast?.source??legacyBank;
 // Append only after the pinned road, cover and terrain have admitted the
 // same local foundation. The original province-wide route ordinals stay fixed.
 if(cover.montague)SITES.push(MONTAGUE_BRIDGE_DEPARTURE);
 // Keep the optional course coordinates and literal flag. Standard appends
 // just this one public course after the earlier choices, with no art import here.
 const capeLightAtlas=lightOption.route&&northCapeAtlas({...terrain.spec,sha:terrainSha},cover);
 const useVictoria=victoriaStandard(options)&&victoriaAtlas({terrain,cover},terrainSha,await verifyDecodedCover(cover));
 if(capeLightAtlas&&lightOption.explicit)SITES.push(NORTH_CAPE_LIGHT_SITE);
 SITES.push(NEW_GLASGOW_FIELD_EDGE_DEPARTURE,NEW_GLASGOW_RIVER_CLYDE_DEPARTURE, TIGNISH_NEIGHBOUR_ROOF_DEPARTURE, CAPITAL_NORTH_ROOFS_DEPARTURE);
 if(useVictoria)SITES.push(VICTORIA_LIGHT_SITE,WRIGHTS_FRONT_SITE);
 const useElmira=elmiraRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)&&await verifyDecodedCover(cover).catch(()=>undefined)===CANOPY_FENCE.pins.coverDecoded;
 if(useElmira)SITES.push(ELMIRA_STATION_SITE);
 const useCyyg10Blocks=cyyg10BlocksRequested(options)&&cyyg10Registration(RUNWAYS)&&standardLandAtlasMatches(terrain,terrainSha,cover);
 if(useCyyg10Blocks)SITES.push(CYYG10_GROUND_SITE);
 if(capeLightAtlas&&!lightOption.explicit)SITES.push(NORTH_CAPE_LIGHT_SITE);
 // Last in every stock/optional list; keep all existing departure ordinals.
 SITES.push(CAPE_EGMONT_COASTAL_DEPARTURE);
 const daltonStart=daltonAsked?projectSite(DALTON_CAMPUS_ROUTE.lon,DALTON_CAMPUS_ROUTE.lat):undefined;
 const daltonSite=!!daltonStart&&daltonCampusSiteAdmitted(
  standardLandAtlasMatches(terrain,terrainSha,cover),terrainSha,daltonStart.x,daltonStart.z,
  terrain.isLand(daltonStart.x,daltonStart.z)&&cover.distance(terrain,daltonStart.x,daltonStart.z)>0,
  terrain.meshElevation(daltonStart.x,daltonStart.z))&&
  await verifyDecodedCover(cover).catch(()=>undefined)===CANOPY_FENCE.pins.coverDecoded;
 if(daltonSite)SITES.push(DALTON_CAMPUS_ROUTE);
 const civicStart=civicAsked?projectSite(MONTAGUE_CIVIC_SITE.lon,MONTAGUE_CIVIC_SITE.lat):undefined;
 const civicSite=!!civicStart&&!cover.montague&&montagueCivicSiteAdmitted({terrainAndCover:standardLandAtlasMatches(terrain,terrainSha,cover)&&
  await verifyDecodedCover(cover).catch(()=>undefined)===CANOPY_FENCE.pins.coverDecoded,
  startOnLand:terrain.isLand(civicStart.x,civicStart.z)&&cover.distance(terrain,civicStart.x,civicStart.z)>0,
  ...civicStart,y:terrain.contactHeight(civicStart.x,civicStart.z,true)})&&!!await civicBuildingJob;
 if(civicSite)SITES.push(MONTAGUE_CIVIC_SITE);
 // Append only after all existing ordinary and optional departure ordinals.
 SITES.push(KENSINGTON_MAPLE_DEPARTURE);
 if(bookmark===EAST_KENSINGTON_GABLES_REVIEW.id)SITES.push(EAST_KENSINGTON_GABLES_REVIEW);
 if(victorianOnly)SITES.push(victorianStock);
 const daylightModule=await daylightJob;
 const daylight=certifiedSky?daylightModule?.verifiedAerialOptics(certifiedSky):undefined;
 if(daylight)daylight.gain.value=0; // Require both independently loaded horizon meshes.
 const useTrail=tryTrail&&gablesGravelAtlasMatches(terrainSha,cover.sourceSha,cover.sourceDecodedSha);
 const fairway=fairwayJob&&fairwayAtlasMatches(terrainSha,cover.sourceSha,cover.sourceDecodedSha)?await fairwayJob:undefined;
 const useGravel=tryGravel&&gablesGravelAtlasMatches(terrainSha,cover.sourceSha,cover.sourceDecodedSha);
 const useGrade=gradeJob&&gradeAtlasMatches(GABLES_GRADE,terrainSha,cover.sourceSha,cover.sourceDecodedSha)?await gradeJob:undefined;
 const grade=useGrade?.(terrain,(x,z)=>terrain.atlasElevation(x,z));
 const rusticoPair=rusticoJob&&gradeAtlasMatches(RUSTICO_GRADE,terrainSha,cover.sourceSha,cover.sourceDecodedSha)?await rusticoJob:undefined;
 const rusticoCohort=(()=>{
   try{
    const ground=rusticoPair?.[0]?.(terrain,(x,z)=>terrain.atlasElevation(x,z));
    if(!ground||!rusticoPair?.[1].prototypeRusticoFit(ground,terrain,cover))return;
    return {ground,art:rusticoPair[1].createRusticoExterior(ground)};
   }catch{return undefined;}
 })();
 const rusticoGround=rusticoCohort?.ground;
 const rusticoSoil=rusticoGround&&!options.has('legacyRusticoSoil')?rusticoGround:undefined;
 const context=renderer.getContext(),canTuft=!!rusticoSoil&&!options.has('noRusticoTufts')&&context.getParameter(context.SAMPLES)>=2;
 const dunelands=dunelandsJob&&cavendishAtlasMatches(DUNELANDS,terrainSha,cover.sourceSha,cover.sourceDecodedSha)?await dunelandsJob:undefined;
 const forestHeights=await woodland;
 if(civicAsked){
  const p=civicSite&&civicStart?civicStart:(warmPoint??startPoint);
  await forestStream.warm(p.x,p.z);
 }else if(daltonAsked){
  const p=daltonSite&&daltonStart?daltonStart:(warmPoint??startPoint);
  await forestStream.warm(p.x,p.z);
 }else await warmForest;
 const proposedFields=await fieldsJob;
 const fieldAtlas=cropFieldAtlasMatches(terrainSha,cover.sourceSha,cover.sourceDecodedSha);
 const cropFields=fieldAtlas?proposedFields:undefined;
 if(!cropFields)proposedFields?.discard();
 const [provinceReader,relief,owners]=await Promise.all([provinceJob,reliefJob,ownersJob]);
 const fieldStudy=provinceReader&&relief&&fieldAtlas&&owners?provinceFields(provinceReader,relief):undefined;
 if(!fieldStudy&&relief&&relief!==proposedFields)relief.discard();
 const grassReader=grassJob&&grassSourceAllows(terrainSha,cover.sourceSha,cover.sourceDecodedSha)?await grassJob:undefined;
 const grass=grassReader?provinceGrass(grassReader,options.has('sourceGrassNap')&&!options.has('cropRowsReview')&&!fieldStudy):undefined;
 const churchInputs=churchJob?await Promise.all([churchJob,preRoadJob,preBuildingJob,churchSunJob]):undefined;
 const churchCohort=(()=>{
  if(!churchInputs)return;
  const [gradeArt,road,owner,groundSun]=churchInputs;
  if(!gradeArt||!groundSun||!owner?.indianRiver||!churchLandSource(terrainSha,cover.sourceSha,cover.sourceDecodedSha,road?.digest))return;
  try{
   const ground=gradeArt[0]?.(terrain,(x,z)=>terrain.atlasElevation(x,z));
   if(ground)return {ground,art:gradeArt[1].prepareChurchArt(),shadowAdapter:gradeArt[2].StMarysShadows,groundSun};
  }catch{/** Never hide the stock owner when the optional scene cannot load. */}
 })();
 const hogGround=await (async()=>{
  if(!hogGroundJob)return;
  const [[make,verified,optics],road]=await Promise.all([hogGroundJob,preRoadJob]);
  if(make&&verified&&optics&&road?.digest===HOG_WEST_GRADE.roadSha256&&
     gradeAtlasMatches(HOG_WEST_GRADE,terrainSha,cover.sourceSha,cover.sourceDecodedSha))try{
   return {grade:make(terrain,(x,z)=>terrain.atlasElevation(x,z)),optics};
  }catch{/** Optional dry relief may never block the standard atlas. */}
  optics?.dispose();
 })();
 const duneLibrary=await duneModuleJob;
 const duneSand=duneLibrary?.duneSandAtlas(terrainSha,cover.sourceSha)?new duneLibrary.DuneSand(worldBase):undefined;
 const dunesGround=await (async()=>{
  if(!duneReliefJob)return [];
  const [makers,pinned,roads]=await Promise.all([duneReliefJob,checkedGroundIndex,preRoadJob]);
  if(!pinned||roads?.digest!==HOG_WEST_GRADE.roadSha256)return [];
  return makers.map((make,i)=>{
   const stamp=DUNE_RELIEF[i];
   if(!make||!gradeAtlasMatches(stamp,terrainSha,cover.sourceSha,cover.sourceDecodedSha))return;
   try{return make(terrain,(x,z)=>terrain.atlasElevation(x,z));}catch{return undefined;}
  });
 })();
 const grassCoastModule=await grassCoastJob;
 const grassCoastPin=grassCoastAsked?grassCoastModule?.duneGrassBase(terrainSha,cover.sourceSha,cover.sourceDecodedSha):
  grassCoastModule?.duneGrassBaseMetadata(terrainSha,cover.sourceSha,terrain,[cover.width,cover.height]);
 const grassCoast=grassCoastModule&&grassCoastPin?new grassCoastModule.DuneGrassSurface(worldBase,terrain,fetch,
  standardGrassCoast?new Set(['18-19',...(standardDuneRelief?DUNE_RELIEF.map(s=>s.tileX+'-'+s.tileZ):[])]):undefined):undefined;
 const crownGround=await (async()=>{
  if(!crownGradeJob)return;
  const [[make,hedges],buildings,roads,sidewalks,parking]=await Promise.all([crownGradeJob,
   preBuildingJob,preRoadJob,mappedSidewalks,mappedParking]);
  if(!make||!kingsDryCrownSources(terrain,cover,terrainSha,roads?.digest,sidewalks?SIDEWALKS.sha256:undefined,
   parking?MAPPED_PARKING.sha256:undefined,!!buildings?.kingsCrown,hedges))return;
  try{const grade=make(terrain,(x,z)=>terrain.atlasElevation(x,z));if(kingsDryCrownInterior(terrain,cover,grade))return grade;}
  catch{/** Stock near terrain remains authoritative. */}
 })();
 const groundCohorts=[grade,rusticoGround,hogGround?.grade,...dunesGround,legacyKingsCrown?crownGround:undefined].filter(g=>g!==undefined);
 const hog=hogJob&&matchesHogPhoto(terrainSha,cover.sourceSha,cover.sourceDecodedSha)?await hogJob:undefined;
 const orthoModule=await orthoJob;
 const inlandWindows=inlandOrtho&&orthoModule&&standardLandAtlasMatches(terrain,terrainSha,cover)?orthoModule.inlandSourceWindows(cover):[];
 const standardOrtho=standardTracadie||standardCounties||inlandWindows.length>0;
 const orthoScope=standardOrtho?{tracadie:standardTracadie,counties:standardCounties,inland:inlandWindows}:'study';
 const ortho=orthoModule&&(standardOrtho||orthoModule.seamOptions(options))&&
   [-64.47,45.94,-61.93,47.10].every((v,i)=>terrain.spec.bounds[i]===v)?
   new orthoModule.OrthophotoSeams(renderer,img,orthoScope):undefined;
 const basinSandStandard=standardBasinSandRequested(options)&&terrainSha===CANOPY_FENCE.pins.terrain&&
  cover.sourceSha===CANOPY_FENCE.pins.cover&&cover.width===4096&&cover.height===2720&&
  terrain.spec.width===cover.width&&terrain.spec.height===cover.height&&terrain.spec.bounds.length===4&&
  [-64.47,45.94,-61.93,47.1].every((v,i)=>v===terrain.spec.bounds[i])&&globalThis.crypto?.subtle?
  new StandardBasinSand(worldBase):undefined;
 const standardMeadow=standardMeadowRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)?new StandardMeadow(cover):undefined;
 const nearshoreStandard=standardNearshoreRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)?new StandardNearshore(cover):undefined;
 const CapeArt=explicitCapeModule?(await explicitCapeModule)?.NorthCapeScenery:undefined;
 const pastureEligible=standardPanmurePastureRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)&&renderer.capabilities.maxTextures>=12;
 const openRipples=standardOpenRipplesRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover);
 const marshModule=coastalMarshRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)&&
  renderer.capabilities.maxTextures>=16?await loadAerialModule(()=>import('./render/marsh-stream.ts')):undefined;
 const marsh=marshModule?new marshModule.MarshStream(import.meta.env.BASE_URL,cover):undefined;
 const floorProfile=forestFloorProfile(options);
 const floor=floorProfile==='standard'&&(!standardLandAtlasMatches(terrain,terrainSha,cover)||
  renderer.capabilities.maxTextures<16)?false:floorProfile;
 const aircraft=createAircraft(sky);
 const aircraftDepth=aircraftRunwayCastRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)&&
  gl.getParameter(gl.SAMPLES)===4&&renderer.capabilities.maxTextures>=16?
  new AircraftRunwayDepth(renderer,aircraft.root,aircraft.runwayCasters):undefined;
 // If the signed renderer graph itself cannot be assembled, no candidate
 // ever gets to UI/flight. Reopen the original page without our own token.
 let world:World;
 try{
  world=new World(scene,terrain,img,renderer,cover,sky,bench,southLake,sourisLighting,
   showBuildingShadows,floor,useBasinBank,basinSand??basinSandStandard?.uniforms,bankGround,options.has('montagueReachOptics'),options.has('legacyShoreArcs'),cover.wharfToe&&!options.has('noBasinWharf'),standardBreakers,!!CapeArt,bowley,options.has('meadowTexture'),options.has('cropRowsReview')&&!fieldStudy?cropFields:undefined,fieldStudy,dunelands?[dunelands]:[],groundCohorts.length?groundCohorts:undefined,useGravel,fairway,useTrail,rusticoSoil,grass,churchCohort?.groundSun,hog,hogGround?.optics,duneSand,grassCoast,daylight,orbyClosureRequested(options),ortho,shoreToneRequested(options),tryNearshoreFoam,standardMeadow?.tiles,!!nearshoreStandard,standardOpenCoastRequested(options),pastureEligible,openRipples,marsh,capeTryonRockRequested(options)?terrainSha:undefined,options.has('capeTryonWaterReview')?terrainSha:undefined,runway03PavementRequested(options),bowleyDefaultCore,
   standardLandAtlasMatches(terrain,terrainSha,cover)?terrainSha:undefined,summersideRunwayPavementRequested(options),aircraftDepth,bordenCoastRequested(options),(reviewCapeSky||standardCapeSky)?terrainSha:undefined,useCyyg10Blocks,basinCoast);
  if(basinCoast&&!world.basinStandardCoastReady())throw Error('Unpaired Basin Head scene');
 }catch(error){
  if(!basinCoast)throw error;
  location.replace(standardURL.href);return;
 }
 const dalvayAllowed=dalvayWaterRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)&&renderer.capabilities.maxTextures>=16;
 const standardLake=standardDalvayWaterRequested(new URLSearchParams(standardSearch))&&standardLandAtlasMatches(terrain,terrainSha,cover)&&
  renderer.capabilities.maxTextures>=16&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 type StandardLakeView=NonNullable<Awaited<ReturnType<typeof import('./render/dalvay-lake-optics.ts')['prepareStandardDalvayOptics']>>>;
 const standardDunelands=standardCavendishWaterRequested(new URLSearchParams(standardSearch))&&!dunelandsCompatible&&
  standardLandAtlasMatches(terrain,terrainSha,cover)&&
  cavendishAtlasMatches(DUNELANDS,terrainSha,cover.sourceSha,cover.sourceDecodedSha)&&
  gl.getParameter(gl.SAMPLES)===4&&supportsOpaqueCoverage(gl)&&renderer.capabilities.maxTextures>=16;
 let dalvayGlazingActive=false;
 let dalvayRequested=false,dalvayVisual:import('./render/dalvay-lake-optics.ts').DalvayLakeOptics|undefined;
 let dalvayOpticsAdmission:'idle'|'cover'|'module'|'asset'|'ready'|'unavailable'='idle';
 const sourisShoreline=standardSourisShoreline(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)?
   new SourisWetCurtain(scene,()=>verifyDecodedCover(cover)):undefined;
 const marshMSAA=gl.getParameter(gl.SAMPLES)>=2;
 const foliageModule=marsh&&marshMSAA?await loadAerialModule(()=>import('./render/marsh-foliage/live.ts')):undefined;
 const foliage=foliageModule&&marsh?new foliageModule.LiveMarshFoliage(scene,world,marsh,marshMSAA,supportsOpaqueCoverage(gl)):undefined;
 if(standardMeadow)world.meadowStrength.value=0;
 const pastureBinding=pastureEligible?world.panmurePastureBinding():undefined;
 const panmurePasture=pastureBinding?new PanmurePastureFlight(()=>verifyDecodedCover(cover),async()=>
  (await import('./render/panmure-pasture/material.ts')).preparePasture(pastureBinding.material,pastureBinding.compose)):undefined;
 let pastureOwner:(()=>ArrayBuffer|undefined)|undefined;
 const pointPrim=wantsPointPrim&&pointPrimBase(terrain,cover,terrainSha)?new PointPrimFlight(world,worldBase):undefined;
 const rustico=rusticoCohort?.art(scene,world);
 const stdRustico=standardRusticoLighthouseRequested(options)&&globalThis.crypto?.subtle?new RusticoStandardFlight(world,worldBase,terrainSha):undefined;
 let tuftsModule:typeof import('./render/dry-coast/tussocks.ts')|undefined;
 let tuftsJob:Promise<void>|undefined,tuftBuild=false;
 let rusticoTufts:ReturnType<typeof import('./render/dry-coast/tussocks.ts').makeDryTussocks>;
 const rollingModule=rollingLibrary?await rollingLibrary:undefined;
 const vegetation=new Vegetation(scene,terrain,cover,forestHeights,forestStream,hedgeStream,
   (x,z)=>world.visualGroundHeight(x,z),bankGround?(x,z)=>world.basinPlantedGround(x,z):undefined,directionalCanopy?world.sun:undefined,bowley||dunelands?(x,z)=>world.freshwaterContains(x,z):undefined,
   rollingModule?new rollingModule.ShadowSlotRoster():undefined,directionalCanopy&&!options.has('canopyLight'),supportsOpaqueCanopyCoverage(gl));
 world.registerBordenLateOwners(vegetation.stockBordenCanopyOwners(),aircraft.shutterDisc);
 world.registerBordenAircraft(aircraft.root);
 let datedStandReview:NorthCapeStandReview|undefined;
 if(datedCapeStand.requested&&directionalCanopy&&capeMode==='ordinary')
  void import('./render/north-cape-stand/review.ts').then(({NorthCapeStandReview})=>{
   datedStandReview=new NorthCapeStandReview(renderer,scene,camera,world,vegetation,import.meta.env.BASE_URL,terrainSha);
   window.addEventListener('pagehide',()=>datedStandReview?.dispose(),{once:true});
  }).catch(()=>{});
 const regionalCanopy=(regionalCanopyRequested(options)||standardRegionalCanopyRequested(options))&&gl.getParameter(gl.SAMPLES)>=2&&regionalBase(terrain,cover,terrainSha)?
  new RegionalCanopies(world,scene,vegetation,forestStream,worldBase,REGIONAL_STANDS):undefined;
 if(crownStream)vegetation.trackCrownHeights();
 const chooseMiscoucheStandard=standardMiscoucheRequested(options);
 const miscoucheRequest=(chooseMiscoucheStandard||options.has('miscoucheCanopyStudy')&&!sceneryReviewBlock('miscoucheCanopyStudy',options))&&gl.getParameter(gl.SAMPLES)>=2&&
  terrainSha==='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d'&&
  cover.sourceSha==='46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863'&&
  cover.width===4096&&cover.height===2720&&terrain.spec.width===4096&&terrain.spec.height===2720&&
  [-64.47,45.94,-61.93,47.10].every((v,i)=>terrain.spec.bounds[i]===v);
 let miscoucheDef:typeof import('./render/miscouche-fill.ts')|undefined,miscoucheJob=false,miscoucheRejected=false;
 let miscoucheProof:'cold'|'waiting'|'verified'|'stock'='cold',miscoucheInfrastructure=!chooseMiscoucheStandard;
 if(chooseMiscoucheStandard&&miscoucheRequest)void Promise.all([mappedSidewalks,mappedParking]).then(([walk,parking])=>{
  miscoucheInfrastructure=!!walk&&!!parking&&String(SIDEWALKS.sha256)===CANOPY_FENCE.pins.sidewalk&&
   String(MAPPED_PARKING.sha256)===CANOPY_FENCE.pins.parking;
 }).catch(()=>{});
 let miscoucheArt:ReturnType<typeof import('./render/miscouche-fill.ts')['createMiscoucheFill']>;
 const MISCOUCHE_OWNER=[-53778.10046418605,5740.396270232558] as const;
 const MISCOUCHE_EFI='0590eb96ff84ec82282e722c90cbfb83d4dabb3222f4acb3b471ccd4077f222b';
 if(churchCohort&&!localRiverLens)vegetation.attachStMarysShadows(scene,churchCohort.shadowAdapter,INDIAN_RIVER_GRADE.id);
 const northCape=CapeArt?new CapeArt(scene,world):undefined;
 const regionalWind=standardRegionalWind(options)&&northCapeAtlas({...terrain.spec,sha:terrainSha},cover)?
  new RegionalWindStream(async()=>{
   if(await verifyDecodedCover(cover)!==NORTH_CAPE_COVER_DECODED_SHA)return;
   const {createRegionalWind}=await import('./render/regional-wind.ts');
   const caps=renderer.capabilities;
   const mount=!options.has('stockRegionalWindLight')&&caps.maxTextures>=16&&caps.maxFragmentUniforms>=224?
    async (id:import('./render/regional-wind-stream.ts').WindFarmId,caster:import('./render/regional-wind.ts').RegionalWind)=>{
     const rotorScope=!options.has('stockRegionalWindRotorLight')&&caps.isWebGL2&&!caps.reversedDepthBuffer&&caps.maxTextureSize>=2048;
     const base=(await import('./render/regional-wind-light.ts')).staticWindLight(id,{world,base:worldBase,maxTextures:caps.maxTextures,maxUniforms:caps.maxFragmentUniforms,rotorScope},caster);
     if(!base||!rotorScope)return base;
     try{return (await import('./render/regional-wind-rotor.ts')).withRotorReceiver(id,renderer,world,caster,base);}catch{return base;}
    }:undefined;
   return id=>createRegionalWind(id,scene,world,(owner,roots)=>vegetation.setRegionalWindRoots(owner,roots),mount);
  },!options.has('stockEastPointPhaseII')):undefined;
 const capeCenter=NORTH_CAPE_SITES[7];
 const capeSpan=Math.max(...NORTH_CAPE_SITES.map(s=>Math.hypot(s.x-capeCenter.x,s.z-capeCenter.z)));
 const streamedCape=capeMode==='ordinary'&&northCapeAtlas({...terrain.spec,sha:terrainSha},cover)?
  new NorthCapeStream<NorthCapeScenery,THREE.Vector3>(capeCenter.x,capeCenter.z,capeSpan,async()=>{
   // Full decoded land data are checked once only when nearing the region.
   const coverSha=await verifyDecodedCover(cover);
   if(coverSha!==NORTH_CAPE_COVER_DECODED_SHA)return;
   if(!NORTH_CAPE_SITES.every(({x,z})=>cover.distance(terrain,x,z)>32&&terrain.isLand(x,z)))return;
   const {NorthCapeScenery}=await import('./render/north-cape.ts');
   return ()=>new NorthCapeScenery(scene,world);
  }):undefined;
 world.registerBordenBridge(addConfederationBridge(scene));
 let basilicaExterior:'authored'|'stock'='stock';
 if(basilicaExteriorRequested(options)&&basilicaSiteSupports(terrain,terrainSha,cover)&&
    await verifyDecodedCover(cover)===CANOPY_FENCE.pins.coverDecoded){
  // Import the art only in its admitted profile. One complete group is attached after successful assembly;
  // a missing art chunk, bad survey seat or failed construction leaves the historical landmark intact.
  if(await mountBasilicaStudy(scene,terrain,basilicaGround(terrain),
    ()=>import('./render/basilica-exterior.ts')))basilicaExterior='authored';
 }
 if(basilicaExterior==='stock')addBasilica(scene,terrain);
 addLighthouseScenery(scene,terrain);
 const victoria=useVictoria?victoriaMuseum(scene,world,()=>import('./render/victoria-light/exterior.ts').then(m=>m.buildVictoriaExterior)):undefined;
 const wright=useVictoria?wrightsFront(scene,world,()=>import('./render/wrights-front-art.ts').then(m=>m.createWrightsFrontTower)):undefined;
 const victoriaCrown=victoria?mountVictoriaGroup(scene,world,vegetation,()=>import('./render/victoria-canopy/crown.ts').then(q=>q.makeVictoriaCrown)):undefined;
 const spinnakers=spinnakersJob?.then(pack=>{
  if(!pack)return;
  const seat=spinnakersDeckSurface(pack),deck=buildSpinnakersDeck(pack,cover,terrain,seat);
  if(deck)return {deck,seat,assembleNorth:cover.baywalk?()=>buildNorthBaywalk(seat,world,options.has('baywalkConcrete')):undefined};
 }).catch(()=>undefined);

 const basinFootbridge=basinCoast?.bridge??(cover.basin&&bankGround&&!options.has('noBasinFootbridge')?
  createBasinFootbridge((x,z)=>world.basinCrossingGround(x,z),(x,z)=>cover.distance(terrain,x,z)>=0):undefined);
 if(basinFootbridge&&!basinCoast)scene.add(basinFootbridge);
 const basinCannery=basinCoast?.cannery??(cover.basin&&bankGround&&!options.has('noBasinCannery')?
  createBasinCannery((x,z)=>world.basinCrossingGround(x,z)):undefined);
 if(basinCannery&&!basinCoast)scene.add(basinCannery);
 const basinWharf=cover.wharfToe&&!options.has('noBasinWharf')?
  createBasinWharf((x,z)=>world.basinCrossingGround(x,z),(x,z)=>cover.distance(terrain,x,z)>=0,OCEAN_Y):undefined;
 if(basinWharf)scene.add(basinWharf);
 const glCanopy=renderer.getContext();
 const barkLoader=options.has('woodlandBark')&&!sceneryReviewBlock('woodlandBark',options)&&glCanopy.getParameter(glCanopy.SAMPLES)>=2?
  ()=>import('./render/woodland-bark.ts').then(m=>m.loadWoodlandBark(import.meta.env.BASE_URL)):undefined;
 if(options.has('woodland3D')&&glCanopy.getParameter(glCanopy.SAMPLES)>=2){
  void import('./render/woodland-volume.ts').then(({WoodlandVolume})=>
     vegetation.attachVolume(new WoodlandVolume(scene,45000,crownStream?(x,z,h,slot)=>vegetation.crownBaseLift(crownStream,x,z,h,slot):undefined,barkLoader,!options.has('stockWoodlandVolumeCull'),supportsOpaqueCanopyCoverage(glCanopy)),world,scene)).catch(()=>{});
 }
 let quartermasterDocks:ReturnType<typeof addQuartermasterDocks>;
 void dockPack.then(p=>quartermasterDocks=addQuartermasterDocks(scene,cover,world.sun,p));
 let mainland:Terrain|undefined;
 const sceneSurface=(x:number,z:number)=>{const s=world.surface(x,z);if(!s.land&&!world.freshwaterContains(x,z)&&mainland?.isLand(x,z)){s.height=mainland.elevation(x,z)+.18;s.land=true;}return s;};
 scene.add(aircraft.root);const audio=new EngineSound();
 const basinCoastSite=basinCoast?SITES.findIndex(s=>s.id===BASIN_CANNERY_ROUTE):-1;
 let activeSite=Math.max(0,basinCoastSite),f=spawn(SITES[activeSite],sceneSurface),acc=0,view=0,time=0,last=performance.now(),snap=true;
 const names=options.has('sceneryObserver')?['Chase','Cockpit','Wide chase','Scenery']:['Chase','Cockpit','Wide chase'];let ui:UI;
 const pause=()=>{if(ui?.mode==='flight')ui.set('paused');else if(ui?.mode==='paused')ui.set('flight');};
 let seacowClay:SeacowClayPreview|undefined,forestPreview:GeorgetownWoodlandAir|undefined;
 // Optional one-wall Souris art reuses the original signed tile. Its
 // asynchronous preparation never participates in the departure's readiness.
 const side4URL=location.href,side4Search=location.search,side4Native=renderer.renderBufferDirect;
 const side4Label='Souris harbour façade';let side4LabelDisplayed=false;
 const side4SupportedSearch=allowsStandardSide4(side4Search)&&standardLandAtlasMatches(terrain,terrainSha,cover)&&
  !!globalThis.crypto?.subtle&&!showBuildingShadows;
 let side4=side4SupportedSearch?new Side4Session<typeof f>():undefined;
 let side4Offer:CurrentSide4Offer|undefined,side4Art:PreparedSide4|undefined;
 let side4PaintPermit:Side4Session<typeof f>|undefined;
 type WestSource=typeof import('./render/souris-west-art/prepare-optional-west-facades.ts');
 type WestSeat=NonNullable<Awaited<ReturnType<WestSource['prepareOptionalWestFacades']>>>;
 let westSeat:WestSeat|undefined,westSignal:AbortController|undefined,westFlight:typeof f|undefined;
 const suspendWest=()=>{
  const a=westSignal,p=westSeat;westFlight=undefined;westSignal=undefined;westSeat=undefined;
  try{a?.abort();p?.retire();}catch{/* The old Side4 lease remains independent. */}
 };
 const westCanArm=()=>{try{return westSeat?.arm()===true;}catch{return false;}};
 // Road approval and lifetime are independent of the optional recessed Q.
 const westRoad=side4SupportedSearch&&side4Search==='?departure=souris-waterfront-pass'&&hasSourisWestRoadReview()?
  makeSourisWestRoadSession<Side4Session<typeof f>,typeof f>():undefined;
 // Keep this proof-limited profile out of other departures and previews.
 const harbourview=location.search==='?departure=north-rustico-harbour-low'?
  makeHarbourviewSession<object,typeof f>():undefined;
 let harbourviewEpoch={};
 const harbourviewRoom=()=>innerWidth===1200&&innerHeight===760&&devicePixelRatio===1&&
  renderer.getRenderTarget()===null&&!renderer.xr.enabled&&!renderer.xr.isPresenting&&!renderer.shadowMap.enabled&&
  !renderer.localClippingEnabled&&!renderer.clippingPlanes.length&&renderer.sortObjects&&
  renderer.autoClear&&renderer.autoClearDepth&&renderer.autoClearColor&&
  !scene.overrideMaterial&&!gl.isContextLost()&&renderer.getContext()===gl&&supportsOpaqueCoverage(gl)&&
  gl.getParameter(gl.SAMPLES)===4&&view===0&&camera.fov===53&&camera.zoom===1;
 const harbourviewDispatch=()=>ui.mode==='dispatch'&&ui.selected===activeSite&&
  SITES[activeSite]?.id===RUSTICO_LIGHT_ROUTE&&harbourviewRoom()&&document.hasFocus();
 // The optional finish borrows only the already-authenticated ordinary rows.
 const timberFinish=harbourview?makeRusticoTimberSession<object,typeof f>():undefined;
 const coownedSort=timberFinish?capturePristineOpaqueSort(renderer,scene):undefined;
 let facadeModule:typeof import('./render/rustico-timber-finish/lease.ts')|undefined,facadeModulePending=false;
 const stopHarbourview=()=>{timberFinish?.retire();harbourview?.retire();harbourviewEpoch={};};
 const retireSide4=()=>{westRoad?.retire();suspendWest();side4?.retire();side4Offer=undefined;side4Art=undefined;};
 const freshSide4=()=>{
  if(!side4SupportedSearch)return;
  retireSide4();side4=new Side4Session<typeof f>();
 };
 const olDryTarget='oleary-railway-low',olEntryPath=location.href;
 const olDryAllowed=location.search==='';type OlModule=typeof import('./render/oleary-pavement/lease.ts');
 let olDrySeat=olDryAllowed?optionalRoadAdmission<typeof f>():undefined;
 const olearyExterior=olDryAllowed&&hasIndependentOlearyExteriorApproval()?
  new OlearyTwoExteriorSeat<typeof f>(hasIndependentOlearyExteriorApproval):undefined;
 const olearyGround=olearyExterior&&hasOlearyGroundContact()?
  new OlearyTwoExteriorSeat<typeof f>(hasOlearyGroundContact,13500):undefined;
 let canCheckOlearyExterior=()=>false;
 let olDryActor:Awaited<ReturnType<OlModule['prepareDetachedOlearyRoad']>>;
 let olService:ReturnType<typeof makeOlearyServiceLink<typeof f>>|undefined;
 const stopOlDry=()=>{olDrySeat?.retire();olDryActor=undefined;olService?.retire();};
 const refreshOlDry=()=>{if(olDryAllowed){stopOlDry();olDrySeat=optionalRoadAdmission<typeof f>();olService?.resetDispatch();}};
 const cameraCycle=()=>{summerApron31?.reset(ui.mode==='dispatch');junctionPave?.reset(ui.mode!=='dispatch');contactGround?.reset(ui.mode!=='dispatch');ctownCap?.reset(ui.mode!=='dispatch');sourisJoin?.reset(ui.mode!=='dispatch');sourisHarbour?.reset(ui.mode!=='dispatch');stopOlDry();retireSide4();forestPreview?.reset(true);seacowClay?.reset(true);view=(view+1)%names.length;ui.setCamera(names[view]);snap=true;};
 const input=new Input(code=>{if(!ui)return;
  if(code==='Escape'){
   if(ui.mode==='flight'||ui.mode==='paused')pause();else if(['map','credits','help'].includes(ui.mode))ui.close();
  }
  if(code==='KeyP')pause();
  if(code==='KeyM')ui.toggle('map');if(code==='KeyH')ui.toggle('help');
  if(code==='KeyV'&&ui.mode==='flight')cameraCycle();
  if(code==='KeyR'&&ui.mode==='crash')start(activeSite);
 });
 const reposition=(i:number)=>{if(standardPrince&&world.princeLandscapeActive)world.clearPrinceLandscape();vegetation.clearDispatchStand();world.clearKingsRidge();pointPrim?.clear();regionalCanopy?.clear();stdRustico?.clear();activeSite=clamp(i,0,SITES.length-1);f=spawn(SITES[activeSite],sceneSurface);acc=0;snap=true;};
 let standardRidgeGround:typeof crownGround,clearedRidgeGround:typeof crownGround;
 const standardRiverSeat=standardRiver?new IndianRiverDeparture<typeof f,LiveIndianRiverCohort>(
  ()=>ui.mode==='dispatch'&&SITES[activeSite].id===INDIAN_RIVER_ROUTE):undefined;
 const standardLakeSeat=standardLake?new OpticalDeparture<typeof f,StandardLakeView>(
  ()=>ui.mode==='dispatch'&&ui.selected===activeSite&&SITES[activeSite].id===DALVAY_STANDARD_ROUTE):undefined;
 const cavendishDispatch=()=>ui.mode==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===CAVENDISH_STANDARD_WATER_ROUTE;
 const cavendishSeat=standardDunelands?new IndianRiverDeparture<typeof f,CavendishWaterSeat>(cavendishDispatch):undefined;
 const princeLowFieldDispatch=()=>ui.mode==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===PRINCE_LOW_FIELD_ROUTE;
 const princeLowFieldSeat=standardPrinceLowFieldRequested(new URLSearchParams(standardSearch))&&
  standardLandAtlasMatches(terrain,terrainSha,cover)&&renderer.capabilities.maxTextures>=16&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4?
  new OpticalDeparture<typeof f,PrinceLowFieldView>(princeLowFieldDispatch):undefined;
 const quayDispatch=()=>ui.mode==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===QUAY_ROUTE;
 const quaySeat=quartermasterQuayRequested(new URLSearchParams(standardSearch))&&
  standardLandAtlasMatches(terrain,terrainSha,cover)&&!!cover.harbour&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4?
  new OpticalDeparture<typeof f,NonNullable<Awaited<ReturnType<typeof prepareQuartermasterQuay>>>>(quayDispatch):undefined;
 let quayCandidate:Awaited<ReturnType<typeof prepareQuartermasterQuay>>;
 let quayAdmitted=false;
 const originalFieldMaterials=new Map<string,THREE.Material>();
 const princeLowFieldOwner=()=>world.mappedFieldGround(originalFieldMaterials,PRINCE_LOW_FIELD_TILE,true)?.[0];
 const princeLowFieldRange=()=>{
  const p=camera.position;return withinPrinceLowField(p,p.y-terrain.atlasElevation(p.x,p.z));
 };
 const knightStandard=standardSourisKnightRequested(new URLSearchParams(standardSearch))&&
  supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const knightDispatch=()=>ui.mode==='dispatch'&&ui.selected===activeSite&&SITES[activeSite].id===KNIGHT_STANDARD_ROUTE;
 let knightCleared=false;
 const courtRoute=()=>SITES[activeSite]?.id===KNIGHT_STANDARD_ROUTE;
 const courtOrdinary=new URLSearchParams(standardSearch).toString()==='departure=souris-waterfront-pass'&&
   supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const courtSeat=courtOrdinary?
  new OpticalDeparture<typeof f,NonNullable<Awaited<ReturnType<typeof import('./render/st-marys-hardstand/local-hardstand.ts')['prepareStMarysHardstand']>>>>(knightDispatch):undefined;
 let courtElected=false;
 const rusticoNeighbourStandard=standardRusticoNeighbourRequested(new URLSearchParams(standardSearch))&&
  standardLandAtlasMatches(terrain,terrainSha,cover)&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 let rusticoNeighbourCover:'cold'|'checking'|'ready'|'held'=!rusticoNeighbourStandard?'held':
  cover.sourceDecodedSha===undefined?'cold':cover.sourceDecodedSha===CANOPY_FENCE.pins.coverDecoded?'ready':'held';
 // The measured neighbour uses either the ordinary N112 receiver or the
 // separately proven lighthouse grade whose changed support misses this seat.
 const rusticoNeighbourGround=()=>world.standardRusticoGroundActive()||
  !!world.mappedFieldGround(originalFieldMaterials,'14-12',true);

 let dispatchStand:DispatchStand<Exclude<ReturnType<Vegetation['prepareDispatchStand']>,false|undefined>>|undefined;
 let dispatchForestCover:'cold'|'pending'|'good'|'bad'='cold';
 const dispatchForestRaster=()=>renderer.getContext()===gl&&!gl.isContextLost()&&
  renderer.getRenderTarget()===null&&!renderer.xr.isPresenting&&!scene.overrideMaterial&&
  supportsOpaqueCanopyCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const dispatchForestOptions=new URLSearchParams(standardSearch);
 const dispatchForestEnabled=standardDispatchWoodlandRequested(dispatchForestOptions)&&
  standardLandAtlasMatches(terrain,terrainSha,cover)&&!!globalThis.crypto?.subtle&&dispatchForestRaster();
 const standRoute=(i:number)=>{
  const p=dispatchStandPlan(SITES[i]);
  return p===QUEENS_DISPATCH_STAND&&!queensDispatchStandProfile(dispatchForestOptions)?undefined:p;
 };
 const seawardFrame=()=>({route:SITES[activeSite].id,selected:ui.selected===activeSite,mode:ui.mode,view,flight:f,
  x:f.x,y:f.y,z:f.z,heading:f.heading,status:f.status,
  peers:!!mainland&&terrainSha===CANOPY_FENCE.pins.terrain&&
   standardLandAtlasMatches(terrain,terrainSha,cover)&&
   cover.harbour?.plan.id==='quartermaster-coast-v1'&&
   cover.harbour.plan.sha256==='f26ba03ce1d4d5a40ef24ce87c903074bf5a7f5f8354816c1f609d8c8621ea8d'&&
   roads?.sourceGeometrySha256===CANOPY_FENCE.pins.road&&
   quartermasterDocks?.id==='quartermaster-floating-docks-v1'&&quartermasterDocks.spines===3&&
   quartermasterDocks.fingers===30&&quartermasterDocks.triangles===540});
 let capeLightPreview:ReturnType<typeof import('./render/north-cape-light-preview.ts').createNorthCapeLightPreview>|undefined;
 let capeLightEpoch=0,capeLightLoading=false,capeLightUnavailable=false,capeLightReadyDisplayed=false,capeLightLabel=false;
 const capeLightRoute=(i:number)=>capeLightAtlas&&SITES[i]?.id===NORTH_CAPE_LIGHT_ROUTE;
 const capeLightDispatch=()=>ui.mode==='dispatch'&&ui.selected===activeSite&&capeLightRoute(activeSite)&&f.time===0;
 // Dispatch is cinematic. Borrow Chase only for the selected lighthouse
 // departure and restore the user's other view if they leave that selection.
 let capeSavedView:number|undefined;
 const capeLightDispatchCamera=(i:number,launch=false)=>{
  if(!launch&&ui.mode!=='dispatch')return;
  const wanted=lightOption.visible&&capeLightRoute(i);
  const old=view;
  if(wanted){
   if(!launch&&view!==0){capeSavedView=view;view=0;}
   if(launch)capeSavedView=undefined;
  }else if(capeSavedView!==undefined){view=capeSavedView;capeSavedView=undefined;}
  if(old!==view){ui.setCamera(names[view]);snap=true;}
 };
 const capeGL=renderer.getContext(),capeNative=renderer.renderBufferDirect,capeURL=location.href,capeViewport=new THREE.Vector4();
 const capeLightRaster=(expected=capeNative)=>{
  const q=renderer.getViewport(capeViewport),d=renderer.getPixelRatio(),attr=capeGL.getContextAttributes();
  return location.href===capeURL&&renderer.renderBufferDirect===expected&&renderer.getContext()===capeGL&&!capeGL.isContextLost()&&
   attr?.antialias===true&&attr.depth===true&&capeGL.getParameter(capeGL.SAMPLES)===4&&supportsOpaqueCoverage(capeGL)&&
   renderer.getRenderTarget()===null&&!renderer.xr.enabled&&!renderer.xr.isPresenting&&!renderer.getScissorTest()&&
   renderer.sortObjects&&renderer.autoClear&&renderer.autoClearColor&&renderer.autoClearDepth&&
   !renderer.shadowMap.enabled&&!renderer.localClippingEnabled&&!renderer.clippingPlanes.length&&!scene.overrideMaterial&&
   renderer.capabilities.logarithmicDepthBuffer&&!renderer.capabilities.reversedDepthBuffer&&
   renderer.outputColorSpace===THREE.SRGBColorSpace&&renderer.toneMapping===THREE.ACESFilmicToneMapping&&renderer.toneMappingExposure===1&&
   q.x===0&&q.y===0&&q.z>1&&q.w>1&&Math.floor(q.z*d)===capeGL.drawingBufferWidth&&Math.floor(q.w*d)===capeGL.drawingBufferHeight&&
   camera.parent===null&&camera.layers.mask===1&&!camera.reversedDepth&&camera.fov===53&&camera.near===.08&&camera.far===350000&&
   camera.zoom===1&&camera.aspect===q.z/q.w&&camera.view===null&&camera.filmOffset===0;
 };
 const capeLightSupported=(expected=capeNative)=>view===0&&capeLightRaster(expected)&&!!mainland&&
  roads?.sourceGeometrySha256===CANOPY_FENCE.pins.road&&buildings?.sourceAtlasSha256===CANOPY_FENCE.pins.buildings;
 type VisitorModule=typeof import('./render/north-cape-visitor-steel/visitor-steel.ts');
 type VisitorSteel=NonNullable<Awaited<ReturnType<VisitorModule['prepareNorthCapeVisitorSteel']>>>;
 let visitorRead:ReturnType<Buildings['observeNorthCapeVisitorOwner']>|undefined,visitorSteel:VisitorSteel|undefined;
 let visitorAbort:AbortController|undefined,visitorLinked:(()=>boolean)|undefined;
 let visitorPhase:'idle'|'preparing'|'ready'|'active'|'held'='idle',visitorShown=false;
 let visitorDraw:ReturnType<VisitorSteel['draw']>|undefined;
 const resetVisitor=(hold=false)=>{
  visitorAbort?.abort();visitorAbort=undefined;visitorSteel?.dispose();visitorSteel=undefined;
  visitorLinked=undefined;visitorDraw=undefined;visitorShown=false;visitorPhase=hold?'held':'idle';
 };
 const visitorPixels=()=>supportedVisitorViewport(capeGL.drawingBufferWidth,capeGL.drawingBufferHeight,renderer.getPixelRatio(),camera.aspect);
 const visitorReady=()=>!!visitorSteel?.current()&&visitorLinked?.()===true&&visitorPixels();
 const requestVisitor=()=>{
  if(!capeVisitorOption.requested||visitorPhase!=='idle'||!visitorPixels()||!capeLightSupported()||!capeLightDispatch())return;
  const owner=visitorRead?.(),atlas=buildings?.sourceAtlasSha256;if(!owner||!atlas)return;
  const control=visitorAbort=new AbortController();
  visitorPhase='preparing';
  const current=()=>visitorAbort===control&&!control.signal.aborted&&owner.current();
  void (async()=>{
   const m=await import('./render/north-cape-visitor-steel/visitor-steel.ts');
   if(!current()||!capeLightDispatch())return;
   const finish=await m.prepareNorthCapeVisitorSteel({...owner,atlas,scene,enabled:true,tile:'q2232',offset:3842247,rows:16,signal:control.signal});
   if(!finish)return;
   if(!current()||!capeLightDispatch()){finish.dispose();return;}
   visitorSteel=finish;
   const probe=finish.makeLinkProbe();if(!probe)return;
   const clone=new THREE.Mesh(owner.mesh.geometry,finish.stock);clone.position.copy(owner.mesh.position);probe.add(clone);
   const linked=await olearyLinkPrograms(renderer,camera,scene,2,false,6300)(probe,control.signal);
   if(!linked||!current()||!capeLightDispatch()||!capeLightSupported()||!visitorPixels()||!finish.current())return;
   visitorLinked=linked;visitorPhase='ready';
  })().catch(()=>{}).finally(()=>{if(visitorAbort===control&&visitorPhase==='preparing')resetVisitor(true);});
 };
 const paintCapeWorld=()=>{
  const paint=()=>renderer.render(scene,camera);
  if(visitorPhase==='active'&&visitorSteel){
   // The outer lighthouse can refuse its own inputs between update and
   // this callback. It must not fall through to a roof-only candidate.
   if(capeLightPreview?.phase!=='active'){resetVisitor(true);paint();return;}
   visitorDraw=visitorSteel.draw({ready:visitorReady,mode:'coat',route:SITES[activeSite].id,chase:view===0,renderer,scene,camera},paint);
   if(visitorDraw.condition==='delegate-replaced'||visitorDraw.condition==='duplicate-after-submit')resetVisitor(true);
  }else paint();
 };
 const clearCapeLightDispatch=()=>{
  capeLightEpoch++;capeLightLoading=false;capeLightReadyDisplayed=false;
  capeLightPreview?.freshDispatch();resetVisitor();
  if(capeLightLabel){ui.setLocalScenery(NORTH_CAPE_LIGHT_LABEL,'other');capeLightLabel=false;}
 };
 const stopCapeLight=()=>{capeLightEpoch++;capeLightReadyDisplayed=false;capeLightPreview?.dispose();resetVisitor(true);};
 const requestCapeLight=()=>{
  if(!lightOption.visible||!capeLightDispatch()||!capeLightSupported()||capeLightPreview||capeLightLoading||capeLightUnavailable)return;
  const epoch=capeLightEpoch;capeLightLoading=true;
  void (async()=>{
   if(await verifyDecodedCover(cover)!==NORTH_CAPE_COVER_DECODED_SHA)throw Error('Unrecognized North Cape cover');
   if(epoch!==capeLightEpoch||!capeLightDispatch()||!capeLightSupported())return;
   const m=await import('./render/north-cape-light-preview.ts');
   if(epoch!==capeLightEpoch||!capeLightDispatch()||!capeLightSupported())return;
   capeLightPreview=m.createNorthCapeLightPreview(scene,world,terrainSha,m.northCapeLightPrograms(renderer,scene,camera,capeLightSupported));
  })().catch(()=>{if(epoch===capeLightEpoch)capeLightUnavailable=true;}).finally(()=>{
   if(epoch===capeLightEpoch)capeLightLoading=false;
  });
 };
 const basinFrame=()=>({route:SITES[activeSite].id,selected:ui.selected===activeSite,mode:ui.mode,view,flight:f,
  x:f.x,y:f.y,z:f.z,heading:f.heading,time:f.time,status:f.status});
 let basinFinish:BasinCanneryFinish|undefined,basinFinishUnavailable=false,basinFinishEarly=false;
 const basinFinishLabel='Basin Head Cannery finish';
 if(basinFinishAsked){
  // Ask for only the optional code. The signed inlet, bank and actor are
  // already owned by the unchanged inlet URL and ordinary loading path.
  const source={terrain,terrainSha,cover,bank:bankGround,actor:basinCannery,bridge:basinFootbridge,hasWharf:!!basinWharf};
  if(basinCannery&&basinFootbridge&&bankGround&&cover.basin&&!source.hasWharf&&!cover.wharfToe&&
    supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4){
   void import('./render/basin-cannery-finish.ts').then(m=>{
    if(!m.basinCannerySources(source)||gl.isContextLost()){basinFinishUnavailable=true;return;}
    basinFinish=new m.BasinCanneryFinish(renderer,scene,camera,source,olearyLinkPrograms(renderer,camera,scene,3,false,12000),basinFrame);
    if(basinFinishEarly)basinFinish.begin(basinFrame(),false);
   }).catch(()=>{basinFinishUnavailable=true;});
  }else basinFinishUnavailable=true;
 }
 const resetBasinFinish=()=>{
  basinFinish?.reset();basinFinishEarly=false;ui.setLocalScenery(basinFinishLabel,'other');
 };
 const eastRimFrame=()=>({route:SITES[activeSite].id,selected:ui.selected===activeSite,
  mode:ui.mode,view,flight:f,time:f.time,status:f.status});
 let eastRimRead:(()=>EastRimOwner|undefined)|undefined,eastRim:EastRimPreview|undefined,eastRimEarly=false,eastRimUnavailable=false;
 const eastRimLabel='East Point roof forms';
 const eastRimAuthority=()=>!!mainland&&roads?.sourceGeometrySha256===CANOPY_FENCE.pins.road&&
  buildings?.sourceAtlasSha256===CANOPY_FENCE.pins.buildings&&terrainSha===CANOPY_FENCE.pins.terrain&&
  cover.sourceSha===CANOPY_FENCE.pins.cover&&cover.sourceDecodedSha===CANOPY_FENCE.pins.coverDecoded;
 if(eastRimAsked){
  if(supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4){
   void import('./render/east-roof-rim-preview.ts').then(m=>{
    if(gl.isContextLost()){eastRimUnavailable=true;return;}
    eastRim=new m.EastRimPreview(renderer,scene,camera,()=>eastRimRead?.(),eastRimFrame,eastRimAuthority);
    if(eastRimEarly)eastRim.begin(eastRimFrame(),false);
   }).catch(()=>{eastRimUnavailable=true;});
  }else eastRimUnavailable=true;
 }
 const resetEastRim=()=>{eastRim?.reset();eastRimEarly=false;ui.setLocalScenery(eastRimLabel,'other');};
 const railFrame=()=>({route:SITES[activeSite].id,selected:ui.selected===activeSite,mode:ui.mode,view,flight:f,
  x:f.x,z:f.z,heading:f.heading,time:f.time,status:f.status});
 const railLabel='Summerside railway roof finish';
 let railShingle:RailShinglePreview|undefined,railEarly=false,railUnavailable=false;
 if(railShingleAsked){
  if(supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4){
   void import('./render/rail-shingle-preview.ts').then(m=>{
    if(gl.isContextLost()){railUnavailable=true;return;}
    railShingle=new m.RailShinglePreview(renderer,scene,camera,()=>buildings?.ordinaryStationRoofOwner(),
     olearyLinkPrograms(renderer,camera,scene,1,true,12000),railFrame);
    if(railEarly)railShingle.begin(railFrame(),false);
   }).catch(()=>{railUnavailable=true;});
  }else railUnavailable=true;
 }
 const resetRailShingle=()=>{railShingle?.reset();railEarly=false;ui.setLocalScenery(railLabel,'other');};
 let eastWallDrawn=false;
 let eastWallPreview:ReturnType<typeof makeEastPointWallPreview<THREE.Mesh>>|undefined;
 let woodDry:import('./render/wood-dry-grade-runtime.ts').WoodDryGradeRuntime|undefined;
 let kingsShoulder:import('./render/kings-field-shoulder/controller.ts').KingsFieldShoulder|undefined;
 const shoulderAllowed=standardKingsFieldShoulder(new URLSearchParams(peerSearch))&&standardLandAtlasMatches(terrain,terrainSha,cover);
 let shoulderLoading=false,shoulderUnable=false,shoulderLabel=false,shoulderReadyDisplayed=false;
 const clearShoulderDispatch=()=>{shoulderReadyDisplayed=false;kingsShoulder?.reset();if(shoulderLabel){
  ui.setLocalScenery('Surveyed Kings field shoulder','other',true);shoulderLabel=false;
 }};
 const demandKingsShoulder=()=>{
  if(!shoulderAllowed||shoulderLoading||kingsShoulder||shoulderUnable)return;
  shoulderLoading=true;
  void import('./render/kings-field-shoulder/controller.ts').then(m=>{
   const clear=m.fieldClearance();
   kingsShoulder=new m.KingsFieldShoulder(()=>world.kingsShoulderSource(),()=>!gl.isContextLost()&&
    renderer.getContext()===gl&&!renderer.xr.isPresenting&&!renderer.getRenderTarget()&&!renderer.shadowMap.enabled&&!scene.overrideMaterial&&
    !renderer.localClippingEnabled&&!renderer.clippingPlanes.length&&camera.layers.mask===1&&!camera.reversedDepth&&gl.getContextAttributes()?.depth===true&&renderer.sortObjects&&renderer.autoClear&&renderer.autoClearDepth&&renderer.capabilities.logarithmicDepthBuffer&&
    gl.getParameter(gl.SAMPLES)===4&&roads?.sourceGeometrySha256===CANOPY_FENCE.pins.road&&buildings?.sourceAtlasSha256===CANOPY_FENCE.pins.buildings&&
    clear(vegetation.ordinarySceneryCrownRoster()),g=>world.setKingsShoulderGround(g),()=>verifyDecodedCover(cover));
  },()=>{shoulderUnable=true;}).finally(()=>{shoulderLoading=false;});
 };
 let princeDispatchClearance:typeof f|undefined,princeMeasuredFlight:typeof f|undefined,princeHeldFlight:typeof f|undefined;
 let princeReadyDisplayed=false;
 const basinCoastLabel='Basin Head inlet and bank';
 // At most 12 fixed steps per paint. Default planar speed is <=160 m/s
 // even before allowance for the <2 m/s breeze. 32 m encloses the sweep.
 const basinSweep=32;
 let basinCoastHeld=false,basinCoastLeaving=false,basinCoastReadyDisplayed=false;
 const basinRaster=()=>renderer.getContext()===gl&&!gl.isContextLost()&&renderer.getRenderTarget()===null&&
  !renderer.xr.isPresenting&&!renderer.shadowMap.enabled&&!scene.overrideMaterial&&!renderer.localClippingEnabled&&
  !renderer.clippingPlanes.length&&!camera.reversedDepth&&camera.layers.mask===1&&!renderer.getScissorTest()&&
  renderer.autoClear&&renderer.autoClearColor&&renderer.autoClearDepth&&renderer.sortObjects&&
  gl.getContextAttributes()?.depth===true&&gl.getParameter(gl.SAMPLES)===4;
 const leaveBasinCoast=(i:number)=>{
  const id=SITES[i]?.id;if(!id||basinCoastLeaving)return;
  const next=new URL(standardURL.href);next.searchParams.set('departure',id);
  basinCoastLeaving=true;location.assign(next.href);
 };
 let daltonReadyPainted=false,daltonLabel=false,daltonRetired=false,daltonBuildingFailed=false;
 const clearDaltonReady=()=>{
  daltonReadyPainted=false;buildings?.releaseDaltonCampusRoof();
  if(daltonLabel){ui.setLocalScenery(DALTON_CAMPUS_LABEL,'other');daltonLabel=false;}
 };
 const daltonRaster=()=>!daltonRetired&&location.search===originalSearch&&view===0&&renderer.getContext()===gl&&
  !gl.isContextLost()&&renderer.getRenderTarget()===null&&!renderer.xr.isPresenting&&!renderer.shadowMap.enabled&&
  !renderer.clippingPlanes.length&&!renderer.localClippingEnabled&&!scene.overrideMaterial&&!renderer.getScissorTest()&&
  renderer.sortObjects&&renderer.autoClear&&renderer.autoClearColor&&renderer.autoClearDepth&&
  renderer.capabilities.logarithmicDepthBuffer&&!renderer.capabilities.reversedDepthBuffer&&
  camera.parent===null&&camera.layers.mask===1&&!camera.reversedDepth&&camera.fov===53&&camera.zoom===1&&
  camera.near===.08&&camera.far===350000&&gl.getContextAttributes()?.depth===true&&supportsOpaqueCoverage(gl)&&
  gl.getParameter(gl.SAMPLES)===4;
 let civicReady=false,civicLabel=false,civicFailed=false;
 const clearCivicReady=()=>{
  if(civicReady)buildings?.clearMontagueCivicPaint();
  civicReady=false;
  if(civicLabel){ui.setLocalScenery(MONTAGUE_CIVIC_LABEL,'other');civicLabel=false;}
 };
 const civicAtOwnSpawn=()=>!!civicStart&&f.status==='flying'&&f.time===0&&f.x===civicStart.x&&f.z===civicStart.z&&
  f.heading===MONTAGUE_CIVIC_SITE.heading*RAD&&Math.abs(f.y-sceneSurface(f.x,f.z).height-MONTAGUE_CIVIC_SITE.height)<=1e-5;
 const civicRaster=()=>{
  const context=gl as WebGL2RenderingContext;
  const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
  if(view!==0||location.search!==originalSearch||!montagueCivicRasterDimensions({width,height,
    cssWidth:renderer.domElement.clientWidth,cssHeight:renderer.domElement.clientHeight,
    deviceRatio:devicePixelRatio,rendererRatio:renderer.getPixelRatio(),cameraAspect:camera.aspect})||!supportsOpaqueCoverage(gl)||
   renderer.getContext()!==gl||gl.isContextLost()||renderer.getRenderTarget()!==null||renderer.xr.isPresenting||
   scene.overrideMaterial||renderer.getScissorTest()||renderer.clippingPlanes.length||renderer.localClippingEnabled||
   !renderer.capabilities.isWebGL2||!renderer.capabilities.logarithmicDepthBuffer||renderer.capabilities.reversedDepthBuffer||
   camera.parent||camera.layers.mask!==1||camera.reversedDepth||camera.fov!==53||camera.zoom!==1||camera.near!==.08||
   camera.far!==350000||gl.getParameter(gl.SAMPLES)!==4||gl.getParameter(gl.DEPTH_BITS)!==24||
   gl.getParameter(gl.ALPHA_BITS)!==8||context.getParameter(context.DRAW_FRAMEBUFFER_BINDING)!==null||
   context.getParameter(context.READ_FRAMEBUFFER_BINDING)!==null)return false;
  const v=gl.getParameter(gl.VIEWPORT) as Int32Array;
  return v[0]===0&&v[1]===0&&v[2]===width&&v[3]===height;
 };
 let sourisCivicOpted=false;
 const sourisCivicHistory:{time:number;d:number;painted:boolean;mode:string;view:number;native:unknown}[]=[];
 let sourisJoin:SourisCornerSession<typeof f>|undefined;
 let junctionPave:SourisJunctionPavement<typeof f>|undefined;
 let sourisHarbour:SourisHarbourSession<typeof f>|undefined;
 let contactGround:SourisContactSession<typeof f>|undefined;
 let ctownCap:CharlottetownCap44<typeof f>|undefined;
 let spinnakersStreet:SpinnakersStreet<typeof f>|undefined;
 let summerFacade:SummersideFacade<typeof f>|undefined;
 let summerBlock:SummersideBlock<typeof f>|undefined;
 let summerApron31:ApronSeat<THREE.Mesh,typeof f>|undefined;
 let summerBlockLoading=false;
 let summerFacadeRead:(()=>WaterfrontBuildingSource|undefined)|undefined;
 let northStreetRead:(()=>NorthStreetSource|undefined)|undefined;
 let northStreetFlight=false,northStreetWasDispatch=false;
 let northRoadFlight=false;
 const northStreetProfile=!location.hash&&[...options.keys()].every(k=>k==='departure')&&!showBuildingShadows;
 const northStreetSeat=northStreetProfile?new ResidentialStreetSeat(
  ()=>northStreetRead?.(),
  ()=>SITES[activeSite].id===NORTH_STREET_ROUTE&&ui.selected===activeSite&&view===0&&
    (ui.mode==='dispatch'||ui.mode==='flight'&&northStreetFlight&&f.status==='flying')&&
    !world.buildingShadows&&renderer.getRenderTarget()===null&&renderer.sortObjects&&!renderer.getScissorTest()&&
    !scene.overrideMaterial&&!renderer.xr.enabled&&!renderer.shadowMap.enabled&&!renderer.localClippingEnabled&&
    renderer.autoClear&&renderer.autoClearColor&&renderer.autoClearDepth&&!camera.parent&&!camera.view&&camera.zoom===1&&
    renderer.outputColorSpace===THREE.SRGBColorSpace&&renderer.toneMapping===THREE.ACESFilmicToneMapping&&renderer.toneMappingExposure===1&&
    renderer.capabilities.logarithmicDepthBuffer&&gl instanceof WebGL2RenderingContext&&!gl.isContextLost(),
  async(o,signal,permit)=>{
   const a=northStreetRead?.();
   if(!a||a.target!==o.target||signal.aborted||!permit())return;
   const {northStreetArtwork}=await import('./render/queens-north-street/player.ts');
   return northStreetArtwork(a,renderer,scene,camera,signal,permit,()=>ui.mode==='dispatch');
  },()=>ui.mode==='dispatch'):undefined;

 const northRoadSeat=northStreetProfile?new ResidentialStreetSeat(
  ()=>{
   const source=roads?.observeQueensQuietRoad();
   return source&&{target:source.mesh,live:source.current};
  },
  ()=>SITES[activeSite].id===NORTH_STREET_ROUTE&&ui.selected===activeSite&&view===0&&
    (ui.mode==='dispatch'||ui.mode==='flight'&&northRoadFlight&&f.status==='flying')&&
    !world.buildingShadows&&renderer.getRenderTarget()===null&&renderer.sortObjects&&!renderer.getScissorTest()&&
    !scene.overrideMaterial&&!renderer.xr.enabled&&!renderer.shadowMap.enabled&&!renderer.localClippingEnabled&&
    renderer.autoClear&&renderer.autoClearColor&&renderer.autoClearDepth&&!camera.parent&&!camera.view&&camera.zoom===1&&
    renderer.outputColorSpace===THREE.SRGBColorSpace&&renderer.toneMapping===THREE.ACESFilmicToneMapping&&renderer.toneMappingExposure===1&&
    renderer.capabilities.logarithmicDepthBuffer&&gl instanceof WebGL2RenderingContext&&!gl.isContextLost(),
  async(o,signal,permit)=>{
   const source=roads?.observeQueensQuietRoad();
   if(!source||source.mesh!==o.target||signal.aborted||!permit())return;
   const [{prepareNorthernRoadMaterials},{NORTH_WEAR_PLAN}]=await Promise.all([
    import('./render/queens-north-road/road-material-seat.ts'),import('./render/queens-north-road/plan.generated.ts')]);
   return prepareNorthernRoadMaterials(renderer,scene,camera,source,signal,permit,NORTH_WEAR_PLAN);
  },()=>ui.mode==='dispatch'):undefined;
 const summerFacadeEntry=reviewedSummerFacade&&!location.hash&&location.search==='?departure='+SPINNAKERS_STREET_ROUTE;
 const mapleSeat=makeMapleFlightSeat<typeof f>();
 const mapleRoadSeat=makeRoadFinishSession<typeof f,MapleRoadOffer>();
 const eastCourseSeat=makeRoadFinishSession<typeof f,MapleRoadOffer>();
 const eastWalkSeat=makeRoadFinishSession<typeof f,EastWalkOverlay>();
 let eastWalkGround:Awaited<ReturnType<typeof qualifyEastGround>>;
 let eastWalkRoad:Awaited<ReturnType<typeof prepareEastCourseOption>>;
 let eastWalkBeginEpoch:object|undefined,eastWalkDrew=false;
 const eastLightSeat=makeGroundFinishSession<typeof f,EastStreetOffer>();
 const eastBuildingSeat=makeRoadFinishSession<typeof f,EastPreparedFaces>();
 type PreparedEastDistrict=NonNullable<Awaited<ReturnType<typeof qualifyEastDistrict>>>;
 const eastDistrictSeat=makeRoadFinishSession<typeof f,PreparedEastDistrict>();
 let eastDistrictBase:EastPreparedFaces|undefined;

 // Private one-face material study. No other player room enables it.
 type E1Option=NonNullable<Awaited<ReturnType<typeof prepareVictorianE1>>>;
 let e1Pending:Readonly<{signal:AbortController;flight:typeof f}>|undefined,e1AttemptedFor:typeof f|undefined;
 let e1Option:E1Option|undefined, e1Flight:typeof f|undefined;
 let victorianBlock:PreparedBlock|undefined,blockPainter:typeof paintVictorianBlock|undefined;
 let blockAttemptedFor:typeof f|undefined,blockPrepareToken:object|undefined;
 const retireVictorianBlock=()=>{blockPrepareToken=undefined;victorianBlock?.close();victorianBlock=undefined;blockPainter=undefined;};
 type PreparedHistoricRoad=NonNullable<Awaited<ReturnType<typeof prepareHistoricalVictoriaRoad>>>;
 let historicRoad:PreparedHistoricRoad|undefined,historicPainter:typeof paintConservedWestStreet|undefined;
 let historicAttempt:typeof f|undefined,historicFlight:typeof f|undefined,historicToken:object|undefined;
 const retireHistoricRoad=()=>{historicToken=undefined;historicPainter=undefined;historicRoad?.dispose();historicRoad=undefined;historicFlight=undefined;};
 type PreparedWestDaylight=NonNullable<Awaited<ReturnType<typeof prepareWestGroundDaylight>>>;
 let westDaylight:PreparedWestDaylight|undefined,daylightPainter:typeof paintConservedWestStreet|undefined;
 let daylightAttempt:typeof f|undefined,daylightFlight:typeof f|undefined,daylightToken:object|undefined;
 const retireWestDaylight=()=>{daylightToken=undefined;daylightPainter=undefined;westDaylight?.close();westDaylight=undefined;daylightFlight=undefined;};
 const retireE1=()=>{retireWestDaylight();retireHistoricRoad();retireVictorianBlock();e1Pending?.signal.abort();e1Option?.close();e1Pending=undefined;e1Option=undefined;e1Flight=undefined;};
 const eastLightOwners=new Map<string,THREE.Material>();
 let eastDispatchFlight:typeof f|undefined,eastCourseEpoch={};
 const mapleGroundSeat=makeGroundFinishSession<typeof f,MapleGroundOffer>();
 const mapleGroundClock=()=>({sim:time,wall:performance.now()});
 let mapleDispatchFlight:typeof f|undefined,mapleEpoch={};
 const start=(i:number,trustedBegin=false,requestedBuildingPreview=false)=>{
  const eastFromDispatch=trustedBegin&&!requestedBuildingPreview&&ui.mode==='dispatch'&&
   i===ui.selected&&i===activeSite&&SITES[i]?.id===EAST_KENSINGTON_GABLES_REVIEW.id&&eastDispatchFlight===f&&
   mapleVisualRoom(eastCourseRoute);
  const mapleFromDispatch=trustedBegin&&!requestedBuildingPreview&&ui.mode==='dispatch'&&
   i===ui.selected&&i===activeSite&&SITES[i]?.id===KENSINGTON_MAPLE_DEPARTURE.id&&mapleDispatchFlight===f&&mapleVisualRoom();
  northStreetFlight=!!northStreetSeat&&trustedBegin&&!requestedBuildingPreview&&ui.mode==='dispatch'&&
   i===ui.selected&&i===activeSite&&SITES[i]?.id===NORTH_STREET_ROUTE&&northStreetSeat.readyForBegin();
  northRoadFlight=!!northRoadSeat&&trustedBegin&&!requestedBuildingPreview&&ui.mode==='dispatch'&&
   i===ui.selected&&i===activeSite&&SITES[i]?.id===NORTH_STREET_ROUTE&&northRoadSeat.readyForBegin();


  const matchingSouris=trustedBegin&&!requestedBuildingPreview&&i===ui.selected&&i===activeSite&&SITES[i]?.id===SOURIS_JOIN_ROUTE;
  const startedPavement=junctionPave?.begin(matchingSouris,junctionDispatchPermit,sourisJoin?.joinedSource());
  const startedSouris=sourisJoin?.snapshot(matchingSouris,()=>sourisCornerPermit('dispatch'));
  const startedContact=contactGround?.start(matchingSouris,contactGroundDispatch);
  const startedHarbour=sourisHarbour?.start(matchingSouris,()=>sourisCornerPermit('dispatch'),!!startedContact,
   reviewedSourisRoadside&&!!startedContact&&!!startedSouris&&!!startedPavement);
  const shouldStartSummerArt=trustedBegin&&!requestedBuildingPreview&&i===ui.selected&&i===activeSite;
  const apron31FromDispatch=!!summerApron31&&shouldStartSummerArt&&ui.mode==='dispatch'&&SITES[i]?.id===SPINNAKERS_STREET_ROUTE;
  const startedSummerArt=summerFacade?.begin(shouldStartSummerArt&&summerFacadePermit('dispatch'),spinnakersStreet?.state==='ready');
  const startedSummerBlock=summerBlock?.begin(shouldStartSummerArt&&summerFacadePermit('dispatch'),!!startedSummerArt);
  const startedSpinnakersStreet=spinnakersStreet?.begin(trustedBegin&&!requestedBuildingPreview&&i===ui.selected&&
   i===activeSite&&SITES[i]?.id===SPINNAKERS_STREET_ROUTE,()=>spinnakersStreetPermit('dispatch'));
  const startedCap44=ctownCap?.start(trustedBegin&&!requestedBuildingPreview&&i===ui.selected&&i===activeSite&&SITES[i]?.id===CAP44_ROUTE,()=>cap44Permit('dispatch'));
  if(requestedBuildingPreview){
   if(!ordinaryGrant||!ordinaryBegin(trustedBegin&&i===activeSite&&i===ui.selected&&SITES[i]?.id===ORDINARY_V2_SITE)){
    if(ordinaryPreviewFeedback)ordinaryPreviewFeedback.textContent='The building preview changed while you clicked. Try it when ready, or choose Begin flight for original scenery.';
    return;
   }
   if(ordinaryPreviewFeedback)ordinaryPreviewFeedback.textContent='';
  }else if(ordinaryGrant)ordinaryClose();
  else if(standardEnvelope)normalEnvelopeBegin(trustedBegin,i);
  const origin=civicFrontPreview&&SITES[i]?.id===SOURIS_CIVIC_ROUTE?spawn(SITES[i],sceneSurface):undefined;
  sourisCivicOpted=civicFrontPreview?.arm(frontChoice.asked&&trustedBegin&&ui.mode==='dispatch'&&i===activeSite&&i===ui.selected&&view===0&&
   !!origin&&f.time===0&&f.x===origin.x&&f.y===origin.y&&f.z===origin.z&&f.heading===origin.heading&&f.pitch===origin.pitch&&
   f.bank===0&&f.vertical===0&&f.speed===origin.speed&&f.throttle===origin.throttle&&f.status==='flying'&&
   ui.isLocalSceneryReady('Town Hall frontage'))===true;
  capeLightDispatchCamera(i,true);
  if(civicSite&&SITES[i]===MONTAGUE_CIVIC_SITE&&(!trustedBegin||ui.mode!=='dispatch'||i!==activeSite||i!==ui.selected||
    !civicReady||!civicAtOwnSpawn()||!civicRaster()||!buildings?.montagueCivicPainted||!ui.isLocalSceneryReady(MONTAGUE_CIVIC_LABEL))){
   i=SITES.findIndex(s=>s.id==='montague');ui.selected=i;
  }
  if(civicAsked)clearCivicReady();
  if(basinCoast){
   if(basinCoastLeaving)return;
   if(i!==basinCoastSite||basinCoastHeld||ui.mode==='map'||ui.mode==='crash'){leaveBasinCoast(i);return;}
   if(!trustedBegin||ui.mode!=='dispatch')return;
   const p=projectSite(SITES[i].lon,SITES[i].lat);
   if(i!==activeSite||i!==ui.selected||f.time!==0||f.x!==p.x||f.z!==p.z||
      !basinCoastReadyDisplayed||!ui.isLocalSceneryReady(basinCoastLabel)||!basinRaster()||
      world.basinStandardCoastLOD!==112||!world.basinStandardCoastReady({...p,reserve:basinSweep})){
    leaveBasinCoast(i);return;
   }
   basinCoastReadyDisplayed=false;
  }
  if(daltonSite&&daltonStart){
   const matching=i===activeSite&&i===ui.selected&&SITES[i]===DALTON_CAMPUS_ROUTE;
   const permitted=daltonCampusTakeReady({trusted:trustedBegin,dispatch:ui.mode==='dispatch',matching,
    painted:daltonReadyPainted,shown:ui.isLocalSceneryReady(DALTON_CAMPUS_LABEL),stockPath:matching&&daltonRaster(),
    origin:daltonStart,x:f.x,y:f.y,z:f.z,time:f.time,heading:f.heading});
   daltonReadyPainted=false;
   buildings?.beginDaltonCampusRoof(permitted);
  }
  const princeReadyAtClick=standardPrince&&trustedBegin&&i===activeSite&&i===ui.selected&&
   ui.mode==='dispatch'&&SITES[i]?.id===PRINCE_LANDSCAPE_ROUTE&&f.time===0&&princeReadyDisplayed&&
   world.princeLandscapeReady&&ui.isPrinceLandscapeReady();
  princeReadyDisplayed=false;
  forestPreview?.begin(trustedBegin&&i===activeSite&&i===ui.selected&&SITES[i]?.id===GEORGETOWN_AIR_ROUTE);
  seacowClay?.begin(trustedBegin&&i===activeSite&&i===ui.selected&&SITES[i]?.id===SEACOW_CLAY_ROUTE);
  const shoulderRoute=SITES[i]?.id==='kings-fields',shoulderFromDispatch=shoulderRoute&&trustedBegin&&ui.mode==='dispatch'&&
   i===ui.selected&&i===activeSite&&kingsShoulder?.stage==='ready'&&shoulderReadyDisplayed&&f.time===0&&
   f.x===projectSite(SITES[i].lon,SITES[i].lat).x&&f.z===projectSite(SITES[i].lon,SITES[i].lat).z&&ui.isLocalSceneryReady('Surveyed Kings field shoulder');
  shoulderReadyDisplayed=false;
  if(!shoulderFromDispatch)kingsShoulder?.reset();
  const woodFromDispatch=trustedBegin&&ui.mode==='dispatch'&&i===ui.selected&&i===activeSite&&
   SITES[i]?.id===WOOD_ISLANDS_HARBOUR_DEPARTURE.id;
  if(woodDry)world.setWoodDryContact();
  if(hangar9Apron)hangar9Apron.start(trustedBegin&&ui.mode==='dispatch'&&i===ui.selected&&i===activeSite&&
   SITES[i]?.id===HANGAR9_ROUTE&&!!buildings?.princeSurveyRoofActive&&!!buildings.princeRoofContactActive&&hangar9Apron.canPrepare());
  const eastRimFromDispatch=eastRimAsked&&trustedBegin&&ui.mode==='dispatch'&&i===ui.selected&&i===activeSite&&
   SITES[i]?.id===EAST_RIM_ROUTE;
  if(eastRimAsked&&SITES[i]?.id===EAST_RIM_ROUTE&&!eastRim)eastRimEarly=true;
  const basinFromDispatch=basinFinishAsked&&trustedBegin&&ui.mode==='dispatch'&&i===ui.selected&&i===activeSite&&
   SITES[i]?.id===BASIN_CANNERY_ROUTE;
  if(basinFinishAsked&&SITES[i]?.id===BASIN_CANNERY_ROUTE&&!basinFinish)basinFinishEarly=true;
  const railFromDispatch=railShingleAsked&&trustedBegin&&ui.mode==='dispatch'&&i===ui.selected&&i===activeSite&&
   SITES[i]?.id===RAIL_SHINGLE_ROUTE;
  if(railShingleAsked&&SITES[i]?.id===RAIL_SHINGLE_ROUTE&&!railShingle)railEarly=true;
  if(lightOption.visible&&capeLightAtlas){
   const wanted=capeLightRoute(i),seen=trustedBegin&&capeLightReadyDisplayed&&i===activeSite&&capeLightDispatch()&&
    ui.isLocalSceneryReady(NORTH_CAPE_LIGHT_LABEL);
   capeLightEpoch++;capeLightLoading=false;capeLightReadyDisplayed=false;
   capeLightPreview?.begin(wanted,seen,wanted&&capeLightSupported());
   if(capeVisitorOption.requested){
    if(wanted&&seen&&capeLightPreview?.phase==='active'&&visitorShown&&visitorPhase==='ready'&&visitorReady())visitorPhase='active';
    else resetVisitor(true);
   }
  }
  eastWallPreview?.begin(SITES[i]?.id??'',ui.mode==='dispatch'&&i===activeSite&&i===ui.selected,eastWallRenderer());
  forestStream.clearDispatchHeightRecovery();
  const seawardDeparture=!!seawardRoof&&ui.mode==='dispatch'&&i===activeSite&&i===ui.selected;
  timberFinish?.seal(harbourviewEpoch,i===activeSite&&trustedBegin&&!requestedBuildingPreview&&harbourviewDispatch());
  buildings?.beginStandardRusticoNeighbour(rusticoNeighbourCover==='ready'&&ui.mode==='dispatch'&&
   i===activeSite&&i===ui.selected&&SITES[i]?.id===RUSTICO_LIGHT_ROUTE&&rusticoNeighbourGround());
  knightCleared=knightStandard&&i===activeSite&&knightDispatch()&&buildings?.knightExteriorReady===true;
  // Snapshot at the actual Begin action, not the next animation frame:
  // a digest completing between click and first contact must stay stock.
  clearedRidgeGround=standardRidge&&ui.mode==='dispatch'&&i===activeSite&&SITES[i]?.id===KINGS_RIDGE_ROUTE&&
   buildings?.kingsRidgeOwnerLive===true?standardRidgeGround:undefined;
  buildings?.clearStandardIndustrialForFlight(standardIndustrial&&ui.mode==='dispatch'&&i===activeSite&&
   SITES[i]?.id===OLEARY_STANDARD_INDUSTRIAL_ROUTE);
  const riverFromDispatch=ui.mode==='dispatch'&&i===activeSite&&SITES[i]?.id===INDIAN_RIVER_ROUTE;
  const lakeFromDispatch=ui.mode==='dispatch'&&i===activeSite&&SITES[i]?.id===DALVAY_STANDARD_ROUTE;
  const cavendishFromDispatch=i===activeSite&&cavendishDispatch();
  const princeLowFieldFromDispatch=i===activeSite&&princeLowFieldDispatch();
  const quayFromDispatch=i===activeSite&&quayDispatch();
  const standFromDispatch=ui.mode==='dispatch'&&i===activeSite&&i===ui.selected&&!!standRoute(i);
  const side4Departure=side4?.phase==='ready'&&ui.isLocalSceneryReady(side4Label)?side4DispatchState():undefined;
  const clearedWest=!!side4Departure&&trustedBegin&&!requestedBuildingPreview&&ui.mode==='dispatch'&&
   i===ui.selected&&i===activeSite&&westCanArm();
  westRoad?.seal(side4,!!side4Departure&&trustedBegin&&!requestedBuildingPreview&&ui.mode==='dispatch'&&
   i===ui.selected&&i===activeSite&&SITES[i]?.id===SOURIS_SIDE4_ROUTE);
  harbourview?.seal(harbourviewEpoch,i===activeSite&&trustedBegin&&!requestedBuildingPreview&&harbourviewDispatch());
  const olDryGate=olDrySeat?.phase()==='ready'&&ui.isOlearyPavementReady()?olDryState(true):undefined;
  const serviceAtBegin=olService?.reserveBegin(!!olDryGate&&trustedBegin&&!requestedBuildingPreview&&
   ui.mode==='dispatch'&&i===ui.selected&&i===activeSite&&SITES[i]?.id===olDryTarget);
  const exteriorAtBegin=olearyExterior?.begin(trustedBegin&&!requestedBuildingPreview,
   !!olDryGate&&i===ui.selected&&i===activeSite&&ui.mode==='dispatch'&&canCheckOlearyExterior()&&
   buildings?.standardIndustrialReady===true&&buildings?.standardOlearyStationReady===true,
   ()=>olDrySeat?.phase()==='active');
  const groundAtBegin=olearyGround?.begin(trustedBegin&&!requestedBuildingPreview,
   !!exteriorAtBegin&&!!olDryGate,()=>olearyExterior?.active===true&&olDrySeat?.phase()==='active');
  const armE1=!!e1Option&&victorianOnly&&trustedBegin&&i===activeSite&&i===ui.selected&&
   ui.mode==='dispatch'&&e1Pending?.flight===f&&e1Option.begin();
  if(!armE1)retireE1();
  else if(requestedBuildingPreview||!victorianBlock?.begin())retireVictorianBlock();
  const armHistoric=!!historicRoad&&armE1&&!requestedBuildingPreview&&historicRoad.seal();
  if(!armHistoric)retireHistoricRoad();
  const armDaylight=!!westDaylight&&!!victorianBlock&&armHistoric&&westDaylight.ready();
  if(!armDaylight)retireWestDaylight();


  reposition(i);
  if(armE1)e1Flight=f;
  if(armHistoric)historicFlight=f;
  if(armDaylight)daylightFlight=f;
  const mapleStarted=mapleSeat.begin(mapleEpoch,f,()=>mapleFromDispatch&&SITES[i]?.id===KENSINGTON_MAPLE_DEPARTURE.id);
  const mapleRoadStarted=mapleRoadSeat.start(mapleEpoch,f,mapleStarted);
  mapleGroundSeat.start(mapleEpoch,f,mapleStarted&&mapleRoadStarted,mapleGroundClock());
  const eastRoadAtBegin=eastCourseSeat.start(eastCourseEpoch,f,eastFromDispatch);
  const eastGroundAtBegin=eastLightSeat.start(eastCourseEpoch,f,eastFromDispatch,mapleGroundClock());
  // Dispatch's flight object was replaced by reposition() above. The
  // only handoff for a prepared local path is this trusted Start callback.
  eastWalkDrew=false;
  eastWalkBeginEpoch=eastFromDispatch&&eastRoadAtBegin&&eastGroundAtBegin?eastCourseEpoch:undefined;
  try{eastWalkSeat.start(eastCourseEpoch,f,eastWalkBeginEpoch===eastCourseEpoch);}
  finally{eastWalkBeginEpoch=undefined;}
  const eastBaseStarted=eastBuildingSeat.start(eastCourseEpoch,f,eastFromDispatch);
  eastDistrictSeat.start(eastCourseEpoch,f,eastFromDispatch&&eastBaseStarted);
  eastDistrictBase=undefined;
  harbourview?.begin(harbourviewEpoch,f);
  timberFinish?.afterOriginalBegin(harbourviewEpoch,f,()=>buildings?.standardRusticoNeighbourActive===true,
   ()=>ui.mode==='flight'&&harbourviewRoom()&&document.hasFocus()&&ui.selected===activeSite&&SITES[activeSite]?.id===RUSTICO_LIGHT_ROUTE&&f.status==='flying');
  summerApron31?.begin(f,apron31FromDispatch&&SITES[i]?.id===SPINNAKERS_STREET_ROUTE);
  startedSouris?.(f);startedHarbour?.(f);startedContact?.(f);startedPavement?.(f);startedCap44?.(f);startedSpinnakersStreet?.(f);
  const olDryStarted=!!olDryGate&&i===ui.selected&&SITES[i]?.id===olDryTarget&&
   olDrySeat?.begin(olDryGate,f,trustedBegin&&!requestedBuildingPreview)===true;
  if(!olDryStarted)stopOlDry();
  if(side4Departure&&i===ui.selected&&i===activeSite&&SITES[i]?.id===SOURIS_SIDE4_ROUTE){
   if(!side4?.begin(side4Departure,trustedBegin&&!requestedBuildingPreview,f))retireSide4();
   else{
    side4Art?.sealRoof();
    if(clearedWest)westFlight=f;else suspendWest();
    westRoad?.begin(side4!,f);
   }
  }else retireSide4();
  princeDispatchClearance=princeReadyAtClick?f:undefined;
  princeMeasuredFlight=undefined;princeHeldFlight=undefined;
  if(shoulderRoute&&kingsShoulder)kingsShoulder.begin(f,shoulderFromDispatch,world.groundHeight(f.x,f.z));
  woodDry?.beginFlight(f,woodFromDispatch);
  basinFinish?.begin(basinFrame(),basinFromDispatch);
  eastRim?.begin(eastRimFrame(),eastRimFromDispatch);
  railShingle?.begin(railFrame(),railFromDispatch);
  if(seawardRoof){
   if(SITES[i]?.id===SEAWARD_ROUTE)seawardRoof.begin(seawardFrame(),seawardDeparture);
   else seawardRoof.reset();
  }
  dispatchStand?.begin(i,standFromDispatch,(p,plan)=>dispatchForestRaster()&&plan===standRoute(i)&&vegetation.takeDispatchStand(p,f.x,f.z,plan));
  standardRiverSeat?.begin(f,riverFromDispatch);
  quayAdmitted=quaySeat?.beginFlight(f,quayFromDispatch)===true;
  courtElected=courtSeat?.beginFlight(f,i===activeSite&&trustedBegin&&knightDispatch())===true;
  standardLakeSeat?.beginFlight(f,lakeFromDispatch);cavendishSeat?.begin(f,cavendishFromDispatch);
  princeLowFieldSeat?.beginFlight(f,princeLowFieldFromDispatch);ui.departure(i);
  exteriorAtBegin?.(f); // Original road is active and the real UI is now in Flight.
  startedSummerArt?.(f);
  startedSummerBlock?.(f);
  groundAtBegin?.(f);
  serviceAtBegin?.(f,olDryStarted);
 };
 ui=new UI(terrain,input,{start,resume:()=>ui.set('flight'),view:cameraCycle,sound:()=>void audio.toggle().then(v=>ui.setSound(v)).catch(()=>{}),pause,restart:()=>start(activeSite),
  engineState:()=>({out:f.engineOut,airborne:f.status==='flying'}),
  practiceFailure:(out:boolean)=>setEngineOut(f,out),
  chooseDeparture:(i:number)=>{
   if(ui.mode!=='dispatch')return;
   if(basinCoast&&SITES[i]?.id!==BASIN_CANNERY_ROUTE){leaveBasinCoast(i);return;}
   if(i!==activeSite){summerFacade?.reset();summerBlock?.reset();summerApron31?.reset(true);}
   if(i!==activeSite&&olDryAllowed){if(SITES[i]?.id===olDryTarget)refreshOlDry();else stopOlDry();}
   if(i!==activeSite)olearyExterior?.reset();
   if(i!==activeSite)olearyGround?.reset();
   if(i!==activeSite&&side4SupportedSearch){
    if(SITES[i]?.id===SOURIS_SIDE4_ROUTE)freshSide4();else retireSide4();
   }
   if(daltonSite&&i!==activeSite)clearDaltonReady();
   if(civicAsked&&i!==activeSite)clearCivicReady();
   if(i!==activeSite){seacowClay?.reset();forestPreview?.reset();princeReadyDisplayed=false;}
   if(i!==activeSite&&(capeLightRoute(i)||capeLightRoute(activeSite)||capeLightLabel))clearCapeLightDispatch();
   capeLightDispatchCamera(i);
   if(i!==activeSite&&(shoulderLabel||kingsShoulder))clearShoulderDispatch();
   if(i!==activeSite){
    hangar9Apron?.dispatch(false);
    seawardRoof?.reset();if(basinFinishAsked)resetBasinFinish();if(eastRimAsked)resetEastRim();if(railShingleAsked)resetRailShingle();
   }
   const plan=standRoute(i);
   dispatchStand?.select(i,plan?.route??'');
   forestStream.clearDispatchHeightRecovery();
   if(dispatchStand?.state==='waiting'&&plan===QUEENS_DISPATCH_STAND){
    forestStream.setDispatchHeightRecovery(plan.owner,plan.sha256,
     ()=>ui.mode==='dispatch'&&ui.selected===i&&activeSite===i&&dispatchStand?.state==='waiting'&&dispatchForestRaster());
   }
  },
  modeChanged:(before,after)=>{
   if(after==='dispatch'&&before!=='dispatch'||before==='flight'&&after!=='flight')stopHarbourview();
   if(after==='dispatch'&&before!=='dispatch')summerApron31?.reset(true);
   else if(after!=='flight'&&(before==='flight'||before==='dispatch'))summerApron31?.reset(false);
   if(after==='dispatch'&&before!=='dispatch'){spinnakersStreet?.reset();summerFacade?.reset();summerBlock?.reset();}
   else if(before==='flight'&&after!=='flight'){summerFacade?.reset(false);summerBlock?.reset(false);}
   if(after==='dispatch'&&before!=='dispatch')olearyExterior?.reset();
   if(after==='dispatch'&&before!=='dispatch')olearyGround?.reset();
   else if(before==='flight'&&after!=='flight')olearyGround?.reset(false);
   if(after==='dispatch'&&before!=='dispatch')contactGround?.reset();
   else if(after!=='dispatch'&&after!=='flight')contactGround?.reset(true);
   if(after==='dispatch'&&before!=='dispatch')ctownCap?.reset();
   else if(after!=='dispatch'&&after!=='flight')ctownCap?.reset(true);
   if(after==='dispatch'&&before!=='dispatch'){junctionPave?.reset();sourisJoin?.reset();sourisHarbour?.reset();}
   else if(after!=='dispatch'&&after!=='flight'){junctionPave?.reset(true);sourisJoin?.reset(true);sourisHarbour?.reset(true);}
   if(after==='dispatch'&&before!=='dispatch')refreshOlDry();
   else if(after!=='flight'&&before!=='dispatch')stopOlDry();
   if(after==='dispatch'&&before!=='dispatch')freshSide4();
   else if(after!=='flight'&&before!=='dispatch')retireSide4();
   if(civicAsked){
    clearCivicReady();
    if(civicSite&&ui&&after==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]===MONTAGUE_CIVIC_SITE&&!civicAtOwnSpawn())
     reposition(activeSite);
   }
   if(daltonSite&&(after==='dispatch'||(after!=='flight'&&after!=='paused'))){
    clearDaltonReady();
    if(after==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]===DALTON_CAMPUS_ROUTE&&f.time>0)
     reposition(activeSite);
   }
   if(basinCoast){
    basinCoastReadyDisplayed=false;
    if(after==='dispatch'&&basinCoastHeld){leaveBasinCoast(ui.selected);return;}
    if(after==='dispatch'&&before!=='dispatch'&&activeSite===basinCoastSite&&ui.selected===activeSite&&f.time>0)
     reposition(activeSite); // same original spawn; a fresh ready paint is required
   }
   if(capeLightAtlas&&(after==='dispatch'||before==='dispatch'&&after!=='flight')){
    clearCapeLightDispatch();
    if(after==='dispatch'){
     capeLightDispatchCamera(ui.selected);
     if(capeLightRoute(activeSite)&&ui.selected===activeSite&&f.time>0)reposition(activeSite);
    }
   }
   if(standardPrince&&(after==='dispatch'||before==='dispatch'&&after!=='flight')){
    princeReadyDisplayed=false;princeDispatchClearance=undefined;
    if(after==='dispatch'){
     if(princeMeasuredFlight||princeHeldFlight)world.clearPrinceLandscape();
     princeMeasuredFlight=undefined;princeHeldFlight=undefined;
     if(ui.selected===activeSite&&SITES[activeSite]?.id===PRINCE_LANDSCAPE_ROUTE&&f.time>0)reposition(activeSite);
    }
   }
   if(after==='dispatch'||after!=='flight'&&after!=='paused'){seacowClay?.reset();forestPreview?.reset();}
   if(forestAir.requested&&after==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===GEORGETOWN_AIR_ROUTE&&f.time>0)reposition(activeSite);
   if(seacowClayOption.requested&&after==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===SEACOW_CLAY_ROUTE&&f.time>0)
    reposition(activeSite);
   if(after==='dispatch'||before==='dispatch'&&after!=='flight'){
    if(shoulderLabel||kingsShoulder)clearShoulderDispatch();
    if(after==='dispatch'&&shoulderAllowed&&ui.selected===activeSite&&SITES[activeSite]?.id==='kings-fields'&&f.time>0)reposition(activeSite);
   }
   if(before==='dispatch'&&after!=='flight')seawardRoof?.reset();
   if(seawardRoof&&after==='dispatch'&&before!=='dispatch'&&ui.selected===activeSite&&
      SITES[activeSite]?.id===SEAWARD_ROUTE&&f.time>0){
    // Choose departure (not Resume) returns to the original harbour spawn
    // before the independently signed roof/wall checks can run a new visit.
    seawardRoof.reset();
    reposition(activeSite);
   }
   if(basinFinishAsked&&(after==='dispatch'||before==='dispatch'&&after!=='flight')){
    resetBasinFinish();
    // Re-arm from the same original spawn after actually choosing a departure
    // again, even if the select value did not change. Resume never visits Dispatch.
    if(after==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===BASIN_CANNERY_ROUTE&&f.time>0)
     reposition(activeSite);
   }
   if(eastRimAsked&&(after==='dispatch'||before==='dispatch'&&after!=='flight')){
    resetEastRim();
    if(after==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===EAST_RIM_ROUTE&&f.time>0)
     reposition(activeSite);
   }
   if(railShingleAsked&&(after==='dispatch'||before==='dispatch'&&after!=='flight')){
    resetRailShingle();
    if(after==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===RAIL_SHINGLE_ROUTE&&f.time>0)
     reposition(activeSite);
   }
  }},SITES,
  {search:standardSearch,url:standardURL.href,landmarkURL:landmarkURL.href,reloadFallback:daltonCampusReloadFallback(lightOption.explicit?{[NORTH_CAPE_LIGHT_ROUTE]:'northcape-wind-low'}:undefined,daltonAsked),
   shadowPreview:{url:location.href,supported:localBuildingShadowSupported(renderer.capabilities.maxTextureSize)}});
 if(seacowClayOption.requested){
  const native=renderer.renderBufferDirect,g=renderer.getContext(),cleanURL=location.href;
  const caps=renderer.capabilities,attr=g.getContextAttributes(),
   originalSamplePath=!!attr?.depth&&attr.antialias&&g.getParameter(g.SAMPLES)===4&&caps.isWebGL2&&
    caps.logarithmicDepthBuffer&&!caps.reversedDepthBuffer;
  const atlas=standardLandAtlasMatches(terrain,terrainSha,cover);
  const cw=new THREE.Vector2(),viewport=new THREE.Vector4();
  const eligible=()=>{
   if(location.href!==cleanURL||view!==0||ui.selected!==activeSite||SITES[activeSite]?.id!==SEACOW_CLAY_ROUTE||f.status!=='flying')return 'other' as const;
   if(ui.mode==='dispatch'&&f.time===0)return 'dispatch' as const;
   if(ui.mode==='flight'||ui.mode==='paused')return 'retained' as const;
   return 'other' as const;
  };
  const qualified=()=>{
   if(!atlas||!originalSamplePath||renderer.renderBufferDirect!==native||renderer.getContext()!==g||g.isContextLost())return false;
   const {x:w,y:h}=renderer.getDrawingBufferSize(cw),q=renderer.getViewport(viewport);
   return renderer.getRenderTarget()===null&&renderer.sortObjects&&renderer.autoClear&&renderer.autoClearColor&&renderer.autoClearDepth&&
    !renderer.localClippingEnabled&&!renderer.clippingPlanes.length&&!renderer.shadowMap.enabled&&!renderer.xr.enabled&&
    !renderer.xr.isPresenting&&!renderer.getScissorTest()&&!scene.overrideMaterial&&!scene.fog&&
    renderer.toneMapping===THREE.ACESFilmicToneMapping&&renderer.toneMappingExposure===1&&renderer.outputColorSpace===THREE.SRGBColorSpace&&
    w>=900&&h>=550&&w<=1920&&h<=1200&&w/h>=1.48&&w/h<=1.85&&q.x===0&&q.y===0&&
    Math.floor(q.z*renderer.getPixelRatio())===w&&Math.floor(q.w*renderer.getPixelRatio())===h&&
    camera.parent===null&&camera.layers.mask===1&&!camera.reversedDepth&&camera.fov===53&&camera.near===.08&&
    camera.far===350000&&camera.zoom===1&&camera.aspect===q.z/q.w&&camera.view===null&&camera.filmOffset===0;
  };
  let ended=false;
  const stop=()=>{ended=true;seacowClay?.dispose();};
  renderer.domElement.addEventListener('webglcontextlost',stop,{once:true});
  window.addEventListener('pagehide',stop,{once:true});
  window.addEventListener('popstate',stop,{once:true});
  if(eligible()==='dispatch')ui.setLocalScenery(SEACOW_CLAY_LABEL,'waiting');
  void import('./render/seacow-clay-preview/controller.ts').then(({SeacowClayPreview})=>{
   if(ended)return;
   seacowClay=new SeacowClayPreview(renderer,scene,camera,()=>world.seacowClayReceiver(),eligible,qualified,
    state=>ui.setLocalScenery(SEACOW_CLAY_LABEL,state),()=>ui.isLocalSceneryReady(SEACOW_CLAY_LABEL));
  }).catch(()=>{
   if(!ended&&eligible()==='dispatch')ui.setLocalScenery(SEACOW_CLAY_LABEL,'stock');
  });
 }
 if(forestAir.requested){
  const native=renderer.renderBufferDirect,g=renderer.getContext(),cleanURL=location.href,
   pixel=renderer.getPixelRatio(),
   requestedViewport=forestViewportMode(Math.floor(innerWidth*pixel),Math.floor(innerHeight*pixel),pixel);
  const caps=renderer.capabilities,attr=g.getContextAttributes(),
   originalSamplePath=!!attr?.depth&&attr.antialias&&g.getParameter(g.SAMPLES)===4&&caps.isWebGL2&&
    caps.logarithmicDepthBuffer&&!caps.reversedDepthBuffer;
  const atlas=standardLandAtlasMatches(terrain,terrainSha,cover);
  const cw=new THREE.Vector2(),viewport=new THREE.Vector4();
  const eligible=()=>{
   if(location.href!==cleanURL||view!==0||ui.selected!==activeSite||SITES[activeSite]?.id!==GEORGETOWN_AIR_ROUTE||f.status!=='flying')return 'other' as const;
   if(ui.mode==='dispatch'&&f.time===0)return 'dispatch' as const;
   if(ui.mode==='flight'||ui.mode==='paused')return 'retained' as const;
   return 'other' as const;
  };
  const qualified=(insideOwnWrapper=false)=>{
   if(!atlas||!originalSamplePath||(!insideOwnWrapper&&renderer.renderBufferDirect!==native)||renderer.getContext()!==g||g.isContextLost())return false;
   const {x:w,y:h}=renderer.getDrawingBufferSize(cw),q=renderer.getViewport(viewport);
   return renderer.getRenderTarget()===null&&renderer.sortObjects&&renderer.autoClear&&renderer.autoClearColor&&renderer.autoClearDepth&&
    !renderer.localClippingEnabled&&!renderer.clippingPlanes.length&&!renderer.shadowMap.enabled&&!renderer.xr.enabled&&
    !renderer.xr.isPresenting&&!renderer.getScissorTest()&&!scene.overrideMaterial&&!scene.fog&&
    renderer.toneMapping===THREE.ACESFilmicToneMapping&&renderer.toneMappingExposure===1&&renderer.outputColorSpace===THREE.SRGBColorSpace&&
    requestedViewport!==undefined&&forestViewportMode(w,h,renderer.getPixelRatio())===requestedViewport&&
    forestViewportDeviceStillMatches(requestedViewport,innerWidth,innerHeight,window.devicePixelRatio)&&
    (requestedViewport!=='wide-1280x720-1x'||q.z===w&&q.w===h&&g.drawingBufferWidth===w&&g.drawingBufferHeight===h)&&q.x===0&&q.y===0&&
    Math.floor(q.z*renderer.getPixelRatio())===w&&Math.floor(q.w*renderer.getPixelRatio())===h&&
    camera.parent===null&&camera.layers.mask===1&&!camera.reversedDepth&&camera.fov===53&&camera.near===.08&&
    camera.far===350000&&camera.zoom===1&&camera.aspect===q.z/q.w&&camera.view===null&&camera.filmOffset===0;
  };
  let ended=false;
  const stop=()=>{ended=true;forestPreview?.dispose();};
  renderer.domElement.addEventListener('webglcontextlost',stop,{once:true});
  window.addEventListener('pagehide',stop,{once:true});
  window.addEventListener('popstate',stop,{once:true});
  if(eligible()==='dispatch')ui.setLocalScenery(GEORGETOWN_AIR_LABEL,'waiting');
  void Promise.all([import('./render/georgetown-woodland-air/controller.ts'),verifyDecodedCover(cover)]).then(([{GeorgetownWoodlandAir},signed])=>{
   if(ended)return;
   if(!signed||signed!=='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'){
    if(eligible()==='dispatch')ui.setLocalScenery(GEORGETOWN_AIR_LABEL,'stock');return;
   }
   forestPreview=new GeorgetownWoodlandAir(renderer,scene,camera,vegetation,eligible,qualified,
    state=>ui.setLocalScenery(GEORGETOWN_AIR_LABEL,state),()=>ui.isLocalSceneryReady(GEORGETOWN_AIR_LABEL));
  }).catch(()=>{
   if(!ended&&eligible()==='dispatch')ui.setLocalScenery(GEORGETOWN_AIR_LABEL,'stock');
  });
 }
 if(dispatchForestEnabled)dispatchStand=new DispatchStand(ui.selected);
 const resize=()=>{stopHarbourview();olearyExterior?.reset(ui.mode==='dispatch');olearyGround?.reset(ui.mode==='dispatch');junctionPave?.reset(ui.mode!=='dispatch');contactGround?.reset(ui.mode!=='dispatch');ctownCap?.reset(ui.mode!=='dispatch');sourisJoin?.reset(ui.mode!=='dispatch');sourisHarbour?.reset(ui.mode!=='dispatch');if(olDrySeat&&olDrySeat.phase()!=='idle')stopOlDry();if(side4&&side4.phase!=='cold')retireSide4();if(civicAsked)clearCivicReady();renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();snap=true;};resize();window.addEventListener('resize',resize);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&ui.mode==='flight')ui.set('paused');acc=0;last=performance.now();input.clear();});
 window.addEventListener('pagehide',()=>{junctionPave?.reset(true);contactGround?.reset(true);ctownCap?.reset(true);sourisHarbour?.reset(true);kingsShoulder?.reset();stopCapeLight();},{once:true});
 window.addEventListener('popstate',stopCapeLight,{once:true});
 window.addEventListener('popstate',()=>{junctionPave?.reset(true);contactGround?.reset(true);ctownCap?.reset(true);},{once:true});
 if(olDryAllowed){
  window.addEventListener('pagehide',stopOlDry,{once:true});
  if(olearyExterior){
   const clear=()=>{olearyExterior.reset(false);olearyGround?.reset(false);};
   window.addEventListener('pagehide',clear,{once:true});
   window.addEventListener('popstate',clear);
   renderer.domElement.addEventListener('webglcontextlost',clear,{once:true});
  }
  window.addEventListener('popstate',stopOlDry);
  renderer.domElement.addEventListener('webglcontextlost',stopOlDry,{once:true});
 }
 if(side4SupportedSearch){
  window.addEventListener('pagehide',retireSide4,{once:true});
  window.addEventListener('popstate',retireSide4);
  renderer.domElement.addEventListener('webglcontextlost',retireSide4,{once:true});
 }
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stopHarbourview();junctionPave?.reset(true);contactGround?.reset(true);ctownCap?.reset(true);sourisHarbour?.reset(true);stopCapeLight();kingsShoulder?.reset();woodDry?.dispose();seawardRoof?.dispose();basinFinish?.dispose();eastRim?.dispose();railShingle?.dispose();princeLowFieldSeat?.reset();quaySeat?.reset();courtSeat?.reset();buildings?.syncStandardRusticoNeighbour(false);renderer.setAnimationLoop(null);failUI('Your browser lost the graphics context. Reload to restart the atlas; other GPU-heavy tabs can use the same memory.');});
 if(daltonSite){
  const retireDalton=()=>{daltonReadyPainted=false;daltonRetired=true;buildings?.releaseDaltonCampusRoof();};
  window.addEventListener('popstate',retireDalton,{once:true});
  window.addEventListener('pagehide',retireDalton,{once:true});
  renderer.domElement.addEventListener('webglcontextlost',retireDalton,{once:true});
 }
 const layerWarnings:string[]=[];const warn=(layer:string,e:unknown)=>{layerWarnings.push(layer);ui.setWarnings(layerWarnings);console.warn(layer+' layer unavailable',e);};
 let roads:Roads|undefined,buildings:Buildings|undefined,sidewalks:Sidewalks|undefined,parking:ParkingSurfaces|undefined;
 const civicFrontPreview=frontChoice.asked?new SourisCivicRoutePreview(import.meta.env.BASE_URL,renderer,scene,camera,
  ()=>buildings?.sourisCivicFrontSource()??Promise.resolve(undefined),s=>buildings?.sourisCivicFrontStill(s.mesh)===true):undefined;
 let basilicaSun:import('./render/basilica-local-sun.ts').BasilicaLocalSun|undefined;
 if(basilicaExterior==='authored'&&basilicaYardSunRequested(options)){
  const g=scene.getObjectByName('St. Dunstan’s Basilica') as THREE.Group|undefined;
  if(g?.isGroup&&g.userData.basilicaAppearance==='qualitative exterior')try{
   const {BasilicaLocalSun}=await import('./render/basilica-local-sun.ts');
   basilicaSun=new BasilicaLocalSun(renderer,scene,world,g,()=>roads,()=>sidewalks);
  }catch{ /* Optional sunlight cannot replace the selected architecture on failure. */ }
 }
 type NearDune={stamp:(typeof DUNE_RELIEF)[number]; box:readonly [number,number,number,number];
  asked:boolean;grade?:ReturnType<NonNullable<Awaited<ReturnType<typeof loadBoundedGrade>>>>};
 const nearDunes:NearDune[]=standardDuneRelief?DUNE_RELIEF.filter(s=>s.terrainSha256===terrainSha&&
  s.coverCompressedSha256===cover.sourceSha).map(stamp=>{
   const w=(terrain.right-terrain.left)/WORLD_COLS,d=(terrain.bottom-terrain.top)/WORLD_ROWS;
   const x=terrain.left+w*(stamp.tileX+stamp.firstX/SURVEY_LOD),z=terrain.top+d*(stamp.tileZ+stamp.firstZ/SURVEY_LOD);
   return {stamp,box:[x,z,x+w*stamp.cellsX/SURVEY_LOD,z+d*stamp.cellsZ/SURVEY_LOD],asked:false};
  }):[];
 let nearDuneIndex:ReturnType<typeof pinnedHogBuildingIndex>|undefined;
 function updateNearDunes(x:number,z:number,y:number){
  if(roads?.sourceGeometrySha256!==HOG_WEST_GRADE.roadSha256||!sidewalks||!parking)return;
  for(const row of nearDunes){
   const [a,b,c,d]=row.box,offset=Math.hypot(Math.max(0,a-x,x-c),Math.max(0,b-z,z-d));
   if(offset>1650)continue;
   const agl=y-Math.max(world.visualGroundHeight(x,z),world.groundHeight(x,z));
   if(agl>480||(agl<18&&offset<90))continue;
   if(row.grade){
    if(world.mountStandardDuneGrade(row.grade))row.grade=undefined;
   }else if(!row.asked){
    row.asked=true;
    const stamp=row.stamp;
    void Promise.all([nearDuneIndex??=pinnedHogBuildingIndex(worldBase),verifyDecodedCover(cover),loadBoundedGrade(stamp,worldBase)])
     .then(([index,decoded,make])=>{
      if(index&&make&&gradeAtlasMatches(stamp,terrainSha,cover.sourceSha,decoded))
       row.grade=make(terrain,(x,z)=>terrain.atlasElevation(x,z));
     }).catch(()=>{});
   }
  }
 }
 void addMainland(scene,daylight).then(t=>{mainland=t;if(daylight?.armed)daylight.gain.value=1;}).catch(e=>warn('Mainland',e));
 const explicitGravel=options.has('gravelSurfaceStudy')&&!sceneryReviewBlock('gravelSurfaceStudy',options);
 const standardGravel=standardGravelSurfaceRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover);
 const gravelSurface=explicitGravel?new GravelSurfaceStudy(import.meta.env.BASE_URL):
  standardGravel?new GravelSurfaceStudy(import.meta.env.BASE_URL,fetch,{
   verifyScene:async()=>await verifyDecodedCover(cover)===CANOPY_FENCE.pins.coverDecoded
  }):undefined;
 const confederationTrail=confederationTrailRequested(options)&&confederationTerrainPins(terrainSha,cover.sourceSha)?
  new ConfederationTrail(scene,world,worldBase,gl.getContextAttributes()?.antialias===true,undefined,supportsOpaqueCoverage(gl)):undefined;
 const gravelDrySeat=(x:number,y:number,z:number)=>world.surface(x,z).land&&y>=world.visualGroundHeight(x,z)-.012;
 const startRoads=(prepared?:Awaited<typeof montagueRoadJob>)=>Roads.create(scene,terrain,world.buildingShadows,
  terrain.inlandGrids.length?()=>world.nearInlandGrids():undefined,options.has('seatedRoads')?world:undefined,
  cover.montague||cover.baywalk?world:undefined,prepared,world.capeShadow,gravelSurface?.look,supportsOpaqueCoverage(gl));
 const roadReady=(preRoadJob?preRoadJob.then(startRoads):startRoads()).then(v=>{roads=v;world.registerBordenRoads(v.bordenStockRoads());return v;}).catch(e=>{warn('Road',e);});
 if(tryMappedLaneCanopy)void roadReady.then(r=>{
  const lane=mappedLaneCanopy(terrain,cover,terrainSha,r?.sourceGeometrySha256);
  if(lane)vegetation.installOpenRoadLane(lane);
 });
 const gablesStandard=standardGreenGablesHouseRequested(options)&&standardLandAtlasMatches(terrain,terrainSha,cover)&&
  terrainSha===GABLES.terrain&&cover.sourceSha===GABLES.cover;
 let gablesProof:'cold'|'checking'|'ready'|'held'='cold',gablesRoute=false;
 const houseSeat=()=>{
  const y=world.visualGroundHeight(...GABLES.centroidXZ);
  return y>=11.26&&y<=13.44;
 };
 const ordinaryHouseSeat=()=>{
  if(!gablesRoute)return false;
  if(gablesProof==='cold'){
   gablesProof='checking';
   void verifyDecodedCover(cover).then(h=>{gablesProof=h===GABLES.coverDecoded?'ready':'held';})
    .catch(()=>{gablesProof='held';});
  }
  return gablesProof==='ready'&&houseSeat();
 };
 const greenGablesGate=tryGreenGables&&terrainSha===GABLES.terrain&&cover.sourceSha===GABLES.cover&&
  cover.sourceDecodedSha===GABLES.coverDecoded?houseSeat:gablesStandard?ordinaryHouseSeat:undefined;
 const barnStandard=greenGablesBarnStandardRequested(options)?greenGablesBarnStandardGate(world,terrainSha,cover):undefined;
 const barnGate=tryBarn&&greenGablesBarnAtlasMatches(terrainSha,cover.sourceSha,cover.sourceDecodedSha)?greenGablesBarnGate(world):barnStandard;
 const rusticoEnvelopeAllowed=!showBuildingShadows&&!options.has('inlandRelief')&&!options.has('surveyRelief')&&
  !options.has('legacyRusticoMassing')&&(!!rusticoCohort||options.has('rusticoMassingReview'));
 const railSeat=railAsked&&world.buildingShadows&&renderer.capabilities.maxTextureSize>=1536&&
  SIDEWALKS.sha256===RAIL.sidewalk&&MAPPED_PARKING.sha256===RAIL.parking?railGround(world,terrainSha,()=>roads?.sourceGeometrySha256):undefined;
 const defaultRailSeat=railStandardRequested(options)&&SIDEWALKS.sha256===RAIL.sidewalk&&MAPPED_PARKING.sha256===RAIL.parking?
  standardRailGround(world,terrainSha,()=>roads?.sourceGeometrySha256):undefined;
 const railReview=railSeat&&world.buildingShadows?{ground:railSeat,shadows:world.buildingShadows}:
  defaultRailSeat?{ground:defaultRailSeat,standard:true as const}:undefined;
 const stDavidsSeat=stDavidsAsked&&world.buildingShadows&&renderer.capabilities.maxTextureSize>=1536&&
  SIDEWALKS.sha256===ST_DAVIDS.sidewalk&&MAPPED_PARKING.sha256===ST_DAVIDS.parking?stDavidsGround(world,terrainSha,()=>roads?.sourceGeometrySha256):undefined;
 const standardStDavidsSeat=stDavidsStandardRequested(options)&&SIDEWALKS.sha256===ST_DAVIDS.sidewalk&&MAPPED_PARKING.sha256===ST_DAVIDS.parking?
  standardStDavidsGround(world,terrainSha,()=>roads?.sourceGeometrySha256):undefined;
 const stDavidsReview=stDavidsSeat&&world.buildingShadows?{ground:stDavidsSeat,shadows:world.buildingShadows}:
  standardStDavidsSeat?{ground:standardStDavidsSeat,standard:true as const}:undefined;
 const paintGeorgetownSun=stDavidsReview?.standard&&!options.has('stockStDavidsGroundSun')&&
  georgetownSunMatches(terrainSha,world.sun.toArray());
 let georgetownGroundSun:Awaited<ReturnType<typeof loadChurchGroundSun>>,georgetownSunPending:typeof georgetownGroundSun;
 let georgetownSunFetched=false;
 const eastWallPrivate=eastWallOption.requested,eastWallGain={value:0};
 const eastWallArea=[{id:'east-point-ordinary-shells',p:projectSite(-61.9718333333,46.4525277778),r:278}] as const;
 const wallMode=townWallMode(options);
 const townWallOptics=wallMode?{panorama:sky,gain:{value:1},mode:wallMode,areas:wallMode==='core'?TOWN_WALL_CORE_AREAS:undefined}:undefined;
 const eastWallOptics=eastWallPrivate?{panorama:sky,gain:eastWallGain,areas:eastWallArea,eastSingleScope:true}:undefined;
 const eastWallRenderer=()=>{
  const g=renderer.getContext() as WebGL2RenderingContext;
  if(g.isContextLost()||renderer.getRenderTarget()!==null||g.isEnabled(g.SCISSOR_TEST))return false;
  const v=g.getParameter(g.VIEWPORT) as Int32Array;
  if(v[0]!==0||v[1]!==0||v[2]!==g.drawingBufferWidth||v[3]!==g.drawingBufferHeight||
     Math.abs(camera.aspect-g.drawingBufferWidth/g.drawingBufferHeight)>.005)return false;
  return !!mainland&&!!roads&&!!buildings&&terrainSha==='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d'&&
   cover.sourceDecodedSha==='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'&&
   !g.isContextLost()&&renderer.getRenderTarget()===null&&!renderer.xr.isPresenting&&!scene.overrideMaterial&&
   g.getParameter(g.SAMPLES)===4&&g.getParameter(g.ALPHA_BITS)===8&&g.getParameter(g.DEPTH_BITS)===24&&
   g.drawingBufferWidth>=800&&g.drawingBufferWidth<=4096&&g.drawingBufferHeight>=480&&g.drawingBufferHeight<=2160;
 };
 // The unqualified alternate light/ground paths keep the ordinary tile.
 const sourisEastShadows=showBuildingShadows&&renderer.capabilities.maxTextureSize>=1536?world.buildingShadows:undefined;
 const sourisEastRequest=(showBuildingShadows&&!sourisEastShadows)||options.get('scenery')==='detail'||options.has('surveyRelief')||options.has('inlandRelief')?undefined:
  sourisEastGround(world,terrainSha,()=>roads?.sourceGeometrySha256);
 const waterfrontWallsRequested=!!seawardRoof;
 let queensWallOwner:ReturnType<Buildings['observeQueensWaterfrontWallOwner']>;
 const buildingReady=Buildings.create(scene,terrain,sourisLighting,world.buildingShadows,spinnakers,preBuildingJob,options.has('beaconsfieldReview')&&!sceneryReviewBlock('beaconsfieldReview',options),greenGablesGate,barnGate,rusticoEnvelopeAllowed,churchCohort?.art,railReview,stDavidsReview,townWallOptics,standardRidge||standardRiver,eastWallOptics).then(v=>{
  if(summerFacadeEntry)summerFacadeRead=v.observeSpinnakersFacadeOwner();
  if(waterfrontWallsRequested)queensWallOwner=v.observeQueensWaterfrontWallOwner();
  if(northStreetSeat)northStreetRead=v.observeNorthStreetOwner();
  if(side4SupportedSearch)v.enableOrdinarySourisFaceSource();
  if(enabledModules)v.qaEnableOrdinaryV2(enabledModules[0]);
  else if(standardModules&&standardEnvelope?.state==='requested')v.qaEnableOrdinaryV2(standardModules[0]);
  if(eastRoofChoice(peerSearch)==='standard'&&terrainSha==='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d'&&terrain.coastalRefinements.includes('east-cliff-v1'))v.enableStandardEastRoofs();
  if(eastRimAsked)eastRimRead=v.observeEastRimOwner();
  if(capeVisitorOption.requested)visitorRead=v.observeNorthCapeVisitorOwner();
  if(hangar9Apron){
   const read=v.observeHangar9Owner();
   hangar9Apron.setReader(read,()=>v.princeSurveyRoofActive&&v.princeRoofContactActive);
  }
  if(eastWallPrivate){
   const read=v.observeEastVillageChunk();
   eastWallPreview=makeEastPointWallPreview(true,read,{
    position:'a5e6aaf4801b402f24490ed99e1288ae442c86d033108caa5838e190e281ba2b',
    fit:'2f21446d2d58c325862075c9842671789e43b2e5d65f6734682d6cd4b0cfe2ba',
    roof:'2377a078ba4134ee374350179c76e526d35ca314f4e332c5e9bf0175bbf16aa4',
   },{gain:eastWallGain});
  }
  if(seawardRoof)seawardRoof.setObserver(v.observeQuartermasterSeawardRoof());
  if(localRiverLens)v.enableStrictIndianLens();
  if(ridgePreview)v.enableStrictRidgeOwner();
  if(standardRidge)v.enableStandardKingsRidge();
  if(standardRiver)v.enableStandardIndianRiver();
  if(rusticoHarbourRoofRequested(options))v.enableRusticoHarbourRoof();
  if(!roofToneVeto&&newGlasgowRoofToneRequested(options))v.enableNewGlasgowRoofTone();
  if(rusticoNeighbourStandard)v.enableStandardRusticoNeighbour();
  if(olearyAccessRoofRequested(options))v.enableOlearyAccessRoof();
  if(olearyCompoundRoofsRequested(options)&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4)
   v.enableOlearyCompoundRoofs();
  if(schoolFinishRequested)v.enableGeorgetownSchoolWalls(olearyLinkPrograms(renderer,camera,scene,1,false,7400));
  if(useVictoria)v.enableVictoriaVacancy();
  if(tignishRoofRequested(options)){v.enableTignishRoof();v.enableCapitalSourceRoof();}
  if(daltonSite)v.enableDaltonCampusRoof();
  if(useElmira)v.enableElmiraStation();
  if(foundersWestRequested(options)){
   const [x,z]=FOUNDERS_WEST.xz;
   const eligible=()=>SITES[activeSite].id===FOUNDERS_WEST_ROUTE&&
    (ui.mode==='flight'||ui.mode==='paused'||((ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&(ui.previous==='flight'||ui.previous==='paused')))&&
    f.y<270&&Math.hypot(f.x-x,f.z-z)<1700;
   v.enableFoundersWest({render:renderer,camera,eligible,
    local:()=>Math.hypot(camera.position.x-x,camera.position.z-z)<550&&camera.position.y<270,
    preflight:olearyLinkPrograms(renderer,camera,scene,1,false,7400)});
  }
  if(sourisWestFacingRequested(options))v.enableSourisWestFacing(olearyLinkPrograms(renderer,camera,scene,1,false,2400));
  if(standardPrinceSurveyRoof(options))v.enablePrinceSurveyRoof(standardPrinceRoofContact(options)&&princeSkyBudget(renderer.capabilities.maxFragmentUniforms));
  if(panmurePasture)pastureOwner=v.observeSourceChunk(PASTURE.owner,PASTURE.offset,PASTURE.size);
  const station=olearyExteriorRequested(options),industrial=olearyIndustrialStudyRequested(options)&&olearyIndustrialDry(terrain,cover);
  const warehouse=station&&industrial&&olearyWarehouseRequested(options);
  if((station||industrial)&&olearySiteAllows(terrain,terrainSha,cover)){
   v.enableOlearyExterior({center:olearyGradeCenter(terrain),link:olearyLinkPrograms(renderer,camera,scene,5,industrial),verifiedCover:async()=>await verifyDecodedCover(cover)===CANOPY_FENCE.pins.coverDecoded,
    ground:()=>{const p=camera.position;return olearyCloseCamera(p.x,p.y,p.z)?world.olearyRenderGround():undefined;}},
    industrial?{station,industrialLink:olearyLinkPrograms(renderer,camera,scene,2,true),
     warehouse:warehouse?{row:undefined,link:olearyLinkPrograms(renderer,camera,scene,4,true)}:undefined}:undefined);
  }
  if(standardIndustrial&&!station&&!industrial&&terrainSha&&olearySiteAllows(terrain,terrainSha,cover)&&olearyIndustrialDry(terrain,cover)){
   const route=()=>SITES[activeSite].id===OLEARY_STANDARD_INDUSTRIAL_ROUTE;
   v.enableStandardIndustrial({terrainSha,cover,link:olearyLinkPrograms(renderer,camera,scene,2,true,4800),
    stationLink:standardOlearyStation?olearyLinkPrograms(renderer,camera,scene,5,true):undefined,
    ground:()=>{const p=camera.position;return olearyCloseCamera(p.x,p.y,p.z)?world.olearyRenderGround():undefined;},
    preparing:()=>route()&&ui.mode==='dispatch'&&ui.selected===activeSite,
    flying:()=>route()&&(ui.mode==='flight'||ui.mode==='paused'||ui.mode==='crash'||
     (ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&
     (ui.previous==='flight'||ui.previous==='paused'||ui.previous==='crash'))});
  }
  const explicitDalvay=dalvayExteriorRequested(options);
  // Use the raw query for new defaults, so profile parsing cannot hide an
  // incompatible review switch. Current UI route, not the URL, owns admission.
  const standardDalvay=!explicitDalvay&&standardDalvayExteriorRequested(new URLSearchParams(standardSearch))&&
   !showBuildingShadows&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
  if((explicitDalvay||standardDalvay)&&dalvaySiteSupports(terrain,terrainSha,cover)){
   const [x,z]=DALVAY.xz,eyeRange=()=>Math.hypot(camera.position.x-x,camera.position.z-z);
   const standard=standardDalvay?{
    scope:()=>dalvayDefaultFlight(SITES[activeSite].id,ui.mode,ui.previous)&&f.status==='flying'&&
     f.y<DALVAY_STANDARD_RANGE.maxY&&Math.hypot(f.x-x,f.z-z)<DALVAY_STANDARD_RANGE.near&&
     eyeRange()<DALVAY_STANDARD_RANGE.near&&!gl.isContextLost()&&!renderer.getRenderTarget()&&!renderer.xr.isPresenting&&camera.layers.mask===1,
    early:()=>eyeRange()>DALVAY_STANDARD_RANGE.prepare,
    link:olearyLinkPrograms(renderer,camera,scene,5,true),
   }:undefined;
   v.enableDalvayExterior({verifiedCover:async()=>await verifyDecodedCover(cover)===CANOPY_FENCE.pins.coverDecoded,
    resident:()=>eyeRange()<3200&&camera.position.y<435&&world.dalvayGroundReady(),standard},
    explicitDalvay&&dalvayGlazingRequested(options)&&daylight&&certifiedSky?.texture===sky?
     {verified:certifiedSky,panorama:sky,scene,viewer:camera,engine:renderer,report:active=>{dalvayGlazingActive=active;}}:undefined);
  }
  const explicitSeacow=seacowExteriorRequested(options);
  if((explicitSeacow||standardSeacowExteriorRequested(options))&&seacowSiteSupports(terrain,terrainSha,cover)){
   const [x,z]=SEACOW.xz;
   v.enableSeacowExterior({floor:basilicaGround(terrain),verifiedCover:async()=>await verifyDecodedCover(cover)===CANOPY_FENCE.pins.coverDecoded,
    prepare:explicitSeacow?undefined:()=>seacowDefaultFlight(SITES[activeSite].id,ui.mode,ui.previous)&&
     Math.hypot(f.x-x,f.z-z)<2700&&f.y<390,
    resident:()=>world.seacowGroundReady()&&Math.hypot(camera.position.x-x,camera.position.z-z)<2700&&camera.position.y<390});
  }
  const explicitKnight=sourisKnightRequested(options);
  if((explicitKnight||knightStandard)&&knightGroundSupports(terrain,terrainSha,cover)){
   const [x,z]=KNIGHT_SEAT.xz;
   const ordinary=knightStandard&&!explicitKnight;
   v.enableKnightExterior({floor:basilicaGround(terrain),verifiedCover:async()=>await verifyDecodedCover(cover)===CANOPY_FENCE.pins.coverDecoded,
    resident:()=>world.knightGroundReady()&&Math.hypot(camera.position.x-x,camera.position.z-z)<2400&&camera.position.y<365&&
      (!ordinary||!gl.isContextLost()&&!renderer.getRenderTarget()&&!renderer.xr.isPresenting&&camera.layers.mask===1&&
       supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4),
    standard:ordinary?{
     dispatch:knightDispatch,
     prepare:()=>{
      if(world.detailState().loading!==0)return false;
      const d=v.diagnostics();return d.ready>0&&!d.loading&&!d.pending;
     },
     flight:()=>knightCleared&&SITES[activeSite].id===KNIGHT_STANDARD_ROUTE&&f.status==='flying'&&
       (ui.mode==='flight'||ui.mode==='paused'||((ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&
         (ui.previous==='flight'||ui.previous==='paused'))),
     link:async(art,signal,eligible)=>(await import('./render/souris-knight-program-gate.ts'))
       .linkKnightPrograms(renderer,camera,scene,art,signal,eligible),
    }:undefined});
  }
  if(pointPrim)v.enablePointPrim();
  if(barnStandard)v.enableNearBarn();
  if(gablesStandard)v.enableNearHouse();
  if(sourisEastRequest)v.enableSourisEast(sourisEastRequest,sourisEastShadows);
  if(downtownSceneryCompatible(options)){
   v.enableSummersideRoofCohort();
   if(terminalWallPreviewRequested(options))v.enableTerminalWallPreview(renderer,camera,import.meta.env.DEV||options.has('diagnostics'));
  }
  const nearWharf=standardWharfRequested(options)?standardWharfLoader(worldBase,cover,terrain,terrainSha):undefined;
  if(nearWharf)v.enableStandardWharf(nearWharf);
  return buildings=v;
 }).catch(e=>{if(daltonSite)daltonBuildingFailed=true;if(civicSite)civicFailed=true;warn('Building',e);});
 if(mappedCrossingsRequested(new URLSearchParams(peerSearch))&&standardLandAtlasMatches(terrain,terrainSha,cover)){
  void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(async([r,b,s,p])=>{
   const pins=CANOPY_FENCE.pins;
   if(r&&s&&p&&r.sourceGeometrySha256===pins.road&&b?.sourceAtlasSha256===pins.buildings&&
      SIDEWALKS.sha256===pins.sidewalk&&MAPPED_PARKING.sha256===pins.parking&&await verifyDecodedCover(cover)===pins.coverDecoded)r.enableMappedCrossings();
  }).catch(()=>{});
 }
 if(confederationTrail)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  confederationTrail.permit(s&&p&&confederationSceneryPins(r?.sourceGeometrySha256,b?.sourceAtlasSha256,SIDEWALKS.sha256,MAPPED_PARKING.sha256)?
   ()=>verifyDecodedCover(cover):undefined);
 }).catch(()=>confederationTrail.permit(undefined));
 if(marsh)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  const pin=CANOPY_FENCE.pins;
  marsh.permit(!!s&&!!p&&r?.sourceGeometrySha256===pin.road&&b?.sourceAtlasSha256===pin.buildings&&
   SIDEWALKS.sha256===pin.sidewalk&&MAPPED_PARKING.sha256===pin.parking);
 }).catch(()=>marsh.permit(false));
 if(panmurePasture)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  const pin=CANOPY_FENCE.pins;panmurePasture.permit(!!s&&!!p&&r?.sourceGeometrySha256===pin.road&&b?.sourceAtlasSha256===pin.buildings&&
   String(SIDEWALKS.sha256)===pin.sidewalk&&String(MAPPED_PARKING.sha256)===pin.parking);
 }).catch(()=>panmurePasture.permit(false));
 if(regionalCanopy)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  regionalCanopy.qualifyLayers(!!s&&!!p&&regionalLayers(r?.sourceGeometrySha256,b?.sourceAtlasSha256,SIDEWALKS.sha256,MAPPED_PARKING.sha256));
 }).catch(()=>regionalCanopy.qualifyLayers(false));
 if(stdRustico)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  stdRustico.qualifyLayers(!!s&&!!p&&standardRusticoLayers(r?.sourceGeometrySha256,b?.sourceAtlasSha256,SIDEWALKS.sha256,MAPPED_PARKING.sha256));
 }).catch(()=>stdRustico.qualifyLayers(false));
 if(pointPrim)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  pointPrim.qualifyLayers(!!s&&!!p&&pointPrimLayers(r?.sourceGeometrySha256,b?.sourceAtlasSha256,SIDEWALKS.sha256,MAPPED_PARKING.sha256));
 }).catch(()=>pointPrim.qualifyLayers(false));
 if(hog)void Promise.all([roadReady,buildingReady]).then(([r,b])=>{
  if(hogInfrastructureMatches(r?.sourceGeometrySha256,b?.sourceAtlasSha256))hog.opacity.value=1;
 });
 if(basinSandStandard)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  const pin=CANOPY_FENCE.pins;
  if(s&&p&&r?.sourceGeometrySha256===pin.road&&b?.sourceAtlasSha256===pin.buildings&&
     String(SIDEWALKS.sha256)===pin.sidewalk&&String(MAPPED_PARKING.sha256)===pin.parking)
   basinSandStandard.permit(async()=>await verifyDecodedCover(cover)===pin.coverDecoded);
 }).catch(()=>{});
 if(grassCoast&&grassCoastModule)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  if(s&&p&&grassCoastModule.duneGrassInfrastructure(r?.sourceGeometrySha256,b?.sourceAtlasSha256,SIDEWALKS.sha256,MAPPED_PARKING.sha256))
   grassCoast.permit(standardGrassCoast?async()=>grassCoastModule.duneGrassBase(terrainSha,cover.sourceSha,await verifyDecodedCover(cover)):undefined);
 });
 if(duneSand&&duneLibrary)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
  if(s&&p&&duneLibrary.duneSandOverlays(r?.sourceGeometrySha256,b?.sourceAtlasSha256,SIDEWALKS.sha256,MAPPED_PARKING.sha256))
   duneSand.certifyNear(async()=>duneLibrary.duneSandSources(terrainSha,cover.sourceSha,await verifyDecodedCover(cover)));
 });
 if(rollingModule){
   rollingPreflight='base layers';
   void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(async([r,b,s,p])=>{
    const pin=rollingModule.canopyFenceMatches({
     terrain:terrainSha,cover:cover.sourceSha,coverDecoded:cover.sourceDecodedSha,
     road:r?.sourceGeometrySha256,buildings:b?.sourceAtlasSha256,sidewalk:SIDEWALKS.sha256,parking:MAPPED_PARKING.sha256
    });
    if(!s||!p||churchCohort||!pin){rollingPreflight='base sources not verified';return;}
    rollingPreflight='loading optional fence';
    const fence=await rollingModule.loadCanopyFence(worldBase,fetch,7500);
    if(!fence){rollingPreflight='optional fence unavailable';return;}
    vegetation.attachRollingShadows(scene,world,fence,rollingModule.RollingTreeShadows);
    rollingPreflight=vegetation.rollingShadowState?'mounted':'stock shader mismatch';
   }).catch(()=>{rollingPreflight='optional receiver unavailable';});
 }else if(rollingAsked)rollingPreflight='optional code unavailable';
 if(fairway)void Promise.all([roadReady,buildingReady]).then(([r,b])=>{
  if(fairwayGeometryMatches(r?.sourceGeometrySha256,b?.sourceAtlasSha256))fairway.strength.value=1;
 });
 if(useTrail)void Promise.all([roadReady,buildingReady]).then(([r,b])=>{
  if(gablesGravelGeometryMatches(r?.sourceGeometrySha256,b?.sourceAtlasSha256))world.trailStrength.value=1;
 });
 if(useGravel)void Promise.all([roadReady,buildingReady]).then(([r,b])=>{
  if(gablesGravelGeometryMatches(r?.sourceGeometrySha256,b?.sourceAtlasSha256))world.gravelStrength.value=1;
 });
 if(grass)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(([r,b,s,p])=>{
   if(!!s&&!!p&&String(SIDEWALKS.sha256)===GRASS_SOURCE_PINS.sides&&String(MAPPED_PARKING.sha256)===GRASS_SOURCE_PINS.parking&&
     r?.sourceGeometrySha256===GRASS_SOURCE_PINS.road&&b?.sourceAtlasSha256===GRASS_SOURCE_PINS.buildings)grass.start();
   else grass.dispose();
 }).catch(()=>grass.dispose());
 if(fieldStudy)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking,verifyDecodedCover(cover)]).then(([r,b,s,p,decoded])=>{
  fieldStudy.admitted=fieldLayersMatch(r?.sourceGeometrySha256,b?.sourceAtlasSha256,s?SIDEWALKS.sha256:undefined,p?MAPPED_PARKING.sha256:undefined,decoded);
 }).catch(()=>{fieldStudy.admitted=false;});
 let mappedFieldPinned:Promise<boolean>|undefined;
 const mappedFieldProof=()=>mappedFieldPinned??=Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking,verifyDecodedCover(cover)])
   .then(([r,b,s,p,decoded])=>cropFieldAtlasMatches(terrainSha,cover.sourceSha,decoded)&&
    fieldLayersMatch(r?.sourceGeometrySha256,b?.sourceAtlasSha256,s?SIDEWALKS.sha256:undefined,
     p?MAPPED_PARKING.sha256:undefined,decoded)).catch(()=>false);
 // Preserve the former opt-in art if roads, pedestrian source, building row, grade or canopy contract is unavailable.
 // Only the final near call starts an extra download, after the signed art is already resident.
 let museumInputs=false,museumTried=false,museumShadow:MuseumShadowDelta|undefined;
 let museumGrade:ReturnType<NonNullable<Awaited<ReturnType<typeof loadBoundedGrade>>>>|undefined;
 if(museumAsked)void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking,verifyDecodedCover(cover)]).then(([rd,bl,sw,pk,ok])=>{
  const pins=BEACON_RECEIVERS.fences;
  museumInputs=!!sw&&!!pk&&ok===BEACON_GRADE.coverDecodedSha256&&gradeAtlasMatches(BEACON_GRADE,terrainSha,cover.sourceSha,ok)&&
   rd?.sourceGeometrySha256===pins.roads&&bl?.sourceAtlasSha256===pins.allBuildings&&SIDEWALKS.sha256===pins.sidewalk&&MAPPED_PARKING.sha256===pins.parking;
 }).catch(()=>{});
 const museumRange=(x:number,y:number,z:number)=>Math.hypot(x-5104.224,z-29805)<680&&y<265;
 const updateMuseumGround=(permitted:boolean)=>{
  const author=permitted&&museumInputs&&buildings?.beaconsfieldPreviewActive&&museumRange(camera.position.x,camera.position.y,camera.position.z);
  if(author&&!museumTried){
   museumTried=true;
   void Promise.all([loadBoundedGrade(BEACON_GRADE,worldBase),import('./render/beaconsfield-grade/receiver.ts')]).then(([make,library])=>{
    if(make){museumGrade=make(terrain,(x,z)=>terrain.atlasElevation(x,z));museumShadow=new library.MuseumShadowDelta(scene,renderer.capabilities.maxTextures);}
   }).catch(()=>{});
  }
  if(!museumShadow||!museumGrade)return;
  const roster=vegetation.beaconsfieldShadowRoster();
  try{
   const local=author?world.stageBeaconsfieldNear(museumGrade,museumShadow.positiveGround):undefined,match=museumShadow.update(roster,local);
   if(!world.setBeaconsfieldGround(match)&&match)museumShadow.clear(roster);
  }catch{museumShadow.clear(roster,true);world.setBeaconsfieldGround(false);}
 };
 if(cover.sourceSha===SIDEWALKS.pinCoverSha256){
  void Promise.all([mappedSidewalks,roadReady,buildingReady]).then(([paths,street,structures])=>{
   if(paths&&street&&structures&&street.sourceGeometrySha256===SIDEWALKS.pinRoadGeometrySha256&&
      structures.sourceAtlasSha256===SIDEWALKS.pinBuildingAtlasSha256)sidewalks=new Sidewalks(scene,world,paths,supportsOpaqueCoverage(gl));
  });
 }
 if(new URLSearchParams(standardSearch).has('surveyRelief')&&/^e2dce7c86c4b5cd45ea45fb92ed89c2ae504306e4349e1291e627a669630e384$/.test(SIDEWALKS.sha256)){
  void Promise.all([roadReady,buildingReady]).then(async([street,structures])=>{
   const {sha256}=terrain.spec as typeof terrain.spec&{sha256?:string};
   if(!sha256||!street?.sourceGeometrySha256||!structures?.sourceAtlasSha256||!cover.sourceSha)return;
   const stream=await ReliefPacks.open(import.meta.env.BASE_URL,{terrain:sha256,cover:cover.sourceSha,
      road:street.sourceGeometrySha256,buildings:structures.sourceAtlasSha256});
   if(stream)world.enableAdaptiveTerrain(stream);
  });
 }
 if(cover.sourceSha===MAPPED_PARKING.pinCoverSha256&&SIDEWALKS.sha256===MAPPED_PARKING.pinSidewalkSha256){
  void Promise.all([mappedParking,roadReady,buildingReady]).then(([areas,street,structures])=>{
   if(areas&&street&&structures&&street.sourceGeometrySha256===MAPPED_PARKING.pinRoadGeometrySha256&&
      structures.sourceAtlasSha256===MAPPED_PARKING.pinBuildingAtlasSha256)parking=new ParkingSurfaces(scene,world,areas,supportsOpaqueCoverage(gl));
  });
 }
 let standardRidgeChecked=false,standardRidgeDone=false;
 const prepareStandardRidge=()=>{
  buildings?.prepareKingsRidgeOwner();
  // The native mesh and the ground tile warm through ordinary streaming.
  // Avoid timing the small survey packets while first-frame atlas work blocks.
  if(standardRidgeChecked||!buildings?.kingsRidgeOwnerLive)return;
  standardRidgeChecked=true;
  void Promise.all([roadReady,mappedSidewalks,mappedParking,verifyDecodedCover(cover),
   loadBoundedGrade(KINGS_DRY_CROWN,worldBase,fetch,4000),kingsDryCrownHedges(worldBase,fetch,4000)]).then(([r,walk,park,decoded,make,hedges])=>{
   // Independent live mesh proof is required at clearance and during
   // flight; this prepares only the non-building half of the cohort.
   if(!make||!kingsDryCrownTerrainSources(terrain,cover,terrainSha,r?.sourceGeometrySha256,
     walk?SIDEWALKS.sha256:undefined,park?MAPPED_PARKING.sha256:undefined,hedges,decoded))return;
   const grade=make(terrain,(x,z)=>terrain.atlasElevation(x,z));
   if(kingsDryCrownInterior(terrain,cover,grade))standardRidgeGround=grade;
  }).catch(()=>{}).finally(()=>{standardRidgeDone=true;});
 };
 let princeSource:Awaited<ReturnType<typeof verifiedPrinceOverview>>,princeSourceFinished=false,princeRequest:AbortController|undefined;
 const preparePrinceSource=()=>{
  if(princeSourceFinished||princeRequest)return;
  const request=princeRequest=new AbortController();
  void Promise.all([roadReady,buildingReady,mappedSidewalks,mappedParking]).then(async([r,b,walk,park])=>{
   if(request.signal.aborted||!r?.sourceGeometrySha256||!b?.sourceAtlasSha256||!terrainSha||!cover.sourceSha||!walk||!park||
    SIDEWALKS.sha256!==CANOPY_FENCE.pins.sidewalk||MAPPED_PARKING.sha256!==CANOPY_FENCE.pins.parking||
    await verifyDecodedCover(cover)!==CANOPY_FENCE.pins.coverDecoded)return;
   const source=await verifiedPrinceOverview(import.meta.env.BASE_URL,{terrain:terrainSha,cover:cover.sourceSha,
    road:r.sourceGeometrySha256,buildings:b.sourceAtlasSha256},fetch,request.signal);
   if(princeRequest===request&&!request.signal.aborted)princeSource=source;
  }).catch(()=>{}).finally(()=>{
   if(princeRequest===request){princeSourceFinished=!request.signal.aborted;princeRequest=undefined;}
  });
 };
 const tgt=new THREE.Vector3(),eye=new THREE.Vector3(),forward=new THREE.Vector3(),up=new THREE.Vector3(),right=new THREE.Vector3(),rot=new THREE.Quaternion(),aim=new THREE.Vector3(),groundY=new THREE.Vector3();
 const liveCasters=(x:number,z:number,d:number,out:THREE.Mesh[])=>buildings?.drawableCasters(x,z,d,out);
 const diagnostic=import.meta.env.DEV||new URLSearchParams(standardSearch).has('diagnostics');
 const drawingBuffer=new THREE.Vector2();
 const lakeFrame=()=>!scene.overrideMaterial&&!renderer.getRenderTarget()&&!gl.isContextLost()&&
   !renderer.xr.isPresenting&&renderer.getContext()===gl&&gl.getContextAttributes()?.depth===true&&
   !camera.reversedDepth&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const cavendishFrame=()=>renderer.getContext()===gl&&!gl.isContextLost()&&renderer.getRenderTarget()===null&&
  !renderer.xr.isPresenting&&!renderer.shadowMap.enabled&&!scene.overrideMaterial&&!renderer.clippingPlanes.length&&
  !renderer.localClippingEnabled&&renderer.capabilities.logarithmicDepthBuffer&&!camera.reversedDepth&&camera.layers.mask===1&&
  gl.getContextAttributes()?.depth===true&&supportsOpaqueCoverage(gl)&&gl.getParameter(gl.SAMPLES)===4;
 const side4Viewport=new THREE.Vector4();
 // Keep all existing aircraft/terrain/Crockett states and only use the
 // qualified normal renderer lane. Exact four-sample opacity matters here.
 const side4Raster=()=>{
  const w=innerWidth,h=innerHeight;
  const verified=(w===1080&&h===700)||(w===1280&&h===720);
  if(!verified||!(gl instanceof WebGL2RenderingContext)||location.href!==side4URL||view!==0||
   window.devicePixelRatio!==1||renderer.getPixelRatio()!==1||gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h||
   renderer.renderBufferDirect!==side4Native||renderer.getContext()!==gl||gl.isContextLost()||
   renderer.getRenderTarget()!==null||renderer.xr.enabled||renderer.xr.isPresenting||renderer.getScissorTest()||
   !renderer.sortObjects||!renderer.autoClear||!renderer.autoClearColor||!renderer.autoClearDepth||renderer.shadowMap.enabled||
   renderer.localClippingEnabled||renderer.clippingPlanes.length||scene.overrideMaterial||
   !renderer.capabilities.logarithmicDepthBuffer||renderer.capabilities.reversedDepthBuffer||
   renderer.outputColorSpace!==THREE.SRGBColorSpace||renderer.toneMapping!==THREE.ACESFilmicToneMapping||renderer.toneMappingExposure!==1||
   camera.parent||camera.layers.mask!==1||camera.reversedDepth||camera.fov!==53||camera.near!==.08||
   camera.far!==350000||camera.zoom!==1||camera.aspect!==w/h||camera.view!==null||camera.filmOffset!==0)return false;
  const q=renderer.getViewport(side4Viewport),a=gl.getContextAttributes();
  return q.x===0&&q.y===0&&q.z===w&&q.w===h&&a?.antialias===true&&a.depth===true&&
   gl.getParameter(gl.SAMPLES)===4&&gl.getParameter(gl.DEPTH_BITS)===24&&gl.getParameter(gl.ALPHA_BITS)===8&&
   gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null;
 };
 const side4Peer=()=>!!mainland&&!world.buildingShadows&&terrainSha===CANOPY_FENCE.pins.terrain&&
  cover.sourceSha===CANOPY_FENCE.pins.cover&&cover.sourceDecodedSha===CANOPY_FENCE.pins.coverDecoded&&
  roads?.sourceGeometrySha256===CANOPY_FENCE.pins.road&&buildings?.sourceAtlasSha256===CANOPY_FENCE.pins.buildings;
 const side4DispatchState=(offer=side4Offer)=>({
  route:SITES[activeSite]?.id??'',search:location.search,
  mode:ui.mode==='dispatch'?'dispatch' as const:ui.mode==='flight'?'flight' as const:'closed' as const,
  selected:ui.selected===activeSite,view:view===0?'Chase' as const:'other' as const,
  exactSource:offer?.still()===true&&side4Peer()
 });
 const warmSourisWest=(run:typeof side4,art:PreparedSide4,offer:CurrentSide4Offer)=>{
  // This optional enhancement is qualified on the exact bookmark and
  // original hydrated Side4 type. Existing Dispatch never waits for it.
  if(westSignal||!run||location.search!=='?departure=souris-waterfront-pass'||innerWidth!==1080||innerHeight!==700)return;
  const source=art.borrowNarrowRemainder();if(!source)return;
  const controller=new AbortController();westSignal=controller;
  const present=()=>!controller.signal.aborted&&side4===run&&run.phase==='ready'&&side4Art===art&&side4Offer===offer&&
   ui.mode==='dispatch'&&ui.selected===activeSite&&SITES[activeSite]?.id===SOURIS_SIDE4_ROUTE&&side4Peer()&&side4Raster();
  const inside=()=>!controller.signal.aborted&&side4===run&&side4PaintPermit===run&&run.phase==='active'&&
   side4Art===art&&ui.mode==='flight'&&f===westFlight&&source.owner.geometry===source.geometry&&
   view===0&&innerWidth===1080&&innerHeight===700;
  void (async()=>{
   const {prepareOptionalWestFacades}=await import('./render/souris-west-art/prepare-optional-west-facades.ts');
   if(!present())return;
   const bytes=await (await import('./render/souris-west-art/local-data.ts')).readWestCore(controller.signal);
   if(!bytes||!present())return;
   const p=await prepareOptionalWestFacades({renderer,scene,camera,source,signal:controller.signal,present,inside,data:bytes});
   if(!p)return;
   if(!present()||!p.ready()){p.retire();return;}
   westSeat=p;
   p.warmCover();
  })().catch(()=>{/* Setup cannot interfere with original Side4. */});
 };
 const warmSide4=(compatible:boolean)=>{
  const run=side4;
  if(!run||run.phase!=='cold'||SITES[activeSite]?.id!==SOURIS_SIDE4_ROUTE||ui.mode!=='dispatch'||
   ui.selected!==activeSite||!compatible||!side4Peer())return;
  const offer=buildings?.ordinarySourisFaceSource();
  if(!offer)return;
  const token=run.observeDispatch(side4DispatchState(offer));
  if(token===undefined)return;
  side4Offer=offer;
  const qualified=()=>side4===run&&side4Offer===offer&&location.href===side4URL&&SITES[activeSite]?.id===SOURIS_SIDE4_ROUTE&&
    ui.selected===activeSite&&offer.still()&&side4Peer()&&side4Raster();
  const dispatch=()=>ui.mode==='dispatch'&&qualified()&&run.phase==='preparing';
  void (async()=>{
   const m=await import('./render/souris-side4/assembled-side4.mjs');
   if(!dispatch())return;
   const art=await m.prepareSide4WithOptionalWideRoof(offer,scene,
    ()=>side4PaintPermit===run&&run.phase==='active',innerWidth===1280&&innerHeight===720);
   if(!art)return;
   if(!dispatch()){art.retire();return;}
   if(run.accept(token,side4DispatchState(offer),{present:art.ready,dispose:art.retire})){
    side4Art=art;warmSourisWest(run,art,offer);
   }
  })().catch(()=>{}).finally(()=>{if(side4===run&&run.phase==='preparing')retireSide4();});
 };
 const mapleVisualRoute=()=>location.search==='?departure='+KENSINGTON_MAPLE_DEPARTURE.id&&
  SITES[activeSite]?.id===KENSINGTON_MAPLE_DEPARTURE.id&&ui.selected===activeSite&&view===0&&innerWidth===1200&&innerHeight===760&&
  devicePixelRatio===1&&document.hasFocus();
 const eastCourseRoute=()=>location.search==='?departure='+EAST_KENSINGTON_GABLES_REVIEW.id&&
  SITES[activeSite]?.id===EAST_KENSINGTON_GABLES_REVIEW.id&&ui.selected===activeSite&&view===0&&innerWidth===1200&&innerHeight===760&&
  devicePixelRatio===1&&document.hasFocus();
 const mapleVisualRoom=(route=mapleVisualRoute,requireUnwrapped=true)=>{
  if(!route()||location.hash||
    !(gl instanceof WebGL2RenderingContext)||renderer.getPixelRatio()!==1||gl.drawingBufferWidth!==1200||gl.drawingBufferHeight!==760||
    requireUnwrapped&&renderer.renderBufferDirect!==side4Native||renderer.getContext()!==gl||gl.isContextLost()||renderer.getRenderTarget()!==null||
    renderer.xr.enabled||renderer.xr.isPresenting||renderer.getScissorTest()||!renderer.sortObjects||!renderer.autoClear||
    !renderer.autoClearColor||!renderer.autoClearDepth||renderer.shadowMap.enabled||renderer.localClippingEnabled||
    renderer.clippingPlanes.length||scene.overrideMaterial||!renderer.capabilities.logarithmicDepthBuffer||
    renderer.capabilities.reversedDepthBuffer||renderer.outputColorSpace!==THREE.SRGBColorSpace||
    renderer.toneMapping!==THREE.ACESFilmicToneMapping||renderer.toneMappingExposure!==1)return false;
  if(camera.parent||camera.layers.mask!==1||camera.reversedDepth||camera.fov!==53||camera.near!==.08||
    camera.far!==350000||camera.zoom!==1||camera.aspect!==1200/760||camera.view!==null||camera.filmOffset!==0)return false;
  const q=renderer.getViewport(side4Viewport),a=gl.getContextAttributes();
  return q.x===0&&q.y===0&&q.z===1200&&q.w===760&&a?.antialias===true&&a?.alpha===true&&a?.depth===true&&
    gl.getParameter(gl.SAMPLES)===4&&gl.getParameter(gl.ALPHA_BITS)===8&&gl.getParameter(gl.DEPTH_BITS)===24&&
    gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null;
 };
 const ordinaryMapleGroundOwners=new Map<string,THREE.Material>();
 const paintMapleLane=(body:()=>void)=>{
  if(ui.mode==='dispatch'&&mapleDispatchFlight!==f){
   mapleDispatchFlight=f;mapleEpoch={};mapleSeat.reset(mapleEpoch);mapleRoadSeat.reset(mapleEpoch);mapleGroundSeat.reset(mapleEpoch);
  }
  if(ui.mode==='dispatch'&&mapleSeat.state()==='cold'&&mapleVisualRoom()){
   const src=buildings?.observeMapleOriginal(),p=src&&(renderer.properties.get(src.owner.material) as {currentProgram?:{isReady:()=>boolean}}).currentProgram;
   if(src&&p?.isReady()===true){
    const epoch=mapleEpoch,allow=()=>mapleEpoch===epoch&&ui.mode==='dispatch'&&mapleDispatchFlight===f&&mapleVisualRoom()&&src.exists();
    mapleSeat.warm(epoch,allow,async (signal,dispatch)=>{
     const q=await import('./render/maple-lane/prepare.ts');if(!dispatch())return;
     return q.prepareMapleSiding({r:renderer,camera,scene,...src,signal,dispatch,room:mapleVisualRoom,
       inFlight:()=>mapleVisualRoute()&&ui.mode==='flight'&&f.status==='flying',
       roadOffer:()=>mapleRoadSeat.offer(epoch,f,()=>mapleVisualRoute()&&ui.mode==='flight'&&f.status==='flying'),
       roadRefused:()=>mapleRoadSeat.retire(),foldDispatch:allow,
       groundOffer:()=>mapleGroundSeat.offer(epoch,f,()=>mapleVisualRoute()&&ui.mode==='flight'&&f.status==='flying',mapleGroundClock()),
       groundRefused:()=>mapleGroundSeat.retire()});
    });
   }
  }
  if(ui.mode==='dispatch'&&mapleRoadSeat.cold(mapleEpoch)&&mapleVisualRoom()){
   const source=roads?.observeMapleOriginalRoad();
   const old=source&&(renderer.properties.get(source.owner.material)as {currentProgram?:{isReady:()=>boolean}}).currentProgram;
   if(source&&old?.isReady()===true){
    const epoch=mapleEpoch,allow=()=>mapleEpoch===epoch&&mapleDispatchFlight===f&&ui.mode==='dispatch'&&mapleVisualRoom()&&source.exists();
    mapleRoadSeat.warm(epoch,allow,async (signal,present)=>{
     const m=await import('./render/maple-lane/road-finish/prepare-road-finish.ts');
     return present()?m.prepareRoadFinish<typeof f>({r:renderer,scene,camera,...source,signal,present}):undefined;
    });
   }
  }
  if(ui.mode==='dispatch'&&mapleGroundSeat.cold(mapleEpoch)&&mapleVisualRoom()){
   const source=world.mappedFieldGround(ordinaryMapleGroundOwners,'10-12',true)?.[0],u=source?.stock.uniforms;
   const old=source&&(renderer.properties.get(source.stock)as {currentProgram?:{isReady:()=>boolean}}).currentProgram;
   if(source&&old?.isReady()===true&&u?.hasDetail?.value===1&&typeof u.detailClock?.value==='number'&&
     typeof u.detailReady?.value==='number'&&u.detailClock.value-u.detailReady.value>=.9&&u.forestFloorMix?.value===1){
    const epoch=mapleEpoch,sourceHeld=()=>{
     const g=world.mappedFieldGround(ordinaryMapleGroundOwners,'10-12',true)?.[0];
     return mapleEpoch===epoch&&g?.mesh===source.mesh&&g?.stock===source.stock;
    };
    const dispatch=()=>sourceHeld()&&ui.mode==='dispatch'&&mapleVisualRoom();
    mapleGroundSeat.warm(epoch,dispatch,async(signal,present)=>{
     const m=await import('./render/maple-lane/ground-light/qualify-ground-light.ts');
     if(!present())return;
     const light=await m.qualifyGroundLight({r:renderer,scene,camera,owner:source.mesh as THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>,
      signal,dispatch:present,sourceHeld,inDispatch:()=>ui.mode==='dispatch',meadowState:()=>standardMeadow?.state,reviewedTextureEpoch:reviewedGroundTexturePolicy});
     if(!light)return;
     return {ready:light.ready,seal:light.ready,sample:light.sample,offer:()=>light.offer.valid()?light.offer:undefined,close:light.dispose};
    });
   }
  }
  if(mapleSeat.state()!=='active')return false;
  mapleSeat.paint(mapleEpoch,f,()=>mapleVisualRoute()&&ui.mode==='flight'&&f.status==='flying',body);
  if(mapleSeat.state()!=='active'){mapleRoadSeat.retire();mapleGroundSeat.retire();}
  return true;
 };
 const paintEastWearingCourse=(body:()=>void)=>{
  // Private exact bookmark, no implicit work on another departure or view.
  const profile=()=>mapleVisualRoom(eastCourseRoute);
  if(!eastCourseRoute()){
   eastWalkSeat.retire();eastWalkGround=eastWalkRoad=undefined;eastWalkDrew=false;
   eastCourseSeat.retire();eastLightSeat.retire();eastBuildingSeat.retire();eastDistrictBase=undefined;eastDistrictSeat.retire();return false;
  }
  if(ui.mode==='dispatch'){
   if(eastDispatchFlight!==f){
    eastDispatchFlight=f;eastCourseEpoch={};eastWalkSeat.reset(eastCourseEpoch);eastWalkGround=eastWalkRoad=undefined;eastWalkDrew=false;
    eastCourseSeat.reset(eastCourseEpoch);eastLightSeat.reset(eastCourseEpoch);
    eastBuildingSeat.reset(eastCourseEpoch);eastDistrictSeat.reset(eastCourseEpoch);eastDistrictBase=undefined;
   }
   if(eastCourseSeat.cold(eastCourseEpoch)&&profile()){
    const offer=roads?.observeMapleOriginalRoad(),e=eastCourseEpoch;
    const p=offer&&(renderer.properties.get(offer.owner.material)as{currentProgram?:{isReady:()=>boolean}}).currentProgram;
    if(offer&&p?.isReady()&&offer.exists()){
     const admitted=()=>eastCourseEpoch===e&&eastDispatchFlight===f&&ui.mode==='dispatch'&&profile()&&offer.exists();
     eastCourseSeat.warm(e,admitted,async(signal,dispatch)=>{
      const m=await import('./render/kensington-east-course/prepare-course-option.ts');
      if(!dispatch())return;
      const course=await m.prepareEastCourseOption({renderer,scene,camera,...offer,signal,dispatch});
      if(!course)return;
      if(dispatch())eastWalkRoad=course;
      const row:MapleRoadOffer={role:'R',owner:course.owner,parent:course.parent,source:course.geometry,original:course.original,
       geometry:course.geometry,material:course.material,valid:course.current,armed:course.current};
      return {ready:course.ready,seal:course.seal,offer:()=>course.current()?row:undefined,close:course.dispose};
     });
    }
   }
   if(eastBuildingSeat.cold(eastCourseEpoch)&&profile()){
    const a=buildings?.observeMapleOriginal(),e=eastCourseEpoch;
    const linked=a&&(renderer.properties.get(a.owner.material) as {currentProgram?:{isReady:()=>boolean}}).currentProgram;
    if(a&&linked?.isReady()){
     const permitted=()=>e===eastCourseEpoch&&eastDispatchFlight===f&&ui.mode==='dispatch'&&profile()&&a.exists();
     eastBuildingSeat.warm(e,permitted,async(signal,dispatch)=>{
      const m=await import('./render/kensington-east-buildings/prepare-clean-facades.ts');
      if(!dispatch())return;
      const pack=await m.prepareCleanEastFaces({...a,renderer,scene,camera,signal,dispatch,room:()=>mapleVisualRoom(eastCourseRoute,false)});
      if(!pack)return;
      if(dispatch())eastDistrictBase=pack;
      return{ready:pack.ready,seal:pack.ready,offer:()=>pack.ready()?pack:undefined,close:pack.close};
     });
    }
   }
   const base=eastDistrictBase;
   if(base?.ready()&&eastDistrictSeat.cold(eastCourseEpoch)&&profile()){
    const e=eastCourseEpoch,room=()=>e===eastCourseEpoch&&eastDistrictBase===base&&eastDispatchFlight===f&&ui.mode==='dispatch'&&profile();
    eastDistrictSeat.warm(e,room,async(signal,ownedDispatch)=>{
     const art=await import('./render/kensington-east-district/qualify-district-material.ts');
     if(!ownedDispatch())return;
     const v=await art.qualifyEastDistrict({base,renderer,scene,camera,signal,ownedDispatch});
     if(!v)return;
     return{ready:v.ready,seal:v.ready,offer:()=>v.ready()?v:undefined,close:v.close};
    });
   }
   if(eastLightSeat.cold(eastCourseEpoch)&&profile()){
    const g=world.mappedFieldGround(eastLightOwners,'10-12',true)?.[0],u=g?.stock.uniforms;
    const p=g&&(renderer.properties.get(g.stock)as{currentProgram?:{isReady:()=>boolean}}).currentProgram;
    if(g&&p?.isReady()&&u?.hasDetail?.value===1&&u?.forestFloorMix?.value===1&&
       typeof u.detailClock?.value==='number'&&typeof u.detailReady?.value==='number'&&u.detailClock.value-u.detailReady.value>=.9){
     const e=eastCourseEpoch;
     const source=()=>{
      const now=world.mappedFieldGround(eastLightOwners,'10-12',true)?.[0];
      return eastCourseEpoch===e&&now?.mesh===g.mesh&&now?.stock===g.stock;
     };
     const warm=()=>eastDispatchFlight===f&&ui.mode==='dispatch'&&profile()&&source();
     eastLightSeat.warm(e,warm,async(signal,dispatch)=>{
      const m=await import('./render/kensington-east-light/qualify-east-ground.ts');
      if(!dispatch())return;
      const g0=await m.qualifyEastGround({renderer,scene,camera,owner:g.mesh as THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>,
       signal,source,dispatch,meadow:()=>standardMeadow?.state,inDispatch:()=>ui.mode==='dispatch'});
      if(!g0)return;
      if(dispatch())eastWalkGround=g0;
      return{ready:g0.ready,seal:g0.ready,sample:g0.sample,offer:()=>g0.offer.valid()?g0.offer:undefined,close:g0.dispose};
     });
    }
   }
   const bg=eastWalkGround,br=eastWalkRoad;
   if(bg?.ready()&&br?.ready()&&eastWalkSeat.cold(eastCourseEpoch)&&profile()){
    const epoch=eastCourseEpoch;
    const same=()=>epoch===eastCourseEpoch&&bg===eastWalkGround&&br===eastWalkRoad&&br.current();
    const warm=()=>same()&&ui.mode==='dispatch'&&eastDispatchFlight===f&&profile();
    eastWalkSeat.warm(epoch,warm,async(signal,dispatch)=>{
     const v=await import('./render/kensington-mapped-walk/qualify-authority.ts');
     if(!dispatch())return;
     const p=await v.prepareKensingtonWalk({renderer,scene,camera,ground:bg,signal,dispatch,
      room:()=>same()&&mapleVisualRoom(eastCourseRoute,false),
      beforeBegin:()=>same()&&ui.mode==='dispatch'&&(eastDispatchFlight===f||eastWalkBeginEpoch===epoch),
      flight:()=>same()&&ui.mode==='flight'&&f.status==='flying',
      altitude:()=>Math.max(0,camera.position.y-world.visualGroundHeight(camera.position.x,camera.position.z))});
     if(p)return {ready:p.ready,seal:p.begin,offer:p.offer,close:p.release};
    });
   }
   return false;
  }
  const flight=()=>ui.mode==='flight'&&f.status==='flying'&&profile();
  const road=eastCourseSeat.offer(eastCourseEpoch,f,flight);
  const ground=eastLightSeat.offer(eastCourseEpoch,f,flight,mapleGroundClock());
  const walk=road&&ground?eastWalkSeat.offer(eastCourseEpoch,f,flight):undefined;
  const walkEnd=(out:'not-in-body'|'did-not-draw'|'painted'|'lost-after-draw'|undefined)=>{
   if(out==='painted')eastWalkDrew=true;
   if(out==='lost-after-draw'||out==='did-not-draw'&&eastWalkDrew)eastWalkSeat.retire();
  };
  const candidates:EastStreetOffer[]=[];
  if(road?.role==='R')candidates.push({...road,role:'R'});
  if(ground)candidates.push(ground);
  const packed=eastBuildingSeat.offer(eastCourseEpoch,f,flight);
  if(packed){
   const P=camera.projectionMatrix.elements.map(Math.fround), V=camera.matrixWorldInverse.elements.map(Math.fround);
   const reveal=eastFrontReveal(P,V);
   if(reveal>0){
    const chart=packed.charts(P,V);
    const lender=chart&&captureEastBuildingsAndPeers(renderer,scene,camera);
    if(lender)try{
     const inDraw=()=>ui.mode==='flight'&&f.status==='flying'&&mapleVisualRoom(eastCourseRoute,false);
     const district=ground&&road?eastDistrictSeat.offer(eastCourseEpoch,f,flight):undefined;
     let usedDistrict=false;
     const labeled=packed.withOffer(chart,1,reveal,q=>{
      if(!q)return;
      const frame=renderer.info.render.frame;
      const invoke=(trial:EastBuildingOffer)=>lender.paint([trial,...candidates],()=>inDraw()&&lender.unwrapped(),inDraw,body,walk);
      if(district){
       const v=district.offer(q,reveal,x=>x?invoke(x):undefined);
       if(v){usedDistrict=true;return v;}
       if(!lender.unwrapped()||renderer.info.render.frame!==frame)
        throw Error('East district optional lane lost the original renderer epoch before entering');
      }
      return invoke(q);
     });
     if(labeled){
      const lost=(x:'original'|'culled'|'lent'|'lost-after-draw')=>!labeled.restored||x==='original'||x==='lost-after-draw';
      if(lost(labeled.state.Q)){if(usedDistrict)eastDistrictSeat.retire();else{eastDistrictSeat.retire();eastBuildingSeat.retire();}}
      walkEnd(labeled.walked);
      if(road&&lost(labeled.state.R)){eastWalkSeat.retire();eastCourseSeat.retire();}
      if(ground&&lost(labeled.state.G)){eastWalkSeat.retire();eastLightSeat.retire();}
      return true;
     }
    }catch(err){eastWalkSeat.retire();eastDistrictSeat.retire();eastBuildingSeat.retire();eastCourseSeat.retire();eastLightSeat.retire();throw err;}
   }
  }
  if(!candidates.length)return false;
  if(walk&&road&&ground){
   const joint=captureEastBuildingsAndPeers(renderer,scene,camera);
   if(joint)try{
    const inDraw=()=>ui.mode==='flight'&&f.status==='flying'&&mapleVisualRoom(eastCourseRoute,false);
    const state=joint.paint(candidates,()=>inDraw()&&joint.unwrapped(),inDraw,body,walk);
    if(state){
     walkEnd(state.walked);
     const lost=(v:'original'|'culled'|'lent'|'lost-after-draw')=>!state.restored||v==='original'||v==='lost-after-draw';
     if(lost(state.state.G)){eastWalkSeat.retire();eastLightSeat.retire();}
     if(lost(state.state.R)){eastWalkSeat.retire();eastCourseSeat.retire();}
     return true;
    }
   }catch(err){eastWalkSeat.retire();eastCourseSeat.retire();eastLightSeat.retire();throw err;}
  }
  const pair=captureEastGroundAndRoad(renderer,scene,camera);
  if(!pair){eastWalkSeat.retire();eastCourseSeat.retire();eastLightSeat.retire();return false;}
  try{
   const inDraw=()=>ui.mode==='flight'&&f.status==='flying'&&mapleVisualRoom(eastCourseRoute,false);
   const state=pair.draw(candidates,inDraw,body);
   if(!state.restored||state.roles.R==='original'||state.roles.R==='lost-after-draw')if(road)eastCourseSeat.retire();
   if(!state.restored||state.roles.G==='original'||state.roles.G==='lost-after-draw')if(ground)eastLightSeat.retire();
  }catch(err){eastWalkSeat.retire();eastCourseSeat.retire();eastLightSeat.retire();throw err;}finally{pair.close();}
  return true;
 };
 const e1Route=()=>victorianOnly&&location.search==='?departure='+victorianStock.id&&ui.selected===activeSite&&
  SITES[activeSite]?.id===victorianStock.id&&view===0&&innerWidth===1200&&innerHeight===760&&devicePixelRatio===1&&document.hasFocus();
 const e1Room=(unwrapped=true)=>mapleVisualRoom(e1Route,unwrapped);
 const privateBlockEmpty=new Map<string,THREE.Material>();
 const warmVictorianBlock=()=>{
  if(!VICTORIAN_BLOCK_WORKBENCH||ui.mode!=='dispatch'||!e1Room()||!e1Pending||
     e1Pending.flight!==f||e1Pending.signal.signal.aborted||blockAttemptedFor===f)return;
  const pending=e1Pending, q=buildings?.observeMapleOriginal(), r=roads?.observeMapleOriginalRoad();
  const ground=()=>world.mappedFieldGround(privateBlockEmpty,'10-12',true)?.[0];
  const g=ground();
  const linked=(a:THREE.Material)=>(renderer.properties.get(a)as{currentProgram?:{isReady:()=>boolean}}).currentProgram?.isReady()===true;
  if(!q?.exists()||!r?.exists()||!g||g.mesh.material!==g.stock||!linked(q.owner.material)||!linked(r.owner.material)||!linked(g.stock))return;
  const ownedG=g.mesh as THREE.Mesh<THREE.BufferGeometry,THREE.Material>;
  const token={};blockPrepareToken=token;blockAttemptedFor=f;
  const dispatch=()=>e1Pending===pending&&blockPrepareToken===token&&ui.mode==='dispatch'&&f===pending.flight&&
   e1Room()&&!pending.signal.signal.aborted;
  const sameG=()=>{const v=ground();return v?.mesh===g.mesh&&v.stock===g.stock;};
  let answer:PreparedBlock|undefined;
  void (async()=>{
   const [producer,lender]=await Promise.all([import('./render/kensington-victorian-block/prepare.ts'),
      import('./render/kensington-victorian-block/sorted-private.ts')]);
   if(!dispatch())return;
   answer=await producer.prepareVictorianBlock({renderer,scene,camera,owner:q.owner,source:q.exists,
    peers:{G:{owner:ownedG,exists:sameG},R:r},room:()=>e1Room(false),dispatch,
    flight:()=>blockPrepareToken===token&&e1Flight===f&&ui.mode==='flight'&&f.status==='flying'&&e1Room(false),
    signal:pending.signal.signal});
   if(answer&&dispatch()){victorianBlock=answer;blockPainter=lender.paintVictorianBlock;answer=undefined;}
  })().catch(()=>{}).finally(()=>answer?.close());
 };
 const warmHistoricRoad=()=>{
  if(!WEST_HISTORICAL_ROAD_WORKBENCH||ui.mode!=='dispatch'||!e1Room()||!e1Pending||
    e1Pending.flight!==f||e1Pending.signal.signal.aborted||historicAttempt===f)return;
  const pending=e1Pending, road=roads?.observeMapleOriginalRoad();
  if(!road||!(road.owner.material instanceof THREE.MeshStandardMaterial)||!road.exists()||
    !(renderer.properties.get(road.owner.material)as{currentProgram?:{isReady:()=>boolean}}).currentProgram?.isReady())return;
  const owner=road.owner as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
  const token={};historicAttempt=f;historicToken=token;
  const dispatch=()=>historicToken===token&&e1Pending===pending&&f===pending.flight&&ui.mode==='dispatch'&&e1Room()&&road.exists();
  let candidate:PreparedHistoricRoad|undefined;
  void (async()=>{
   const [material,sort]=await Promise.all([import('./render/kensington-west-street/prepare-historical-victoria-road.ts'),
    import('./render/kensington-west-street/conserved-composition.ts')]);
   if(!dispatch())return;
   candidate=await material.prepareHistoricalVictoriaRoad({owner,exists:road.exists,renderer,scene,camera,
    signal:pending.signal.signal,dispatch});
   if(candidate&&candidate.ready()&&dispatch()){historicRoad=candidate;historicPainter=sort.paintConservedWestStreet;candidate=undefined;}
  })().catch(()=>{}).finally(()=>candidate?.dispose());
 };
 const warmWestDaylight=()=>{
  if(!WEST_DAYLIGHT_WORKBENCH||ui.mode!=='dispatch'||!e1Room()||!e1Pending||
   e1Pending.flight!==f||e1Pending.signal.signal.aborted||daylightAttempt===f)return;
  const pending=e1Pending,original=()=>world.mappedFieldGround(privateBlockEmpty,'10-12',true)?.[0];
  const soil=original();
  if(!soil||!(soil.stock instanceof THREE.ShaderMaterial)||soil.mesh.material!==soil.stock||
    !(renderer.properties.get(soil.stock)as{currentProgram?:{isReady:()=>boolean}}).currentProgram?.isReady())return;
  const owner=soil.mesh as THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>,token={};
  daylightAttempt=f;daylightToken=token;
  const source=()=>{const q=original();return q?.mesh===soil.mesh&&q?.stock===soil.stock;};
  const compiling=()=>daylightToken===token&&e1Pending===pending&&f===pending.flight&&ui.mode==='dispatch'&&e1Room()&&source();
  const active=()=>daylightToken===token&&daylightFlight===f&&f===e1Flight&&ui.mode==='flight'&&f.status==='flying'&&e1Room(false)&&source();
  let candidate:PreparedWestDaylight|undefined;
  void (async()=>{
   const [material,asset,sort,view]=await Promise.all([import('./render/kensington-west-daylight/prepare-west-ground-daylight.ts'),
    import('./render/kensington-west-daylight/authority.ts'),import('./render/kensington-west-street/conserved-composition.ts'),
    import('./render/kensington-victorian-block/prepare.ts')]);
   if(!compiling())return;
   candidate=await material.prepareWestGroundDaylight({owner,renderer,scene,camera,gz:Uint8Array.from(atob(asset.DAYLIGHT_GZIP),c=>c.charCodeAt(0)),
    signal:pending.signal.signal,source,compiling,active:()=>active()&&view.cameraInBlockSurvey(camera)});
   if(candidate&&candidate.ready()&&compiling()){westDaylight=candidate;daylightPainter=sort.paintConservedWestStreet;candidate=undefined;}
  })().catch(()=>{}).finally(()=>candidate?.close());
 };
 const paintE1=(paint:()=>void)=>{
  if(!e1Route()){retireE1();return false;}
  if(ui.mode==='dispatch'){
   if(e1Pending&&e1Pending.flight!==f)retireE1();
   if(!e1Pending&&e1AttemptedFor!==f&&e1Room()){
    const original=buildings?.observeMapleOriginal();
    if(original?.exists()&&(renderer.properties.get(original.owner.material)as{currentProgram?:{isReady:()=>boolean}}).currentProgram?.isReady()){
     const pending={flight:f,signal:new AbortController()};e1Pending=pending;e1AttemptedFor=f;
     const dispatch=()=>e1Pending===pending&&ui.mode==='dispatch'&&f===pending.flight&&e1Room();
     const run=async()=>{
      const [impl,art]=await Promise.all([import('./render/kensington-victorian-e1-study/prepare-victorian-e1.ts'),
       import('./render/kensington-victorian-e1-study/victorian-e1-material.ts')]);
      if(!dispatch())return;
      const k=art.VICTORIAN_E1_PROGRAMS;
      const pin=(o:{bytes:number;sha256:string})=>({bytes:o.bytes,sha:o.sha256});
      const signature=(p:{vertex:{bytes:number;sha256:string};fragment:{bytes:number;sha256:string}})=>({vertex:pin(p.vertex),fragment:pin(p.fragment)});
      const out=await impl.prepareVictorianE1({renderer,scene,camera,owner:original.owner,source:original.exists,
       input:{compose:art.composeVictorianE1,id:'e1-902aa64ddef6a4b0',raw:signature(k.raw.finish),linked:signature(k.linked.finish)},
       signal:pending.signal.signal,dispatch,flight:()=>e1Flight===f&&ui.mode==='flight'&&f.status==='flying'&&e1Room(false)});
      if(out){if(dispatch())e1Option=out;else out.close();}
     };
     // Never refetch a missing optional art module during the same Dispatch flight.
     void run().catch(()=>{if(e1Pending===pending){pending.signal.abort();e1Option?.close();e1Option=undefined;}});
    }
   }
   warmVictorianBlock();
   warmHistoricRoad();
   warmWestDaylight();
   return false;
  }
  if(e1Flight!==f||ui.mode!=='flight'||!e1Room()){retireE1();return false;}
  const slot=e1Option?.offer();
  if(!slot){retireE1();return false;}
  const inDraw=()=>ui.mode==='flight'&&f.status==='flying'&&e1Flight===f&&e1Room(false);
  const block=victorianBlock?.offer(), h=historicRoad;
  const liveHistoric=()=>historicFlight===f&&inDraw()&&historicRoad===h&&h?.current()===true;
  const stripe:EastBuildingOffer|undefined=liveHistoric()&&h?{
   role:'R',owner:h.owner,parent:h.parent,source:h.geometry,original:h.original,geometry:h.geometry,
   material:h.material,valid:liveHistoric,armed:liveHistoric,
  }:undefined;
  const bright=westDaylight?.offer,phase=historicPainter??daylightPainter;
  const ground=block&&stripe&&daylightFlight===f&&bright?.valid()?bright:undefined;
  if(block&&(stripe||ground)&&phase)try{
   const outcome=phase(renderer,scene,camera,slot,block,()=>inDraw()&&e1Room(),inDraw,paint,{G:ground,R:stripe});
   if(outcome){
    if(!outcome.restored||outcome.surfaces.R==='lost-after-draw')retireHistoricRoad();
    if(!outcome.restored||outcome.surfaces.G==='lost-after-draw'||(ground&&(outcome.surfaces.R!=='replaced'||outcome.state!=='block')))retireWestDaylight();
    if(!outcome.restored||outcome.state==='lost-after-draw')retireVictorianBlock();
    return true;
   }
  }catch(err){retireWestDaylight();retireHistoricRoad();retireVictorianBlock();throw err;}
  if(block&&blockPainter)try{
   const outcome=blockPainter(renderer,scene,camera,slot,block,()=>inDraw()&&e1Room(),inDraw,paint);
   if(outcome){
    if(!outcome.restored||outcome.state==='lost-after-draw')retireVictorianBlock();
    // A body was consumed even when it selected original E1. Never call it again.
    return true;
   }
  }catch(err){retireVictorianBlock();throw err;}
  const scope=captureEastBuildingsAndPeers(renderer,scene,camera);
  if(!scope){retireE1();return false;}
  const out=scope.paint([slot,...(stripe?[stripe]:[])],()=>inDraw()&&scope.unwrapped(),inDraw,paint);
  if(!out){retireE1();return false;}
  if(stripe&&(!out.restored||out.state.R==='lost-after-draw'))retireHistoricRoad();
  if(!out.restored||out.state.Q==='original'||out.state.Q==='lost-after-draw')retireE1();
  return true;
 };
 const paintWithSide4=()=>{
  const paint=()=>renderer.render(scene,camera);
  if(paintE1(paint)||paintMapleLane(paint)||paintEastWearingCourse(paint))return;
  if(harbourview&&SITES[activeSite]?.id===RUSTICO_LIGHT_ROUTE){
   if(harbourviewDispatch()){
    const source=roads?.ordinaryHarbourviewRoad(),epoch=harbourviewEpoch;
    if(source&&(renderer.properties.get(source.material) as {currentProgram?:{isReady:()=>boolean}})
       .currentProgram?.isReady()===true){
     const ready=()=>epoch===harbourviewEpoch&&harbourviewDispatch()&&source.current();
     harbourview.warm(epoch,ready,async(signal,present)=>{
      const m=await import('./render/harbourview-wear/harbourview-option.ts');
      return present()?m.prepareHarbourviewOption({renderer,scene,camera,source,signal,present}):undefined;
     });
    }
   }
   const inSlot=()=>document.hasFocus()&&harbourviewRoom()&&ui.mode==='flight'&&
    ui.selected===activeSite&&SITES[activeSite]?.id===RUSTICO_LIGHT_ROUTE&&f.status==='flying';
   if(timberFinish&&harbourviewDispatch()){
    const source=buildings?.observePreparedRusticoTimberOwner(harbourviewDispatch);
    if(source&&!facadeModule&&!facadeModulePending){
     facadeModulePending=true;void import('./render/rustico-timber-finish/lease.ts').then(q=>{facadeModule=q;}).catch(()=>{});
    }
    if(source&&facadeModule&&!Array.isArray(source.mesh.material)&&
       (renderer.properties.get(source.mesh.material) as {currentProgram?:{isReady:()=>boolean}}).currentProgram?.isReady()===true){
     const q=facadeModule;const epoch=harbourviewEpoch;
     timberFinish.dispatch(epoch,()=>epoch===harbourviewEpoch&&harbourviewDispatch()&&source.current(),
      (signal,admits)=>q.createTimber428Lease({r:renderer,scene,camera,source,signal,admits}));
    }

   }
   if(timberFinish&&inSlot()){
    const both=timberFinish.withOffer(harbourviewEpoch,f,q=>harbourview.withExactCoownedRow(harbourviewEpoch,f,inSlot,r=>
     lendOriginalOpaqueRows(renderer,scene,camera,[r,q],'r-required-for-q',paint,coownedSort)));
    if(both){

     if(both.state==='lost'||both.details.Q==='refused')timberFinish.retire();
     return; // A real paint happened even if one group was not visible. No replay.
    }
   }
   harbourview.paint(harbourviewEpoch,f,inSlot,paint);
   return;
  }
  const run=side4;
  const narrow=()=>innerWidth===1080&&innerHeight===700&&location.search==='?departure=souris-waterfront-pass';
  if(westRoad&&run?.phase==='ready'&&narrow()&&ui.mode==='dispatch'&&ui.selected===activeSite&&
    SITES[activeSite]?.id===SOURIS_SIDE4_ROUTE&&side4Raster()&&side4Peer()&&side4Offer?.still()===true){
   const road=roads?.ordinarySourisCorner();
   // Wait for the real original R draw. The separate optional Q asset is
   // neither read nor awaited by this road preparation.
   if(road&&(renderer.properties.get(road.material) as {currentProgram?:{isReady:()=>boolean}})
      .currentProgram?.isReady()===true){
    const dispatch=()=>side4===run&&run.phase==='ready'&&ui.mode==='dispatch'&&ui.selected===activeSite&&narrow()&&
     SITES[activeSite]?.id===SOURIS_SIDE4_ROUTE&&side4Raster()&&side4Peer()&&side4Offer?.still()===true&&road.current();
    westRoad.warm(run,dispatch,async(signal,present)=>{
     const m=await import('./render/souris-west-road/option.ts');
     if(!present())return;
     return m.prepareSourisWestRoadOption({renderer,scene,camera,source:road,signal,present});
    });
   }
  }
  if(run?.phase==='active'){
   if(run.inFlight({...side4DispatchState(),flight:f,
    contextGood:f.status==='flying'&&side4Raster()&&!!side4Art})){
    // The exact wall stays consistent from approach to departure while
    // its original tile is live. No timed swap, camera nudges or HUD filter.
    // Share the single physical raster check only across this synchronous
    // paint. The leased renderer still verifies the actual mesh and owner.
    side4PaintPermit=run;
    try{if(!side4Art!.draw(()=>{
     const publishedWest=()=>{
      if(westFlight!==f||!westSeat){paint();return;}
      const applied=westSeat.paint(paint);
      if(applied==='stock'||applied==='lost-after-draw')suspendWest();
     };
     if(westRoad)westRoad.paint(run,f,()=>side4===run&&side4PaintPermit===run&&run.phase==='active'&&
      ui.mode==='flight'&&f.status==='flying'&&view===0&&narrow()&&side4Peer(),publishedWest);
     else publishedWest();
    }))retireSide4();}
    finally{side4PaintPermit=undefined;}
    return;
   }
   retireSide4();
  }
  paint();
 };
 const submitWorld=()=>{
  const endCourt=courtElected&&courtRoute()&&view===0&&f.status==='flying'&&ui.mode==='flight'?
   courtSeat?.beginDraw(f,true):undefined;
  try{
  const stopWest2=world.beginWest2RimDraw(camera);
  try{
   const stopSouth21=world.beginSouth21RimDraw(camera);
   try{
    if(seawardRoof&&SITES[activeSite].id===SEAWARD_ROUTE)seawardRoof.render(seawardFrame(),()=>renderer.render(scene,camera),queensWaterfrontWalls?.cooperate);
    else if(basinFinish)basinFinish.render(basinFrame(),()=>renderer.render(scene,camera));
    else if(railShingle)railShingle.render(railFrame(),()=>renderer.render(scene,camera));
    else if(seacowClay)seacowClay.render(()=>renderer.render(scene,camera));
    else if(forestPreview)forestPreview.render(()=>renderer.render(scene,camera));
    else if(capeLightPreview)capeLightPreview.render(renderer,camera,paintCapeWorld);
    else paintWithSide4();
   }finally{stopSouth21?.();}
  }finally{stopWest2?.();}
  }finally{endCourt?.();}
 };
 const retainedOlearyPair=()=>buildings?.standardIndustrialDrawn===true&&buildings?.standardOlearyStationDrawn===true;
 const ordinaryOlearyPaint=()=>olearyExterior?
  olearyExterior.paint(f,retainedOlearyPair()&&canCheckOlearyExterior(),submitWorld):submitWorld();
 const ordinaryStandardBody=()=>buildings&&standardIndustrial?buildings.drawStandardIndustrial(ordinaryOlearyPaint):submitWorld();
 const standardBody=()=>{
  if(!northStreetSeat){ordinaryStandardBody();return;}
  const dispatch=ui.mode==='dispatch'&&SITES[activeSite].id===NORTH_STREET_ROUTE;
  if(dispatch&&!northStreetWasDispatch){
   northStreetFlight=false;northStreetSeat.reset();northRoadFlight=false;northRoadSeat?.reset();
  }
  northStreetWasDispatch=dispatch;
  const houses=()=>northStreetSeat.paint(ordinaryStandardBody);
  if(northRoadSeat)northRoadSeat.paint(houses);else houses();
 };

 let envelopeInputNeutral=true;
 const makeEnvelopeStudy=(seat:NonNullable<typeof enabledModules>[1],housing=false)=>ordinaryViewport?seat.makeOrdinaryEnvelopeCandidate(renderer,scene,camera,ordinaryViewport,()=>buildings?.qaOrdinaryOwner(),()=>{
  const site=SITES[activeSite],start=projectSite(site.lon,site.lat),mode=ui.mode;
  // Global streaming readiness is only consumed by Dispatch admission.
  // Ordinary flight still checks the actual local owners and native raster.
  const inDispatch=mode==='dispatch';
  const bd=inDispatch?buildings?.diagnostics():undefined,wd=inDispatch?world.detailState():undefined;
  const peers=buildings?.stDavidsActive===true&&buildings.georgetownSchoolWallsActive===true&&
   buildings.georgetownSchoolWallStage==='linked'&&!!mainland&&!world.buildingShadows&&terrainSha===CANOPY_FENCE.pins.terrain&&
   cover.sourceSha===CANOPY_FENCE.pins.cover&&cover.sourceDecodedSha===CANOPY_FENCE.pins.coverDecoded&&
   roads?.sourceGeometrySha256===CANOPY_FENCE.pins.road&&buildings.sourceAtlasSha256===CANOPY_FENCE.pins.buildings;
  return {site:site.id,mode,view,neutral:envelopeInputNeutral,time:f.time,travel:Math.hypot(f.x-start.x,f.z-start.z),
   agl:f.y-world.groundHeight(f.x,f.z),x:f.x,y:f.y,z:f.z,heading:f.heading,pitch:f.pitch,bank:f.bank,sim:f.status,
   dispatchBound:ui.selected===activeSite&&!!bd,
   dispatchSettle:ui.selected===activeSite&&!!bd&&!!wd&&bd.ready>0&&bd.loading===0&&bd.pending===0&&bd.failed===0&&wd.ready>0&&wd.loading===0,
   peers};
  },housing&&ordinaryViewport.width===1200&&ordinaryViewport.height===760&&ordinaryViewport.dpr===1&&
    location.search==='?departure=georgetown-low'&&!location.hash?()=>location.search==='?departure=georgetown-low'&&
     !location.hash&&georgetownGroundSun?.live.value===1:undefined):undefined;
 const envelopeStudy=enabledModules?makeEnvelopeStudy(enabledModules[1]):undefined;
 let standardEnvelopeStudy:typeof envelopeStudy;
 const resetStandardEnvelope=()=>{
  standardEnvelopeStudy?.close();
  standardEnvelopeStudy=undefined;
  standardEnvelope?.leaveDispatch();
 };
 const standardEnvelopeAtDispatch=()=>location.search===standardEnvelopeURL&&ui.mode==='dispatch'&&
  ui.selected===activeSite&&SITES[activeSite]?.id===ORDINARY_V2_SITE;
 const demandStandardEnvelope=()=>{
  if(!standardEnvelope||!standardEnvelopeAtDispatch())return;
  const token=standardEnvelope.requestInDispatch();
  if(token===undefined)return;
  void loadStandardEnvelope().then(modules=>{
   if(!modules||!standardEnvelope.canAttach(token)||!standardEnvelopeAtDispatch())return;
   buildings?.qaEnableOrdinaryV2(modules[0]);
   standardEnvelopeStudy=makeEnvelopeStudy(modules[1],true);
  });
 };
 normalEnvelopeBegin=(trusted,i)=>{
  // An early, synthetic or stale click remains an immediate normal stock
  // departure; a module that resolves afterward cannot latch onto the flight.
  const accepted=!!standardEnvelopeStudy&&mayTryStandardEnvelope({
   trusted,dispatch:standardEnvelopeAtDispatch(),selected:i===activeSite&&i===ui.selected,exactSite:SITES[i]?.id===ORDINARY_V2_SITE
  })&&standardEnvelopeStudy.begin(true);
  standardEnvelope?.consume();
  if(!accepted){standardEnvelopeStudy?.close();standardEnvelopeStudy=undefined;}
 };
 if(standardEnvelope){
  window.addEventListener('pagehide',resetStandardEnvelope,{once:true});
  renderer.domElement.addEventListener('webglcontextlost',resetStandardEnvelope,{once:true});
  if(diagnostic)Object.defineProperty(window,'islandAirStandardNeighborhoodFacade',{
   value:()=>standardEnvelopeStudy?.status()??{phase:standardEnvelope.state==='consumed'?'stock':'waiting',ready:false,strokes:0},
   configurable:false,writable:false
  });
 }
 const ordinaryButton=envelopeStudy?document.createElement('button'):undefined;
 if(envelopeStudy){
  ordinaryBegin=trusted=>envelopeStudy.begin(trusted);
  ordinaryClose=()=>envelopeStudy.close();
  const slot=document.querySelector('#local-scenery');
  if(ordinaryButton&&slot){
   ordinaryButton.type='button';
   ordinaryButton.id='georgetown-building-preview-start';
   ordinaryButton.textContent='Begin with building preview';
   ordinaryButton.hidden=true;
   ordinaryButton.disabled=true;
   ordinaryPreviewFeedback=document.createElement('p');
   ordinaryPreviewFeedback.className='sitenote';
   ordinaryPreviewFeedback.setAttribute('role','status');
   slot.insertAdjacentElement('afterend',ordinaryButton);
   ordinaryButton.insertAdjacentElement('afterend',ordinaryPreviewFeedback);
   ordinaryButton.addEventListener('click',e=>start(ui.selected,e.isTrusted,true));
  }
  if(diagnostic)Object.defineProperty(window,'islandAirNeighborhoodFacade',{
   value:()=>envelopeStudy.status(),configurable:false,writable:false
  });
 }
 const standardWorld=()=>{
  if(!envelopeStudy){
   if(location.search!==standardEnvelopeURL&&standardEnvelopeStudy)resetStandardEnvelope();
   if(standardEnvelopeStudy)standardEnvelopeStudy.paint(standardBody);else standardBody();
   return;
  }
  envelopeStudy.paint(standardBody);
  if(ui.mode==='dispatch'&&SITES[activeSite].id===ORDINARY_V2_SITE){
   const status=envelopeStudy.status(),
    mode=status.ready?'ready':status.phase==='stock'?'stock':'waiting';
   ui.setLocalScenery('Georgetown building detail',mode,false,
    mode==='ready'?'Building detail preview ready. Select the preview button, or Begin flight for original scenery.':
    mode==='waiting'?'Checking Georgetown building detail. Begin flight is still available with original scenery.':
    'Building detail preview unavailable here. Begin flight uses original scenery.','replace');
   if(ordinaryButton){ordinaryButton.hidden=false;ordinaryButton.disabled=mode!=='ready';}
  }else if(ordinaryButton){ordinaryButton.hidden=true;ordinaryButton.disabled=true;}
 };
 if(woodDryOption.allowed)void import('./render/wood-dry-grade-runtime.ts').then(m=>{
  woodDry=new m.WoodDryGradeRuntime(()=>world.woodDrySource(),()=>renderer.getContext()===gl&&!gl.isContextLost()&&
   !renderer.xr.isPresenting&&renderer.getRenderTarget()===null&&!scene.overrideMaterial&&
   roads?.sourceGeometrySha256===CANOPY_FENCE.pins.road&&buildings?.sourceAtlasSha256===CANOPY_FENCE.pins.buildings&&
   gl.getParameter(gl.SAMPLES)===4&&renderer.domElement.width>=900&&renderer.domElement.height>=550&&
   renderer.domElement.width<=1920&&renderer.domElement.height<=1200&&
   renderer.domElement.width/renderer.domElement.height>=1.48&&renderer.domElement.width/renderer.domElement.height<=1.85&&
   camera.fov===53&&camera.zoom===1,
   c=>world.setWoodDryContact(c),()=>verifyDecodedCover(cover),worldBase);
 }).catch(()=>{/** The literal option remains stock if loading fails. */});
 let beforeShoulderPaint:(()=>boolean)|undefined,shoulderDrawFault:(()=>boolean)|undefined;
 let beforeWoodPaint:(()=>boolean)|undefined;
 const drawWorldBeforeOlDry=()=>{
  if(beforeShoulderPaint&&!beforeShoulderPaint())return;
  if(kingsShoulder?.measured){if(!kingsShoulder.draw(standardWorld,renderer,scene,camera)&&shoulderDrawFault?.())standardWorld();return;}
  if(beforeWoodPaint&&!beforeWoodPaint())return;
  if(woodDry?.usesMeasured)woodDry.draw(standardWorld);else standardWorld();
 };
 const olDryViewport=new THREE.Vector4(),olDryEmpty=new Map();
 const olDryRaster=()=>{
  if(!(gl instanceof WebGL2RenderingContext)||location.href!==olEntryPath||innerWidth!==1200||innerHeight!==760||
   devicePixelRatio!==1||renderer.getPixelRatio()!==1||gl.drawingBufferWidth!==1200||gl.drawingBufferHeight!==760||
   gl.isContextLost()||renderer.getRenderTarget()!==null||renderer.getScissorTest()||
   renderer.xr.enabled||renderer.xr.isPresenting||renderer.shadowMap.enabled||scene.overrideMaterial||
   renderer.localClippingEnabled||renderer.clippingPlanes.length||!renderer.capabilities.logarithmicDepthBuffer||
   !renderer.autoClear||!renderer.autoClearColor||!renderer.autoClearDepth||!renderer.sortObjects||
   camera.fov!==53||camera.aspect!==1200/760||camera.zoom!==1||camera.near!==.08||camera.far!==350000||
   camera.view!==null||camera.reversedDepth||camera.layers.mask!==1)return false;
  const q=renderer.getViewport(olDryViewport),g=gl.getContextAttributes();
  return q.x===0&&q.y===0&&q.z===1200&&q.w===760&&g?.depth===true&&g.antialias===true&&
   gl.getParameter(gl.SAMPLES)===4&&gl.getParameter(gl.DEPTH_BITS)===24&&gl.getParameter(gl.ALPHA_BITS)===8&&
   gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null;
 };
 const olDryGround=()=>{
  const t=world.olearyRenderGround(),p=world.mappedFieldGround(olDryEmpty,'3-7',true)?.[0];
  return !!t?.fine&&!!p&&t.fine===p.mesh&&p.stock===t.fine.material&&t.fine.geometry.index?.count===75264&&
   !!mainland&&terrainSha===CANOPY_FENCE.pins.terrain&&cover.sourceSha===CANOPY_FENCE.pins.cover&&
   cover.sourceDecodedSha===CANOPY_FENCE.pins.coverDecoded&&roads?.sourceGeometrySha256===CANOPY_FENCE.pins.road;
 };
 if(olearyExterior)canCheckOlearyExterior=()=>standardIndustrial&&standardOlearyStation&&!!mainland&&
  location.href===olEntryPath&&!location.hash&&SITES[activeSite]?.id===olDryTarget&&ui.selected===activeSite&&view===0&&
  (ui.mode==='dispatch'?olDrySeat?.phase()==='ready'&&ui.isOlearyPavementReady():
   ui.mode==='flight'&&olDrySeat?.phase()==='active'&&olDryActor?.oldLive()===true)&&
  !!buildings&&buildings.sourceAtlasSha256===CANOPY_FENCE.pins.buildings&&olDryGround()&&olDryRaster();
 const warmOlearyExterior=()=>{
  if(!olearyExterior||!buildings||!canCheckOlearyExterior()||ui.mode!=='dispatch')return;
  const b=buildings,d=b.diagnostics(),w=world.detailState();
  const source=b.ordinaryOlearyExteriorSource;
  if(!source||!d.ready||d.loading||d.pending||d.failed||!w.ready||w.loading)return;
  const current=()=>buildings===b&&b.ordinaryOlearyExteriorSource===source&&source.current()&&canCheckOlearyExterior();
  const preparing=()=>current()&&ui.mode==='dispatch'&&b.standardIndustrialReady&&b.standardOlearyStationReady&&source.owner.geometry===source.stock;
  olearyExterior.warm({current:preparing,prepare:async signal=>{
   const m=await import('./render/oleary-inboard/prepare.ts');
   if(signal.aborted||!preparing())return;
   return m.prepareOlearyTwoExterior<typeof f>({runtime:{renderer,scene,camera},source,terrain,signal,preparing,
    liveScope:current,peersAtDraw:()=>current()&&retainedOlearyPair(),roof:{admit:()=>canCheckOlearyExterior()}});
  }},preparing());
 };
 const warmOlearyGround=()=>{
  if(!olearyGround||ui.mode!=='dispatch'||!canCheckOlearyExterior()||olearyExterior?.prepared!==true)return;
  const tile=world.olearyRenderGround(),mesh=tile?.fine;
  if(!mesh||tile?.seams!=='112:112,56,56,112')return;
  const holder=()=>canCheckOlearyExterior()&&world.olearyRenderGround()?.fine===mesh&&tile.seams==='112:112,56,56,112';
  const preparing=()=>ui.mode==='dispatch'&&holder()&&olearyExterior.prepared&&
   buildings?.standardIndustrialReady===true&&buildings.standardOlearyStationReady===true;
  olearyGround.warm({current:preparing,prepare:async signal=>{
   const [data,material]=await Promise.all([
    import('./render/oleary-ground/receiver.ts'),import('./render/oleary-ground/detached-receiver.ts'),
   ]);
   if(signal.aborted||!preparing())return;
   const proof=await data.exactLiveN112(mesh,holder);
   if(!proof||signal.aborted||!preparing())return;
   const field=await data.readOlearyShadowField(signal);
   if(!field||signal.aborted||!proof()||!preparing())return;
   const q=await material.prepareLandContact({renderer,scene,camera,mesh,current:proof},PAIR_FIELD,field,signal);
   if(!q)return;
   return {alive:q.alive,dispose:q.dispose,draw:(_air,body)=>q.paint(body,()=>holder()&&olearyExterior?.active===true)};
  }},preparing());
 };
 const olDryState=(live:boolean)=>({
  scene:ui.mode==='dispatch'?'dispatch' as const:ui.mode==='flight'?'flight' as const:'other' as const,
  route:SITES[activeSite].id,selected:ui.selected===activeSite,view,edition:olDryAllowed?'standard' as const:'other' as const,
  cssWidth:innerWidth,cssHeight:innerHeight,drawingWidth:gl.drawingBufferWidth,drawingHeight:gl.drawingBufferHeight,
  dpr:renderer.getPixelRatio(),samples:live&&olDryRaster()?4:0,agreedOwner:live&&olDryGround(),path:location.href
 });
 const warmOlDry=()=>{
  const seat=olDrySeat;
  if(!seat||seat.phase()!=='idle'||ui.mode!=='dispatch'||SITES[activeSite]?.id!==olDryTarget||ui.selected!==activeSite||view!==0)return;
  const owner=roads?.ordinaryOlearyDryPavement();
  if(!owner)return;
  const token=seat.want(olDryState(owner.current()));if(token===undefined)return;
  const current=()=>olDrySeat===seat&&owner.current()&&SITES[activeSite]?.id===olDryTarget&&ui.selected===activeSite;
  void import('./render/oleary-pavement/lease.ts').then(async m=>{
   if(!current()||ui.mode!=='dispatch'||seat.phase()!=='waiting')return;
   const art=await m.prepareDetachedOlearyRoad(owner.mesh,{route:()=>SITES[activeSite].id,source:()=>roads?.sourceGeometrySha256,
    current,context:()=>olDryAllowed&&location.href===olEntryPath&&(ui.mode==='dispatch'||ui.mode==='flight')&&view===0});
   if(art&&seat.prepared(token,olDryState(current()),{current:art.oldLive,retire:art.retire}))olDryActor=art;
  }).catch(()=>{}).finally(()=>{if(olDrySeat===seat&&seat.phase()==='waiting')stopOlDry();});
 };
 if(olDryAllowed){
  const ground=()=>{
   const tile=world.olearyRenderGround(),g=tile?.fine;
   if(tile?.seams!=='112:112,56,56,112'||!(g?.material instanceof THREE.ShaderMaterial))return;
   return g as THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
  };
  const steady=()=>olDryAllowed&&!location.hash&&!location.search&&location.href===olEntryPath&&
   SITES[activeSite]?.id===olDryTarget&&ui.selected===activeSite&&view===0&&renderer.getContext()===gl&&
   renderer.getRenderTarget()===null&&!gl.isContextLost()&&!scene.overrideMaterial&&renderer.sortObjects&&
   innerWidth===1200&&innerHeight===760&&devicePixelRatio===1&&renderer.getPixelRatio()===1&&
   gl.drawingBufferWidth===1200&&gl.drawingBufferHeight===760&&camera.layers.mask===1&&
   camera.view===null&&!camera.parent&&camera.aspect===1200/760&&camera.fov===53&&camera.zoom===1&&
   terrainSha===CANOPY_FENCE.pins.terrain&&cover.sourceSha===CANOPY_FENCE.pins.cover&&
   cover.sourceDecodedSha===CANOPY_FENCE.pins.coverDecoded&&
   (ui.mode==='dispatch'&&olDrySeat?.phase()==='ready'||ui.mode==='flight'&&olDrySeat?.phase()==='active');
  olService=makeOlearyServiceLink<typeof f>({renderer,scene,camera,steady,
   road:()=>roads?.ordinaryOlearyDryPavement(),ground,
   source:()=>roads?.sourceGeometrySha256,
   dispatch:()=>ui.mode==='dispatch'&&document.hasFocus()&&canCheckOlearyExterior()&&
    olearyExterior?.prepared===true&&olearyGround?.prepared===true,
   flight:()=>ui.mode==='flight'&&f.status==='flying'&&olearyExterior?.active===true&&olearyGround?.active===true,
  });
 }
 const cap44URL=location.href,cap44RasterKey=charlottetownRasterLatch();
 if(location.search==='?departure='+CAP44_ROUTE)ctownCap=new CharlottetownCap44<typeof f>();
 const cap44Permit=(mode:'dispatch'|'flight')=>{
  const g=renderer.getContext() as WebGL2RenderingContext;
  const raster=charlottetownRaster(g.drawingBufferWidth,g.drawingBufferHeight);
  if(!raster||!ctownCap||cap44URL!==location.href||ui.mode!==mode||ui.selected!==activeSite||SITES[activeSite].id!==CAP44_ROUTE||
     view!==0||devicePixelRatio!==1||renderer.getPixelRatio()!==1||!(g instanceof WebGL2RenderingContext)||g.isContextLost()||
     g.getParameter(g.SAMPLES)!==4||
     g.getParameter(g.DEPTH_BITS)!==24||g.getParameter(g.ALPHA_BITS)!==8||renderer.getRenderTarget()!==null||
     g.getParameter(g.READ_FRAMEBUFFER_BINDING)!==null||g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)!==null||
     renderer.getScissorTest()||g.isEnabled(g.SCISSOR_TEST)||scene.overrideMaterial||
     renderer.xr.enabled||renderer.xr.isPresenting||renderer.shadowMap.enabled||!renderer.sortObjects||
     !renderer.autoClear||!renderer.autoClearColor||!renderer.autoClearDepth||renderer.localClippingEnabled||
     renderer.clippingPlanes.length||!renderer.capabilities.logarithmicDepthBuffer||camera.view||camera.parent||
     camera.layers.mask!==1||camera.aspect!==raster.width/raster.height||camera.fov!==53||camera.zoom!==1||camera.reversedDepth||camera.near!==.08||camera.far!==350000||
     !raster.P.every((x,i)=>Math.fround(camera.projectionMatrix.elements[i])===x)){if(mode==='dispatch')cap44RasterKey.forgetDispatch();return false;}
  const b=renderer.domElement.getBoundingClientRect(),v=g.getParameter(g.VIEWPORT);
  if(!(b.x===0&&b.y===0&&b.width===raster.width&&b.height===raster.height&&v[0]===0&&v[1]===0&&v[2]===raster.width&&v[3]===raster.height)){
   if(mode==='dispatch')cap44RasterKey.forgetDispatch();return false;
  }
  return cap44RasterKey.admit(mode,raster.width,raster.height);
 };
 const sourisStartURL=location.href,sourisQuery=location.search;
 if(sourisQuery===''||sourisQuery==='?departure='+SOURIS_JOIN_ROUTE){
  sourisJoin=new SourisCornerSession<typeof f>();
  sourisHarbour=new SourisHarbourSession<typeof f>();

 }
 const sourisCornerPermit=(mode:'dispatch'|'flight')=>{
  const gl=renderer.getContext() as WebGL2RenderingContext;
  const raster=gl instanceof WebGL2RenderingContext?sourisViewport(gl.drawingBufferWidth,gl.drawingBufferHeight,
   devicePixelRatio,renderer.getPixelRatio(),innerWidth,innerHeight,!location.hash&&sourisQuery==='?departure='+SOURIS_JOIN_ROUTE):undefined;
  if(!sourisJoin||location.href!==sourisStartURL||ui.mode!==mode||ui.selected!==activeSite||SITES[activeSite].id!==SOURIS_JOIN_ROUTE||
   view!==0||!standardIndustrial||world.buildingShadows||!raster||
   !(gl instanceof WebGL2RenderingContext)||gl.isContextLost()||
   gl.getParameter(gl.SAMPLES)!==4||gl.getParameter(gl.ALPHA_BITS)!==8||gl.getParameter(gl.DEPTH_BITS)!==24||
   renderer.getRenderTarget()!==null||renderer.getScissorTest()||scene.overrideMaterial||renderer.xr.enabled||renderer.xr.isPresenting||
   renderer.shadowMap.enabled||!renderer.sortObjects||!renderer.autoClear||!renderer.autoClearColor||!renderer.autoClearDepth||
   renderer.localClippingEnabled||renderer.clippingPlanes.length||!renderer.capabilities.logarithmicDepthBuffer||
   gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||
   camera.parent||camera.view||camera.zoom!==1||camera.reversedDepth||camera.fov!==53||camera.near!==.08||camera.far!==350000||
   camera.layers.mask!==1||camera.aspect!==1200/760||
   !SOURIS_JOIN_PROJECTION.every((p,i)=>Math.fround(camera.projectionMatrix.elements[i])===p))return false;
  const a=renderer.domElement.getBoundingClientRect(),v=gl.getParameter(gl.VIEWPORT);
  return a.x===0&&a.y===0&&a.width===1200&&a.height===760&&v[0]===0&&v[1]===0&&v[2]===raster[0]&&v[3]===raster[1];

 };
 const groundContactNone=new Map<string,THREE.Material>();
 let contactGroundCover=cover.sourceDecodedSha;
 let groundProof:typeof import('./render/souris-harbour-contact/session.ts')['signedSourisGround']|undefined;
 let triedGround=false;
 const supportedContactBookmark=sourisQuery==='?departure='+SOURIS_JOIN_ROUTE;
 const roadsideURL=reviewedSourisRoadside&&supportedContactBookmark?new URL(sourisStartURL):undefined;
 if(supportedContactBookmark)junctionPave=new SourisJunctionPavement<typeof f>();
 const lazyGround=()=>{
  if(!supportedContactBookmark||triedGround||!sourisHarbour?.contactRoofPrepared||!sourisCornerPermit('dispatch'))return;
  triedGround=true;
  void import('./render/souris-harbour-contact/session.ts').then(mod=>{
   groundProof=mod.signedSourisGround;
   if(location.href!==sourisStartURL)return;
   contactGround=new mod.SourisContactSession<typeof f>();
   if(!contactGroundCover)void verifyDecodedCover(cover).then(next=>{contactGroundCover=next;}).catch(()=>{});
  }).catch(()=>{});
 };
 const contactGroundOwner=()=>world.mappedFieldGround(groundContactNone,'27-14',true)?.[0];
 const contactGeo=()=>!!groundProof?.({elevation:terrainSha,cover:contactGroundCover});
 const contactGroundDispatch=()=>sourisCornerPermit('dispatch')&&!!sourisHarbour?.contactRoofPrepared&&contactGeo();
 const junctionDispatchPermit=()=>supportedContactBookmark&&contactGroundDispatch()&&contactGround?.reliefReady===true;
 const junctionPeers=()=>{
  const roof=sourisHarbour?.junctionRoofSource(),ground=contactGroundOwner();
  return roof&&ground?{roof,ground}:undefined;
 };
 const junctionContext={renderer,scene,camera};
 const originalOlearyDrawWorld=()=>{
  if(olDrySeat?.phase()==='active'){
   const dry=olDryActor;
   if(dry&&olDrySeat.active(olDryState(true),f)){
    const returned=olService?olService.paint(f,pick=>dry.draw(renderer,scene,camera,drawWorldBeforeOlDry,1,pick)):
     dry.draw(renderer,scene,camera,drawWorldBeforeOlDry,1);
    if(!returned)stopOlDry();
    return;
   }
   stopOlDry();
  }
  if(olService&&ui.mode==='dispatch'&&SITES[activeSite]?.id===olDryTarget){
   olService.pollDispatch();
   if(olService.projectDispatch(drawWorldBeforeOlDry))return;
  }
  drawWorldBeforeOlDry();
 };
 const originalDrawWorld=()=>{
  if(!olearyGround){originalOlearyDrawWorld();return;}
  olearyGround.paint(f,olearyExterior?.active===true&&canCheckOlearyExterior(),originalOlearyDrawWorld);
 };
 const stockAndSourisWorld=()=>{
  if(sourisJoin&&ui.mode==='dispatch'){
   originalDrawWorld();
   if(SITES[activeSite].id===SOURIS_JOIN_ROUTE){
    const permit=()=>sourisCornerPermit('dispatch');
    sourisJoin.wait(permit,()=>roads?.ordinarySourisCorner());
    sourisHarbour?.wait(permit,buildings?.ordinarySourisHarbour(),renderer,camera);
    lazyGround();
    contactGround?.wait(contactGroundDispatch,contactGroundOwner,scene,camera,renderer);
    sourisHarbour?.waitAboveGrade(()=>contactGroundDispatch()&&contactGround?.reliefReady===true);
    junctionPave?.wait(junctionDispatchPermit,()=>sourisJoin?.joinedSource(),junctionPeers,junctionContext);
    if(roadsideURL)sourisHarbour?.waitRoadside(junctionDispatchPermit,roadsideURL);
   }else{junctionPave?.reset();sourisJoin.reset();sourisHarbour?.reset();contactGround?.reset();}
   return;
  }
  let supported:boolean|undefined;
  const permit=()=>supported??=sourisCornerPermit('flight');
  const pavement=junctionPave;
  const streetDraw=(rail?:RoadsidePaint)=>{
   const groundDraw=()=>contactGround?contactGround.draw(f,()=>permit()&&!!sourisHarbour?.contactRoofDuringDraw&&contactGeo(),
    originalDrawWorld,rail):originalDrawWorld();
   return sourisJoin?sourisJoin.draw(f,permit,groundDraw,pavement?(source,paint)=>
    pavement.paint(f,source,permit,()=>contactGeo()?sourisHarbour?.junctionRoofDuringDraw:undefined,
     ()=>contactGround?.submittedReceiver,paint,rail):undefined):groundDraw();
  };
  if(sourisHarbour)sourisHarbour.draw(f,permit,streetDraw,()=>contactGeo()&&contactGround?.reliefAlive===true,roadsideURL?()=>{
   const ground=contactGround?.roadsideSource(f),road=sourisJoin?.roadsideSource(f);
   return ground&&road?{ground,road}:undefined;
  }:undefined);
  else streetDraw();
 };
 const spinnakersURL=location.href;
 if(!location.hash&&location.search==='?departure='+SPINNAKERS_STREET_ROUTE)spinnakersStreet=new SpinnakersStreet<typeof f>();
 if(summerFacadeEntry){
  summerFacade=new SummersideFacade<typeof f>(renderer,scene,camera);
  const reset=()=>{summerFacade?.reset(false);summerBlock?.reset(false);};
  window.addEventListener('pagehide',reset,{once:true});
  window.addEventListener('popstate',reset);
  renderer.domElement.addEventListener('webglcontextlost',reset,{once:true});
 }
 const spinnakersStreetPermit=(mode:'dispatch'|'flight')=>!!spinnakersStreet&&location.href===spinnakersURL&&
  ui.mode===mode&&ui.selected===activeSite&&SITES[activeSite].id===SPINNAKERS_STREET_ROUTE&&view===0&&
  (mode==='dispatch'||f.status==='flying')&&standardIndustrial&&!world.buildingShadows&&devicePixelRatio===1&&
  renderer.getPixelRatio()===1&&gl.drawingBufferWidth===1200&&gl.drawingBufferHeight===760&&!gl.isContextLost()&&
  renderer.getRenderTarget()===null&&!renderer.getScissorTest()&&!scene.overrideMaterial&&!renderer.xr.enabled&&
  !renderer.shadowMap.enabled&&renderer.sortObjects&&renderer.autoClear&&renderer.autoClearColor&&renderer.autoClearDepth&&
  !renderer.localClippingEnabled&&!renderer.clippingPlanes.length&&renderer.capabilities.logarithmicDepthBuffer&&
  !camera.parent&&!camera.view&&camera.zoom===1&&!camera.reversedDepth&&camera.fov===53&&camera.near===.08&&
  camera.far===350000&&camera.layers.mask===1&&camera.aspect===1200/760&&
  SPINNAKERS_STREET_PROJECTION.every((v,i)=>Math.fround(camera.projectionMatrix.elements[i])===v);
 const summerFacadePermit=(mode:'dispatch'|'flight')=>{
  if(!summerFacade||!spinnakersStreetPermit(mode)||!(gl instanceof WebGL2RenderingContext)||
   gl.getParameter(gl.SAMPLES)!==4||gl.getParameter(gl.DEPTH_BITS)!==24||gl.getParameter(gl.ALPHA_BITS)!==8||
   gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null)return false;
  const vp=gl.getParameter(gl.VIEWPORT) as Int32Array,screen=renderer.domElement.getBoundingClientRect();
  return vp[0]===0&&vp[1]===0&&vp[2]===1200&&vp[3]===760&&screen.x===0&&screen.y===0&&screen.width===1200&&screen.height===760;
 };
 if(reviewedSummerApron31&&!location.hash&&location.search==='?departure='+SPINNAKERS_STREET_ROUTE){
  const readApron31=()=>{
   const phase:Apron31Phase=ui.mode==='dispatch'?'dispatch':ui.mode==='flight'?'flight':'unsupported';
   const permitted=phase!=='unsupported'&&summerFacadePermit(phase)&&renderer.outputColorSpace===THREE.SRGBColorSpace&&
    renderer.toneMapping===THREE.ACESFilmicToneMapping&&renderer.toneMappingExposure===1&&camera.filmOffset===0;
   const scopeStrength=permitted&&phase==='flight'?apron31Strength(camera.position.x,camera.position.y,camera.position.z):0;
   return {phase,permitted,flight:phase==='flight'?f:null,time:f.time,scopeStrength};
  };
  summerApron31=new ApronSeat<THREE.Mesh,typeof f>(async(owner,signal,permit)=>{
   if(signal.aborted||!permit())return;
   const [{prepareK31},{draftK31}]=await Promise.all([
    import('./render/summerside-apron31/compile-sorted-material.ts'),import('./render/summerside-apron31/shade31.ts')]);
   if(signal.aborted||!permit())return;
   return prepareK31({r:renderer,scene,camera,source:{mesh:owner.id,current:owner.current},permit,signal,draft:draftK31});
  },()=>{
   const a=parking?.observeSummersideApron31();return a&&{id:a.mesh,current:a.current};
  },readApron31);
  const closeApron31=()=>summerApron31?.reset(false);
  window.addEventListener('pagehide',closeApron31,{once:true});
  window.addEventListener('popstate',closeApron31);
  renderer.domElement.addEventListener('webglcontextlost',closeApron31,{once:true});
 }
 const spinnakersStreetPeers=()=>{
  const ground=world.spinnakersStreetGround(),walk=sidewalks?.spinnakersStreetWalk();
  if(ground&&walk)return {ground,walk};
  // This never mounts road art; it allows a ready-at-Begin façade to
  // retain its exact lease through the registered far sidewalk stock tier.
  const top=summerFacade&&f.time<=15?sidewalks?.spinnakersStreetWalkApproach():undefined;
  if(ground&&top)return {ground,walk:top,walkTop:true};
 };
 const blockHost=()=>ui.mode==='dispatch'?summerFacadePermit('dispatch'):summerFacadePermit('flight');
 const maybeSummerBlock=()=>{
  if(!reviewedSummerFour||summerBlock||summerBlockLoading||!summerFacade?.blockIntakeOffered()||
     !summerFacadePermit('dispatch'))return;
  summerBlockLoading=true;
  void import('./render/summerside-block/session.ts').then(({SummersideBlock})=>{
   if(reviewedSummerFour&&!summerBlock&&summerFacadePermit('dispatch'))
    summerBlock=new SummersideBlock<typeof f>(renderer,scene,camera,blockHost);
  }).catch(()=>{}).finally(()=>{summerBlockLoading=false;});
 };
 const blockPeers=()=>{
  if(spinnakersStreet?.buildingCohortRoadState!=='drawing')return;
  const ground=world.spinnakersStreetGround(),walk=sidewalks?.spinnakersStreetWalk(),road=roads?.ordinarySpinnakersStreet();
  if(!ground||!walk||!road||road.geometry.getAttribute('position')?.count!==14163)return;
  const gm=ground.mesh.material,wm=walk.mesh.material;
  if(Array.isArray(gm)||Array.isArray(wm))return;
  return {ground:{...ground,material:gm},walk:{...walk,material:wm},road:{...road,material:road.mesh.material}};
 };
 const otherWorld=()=>{
  if(!ctownCap){stockAndSourisWorld();return;}
  if(ui.mode==='dispatch'){
   stockAndSourisWorld();
   if(SITES[activeSite].id===CAP44_ROUTE)ctownCap.wait(()=>cap44Permit('dispatch'),buildings?.ordinaryCharlottetownCap44(),renderer,camera);
   else ctownCap.reset();
   return;
  }
  let allowed:boolean|undefined;
  ctownCap.draw(f,()=>allowed??=cap44Permit('flight'),stockAndSourisWorld);
 };
 const originalSpinnakersAndQueensWorld=()=>{
  if(!spinnakersStreet){otherWorld();return;}
  if(ui.mode==='dispatch'){
   const frame=renderer.info.render.frame;
   otherWorld();
   spinnakersStreet.warm(()=>spinnakersStreetPermit('dispatch'),()=>roads?.ordinarySpinnakersStreet(),spinnakersStreetPeers);
   const painted=renderer.info.render.frame===frame+1;
   summerFacade?.afterDispatchPaint(()=>summerFacadeRead?.(),()=>summerFacadePermit('dispatch'),painted,spinnakersStreet.state==='ready');
   if(reviewedSummerFour){
    maybeSummerBlock();
    summerBlock?.afterDispatch(summerFacadeRead?.(),!!summerFacade?.blockIntakeOffered()&&spinnakersStreet.state==='ready',painted);
   }
   return;
  }
  const road=spinnakersStreet;
  const buildingSlot=summerBlock?.painter(f,!!summerFacade?.blockFlightHost(f),blockPeers);
  road.draw(f,()=>spinnakersStreetPermit('flight'),spinnakersStreetPeers,()=>{
   if(summerFacade&&ui.mode==='flight')summerFacade.paint(f,()=>summerFacadePermit('flight'),
    ()=>road.buildingCohortRoadState,otherWorld,buildingSlot);
   else otherWorld();
  });
 };
 // This enclosing seat alters only the admitted K row after the original
 // opaque sort. Existing road and façade renderBufferDirect authority keeps
 // its normal nested lifetime and exactly the same scene world callback.
 const originalQueensWaterfrontWorld=()=>summerApron31?
  summerApron31.paint(originalSpinnakersAndQueensWorld):originalSpinnakersAndQueensWorld();
 const queensWaterfrontWalls=waterfrontWallsRequested?new QueensWallSeat({renderer,camera,scene,source:()=>queensWallOwner?.(),
  upgrade:prepareQueensReturn,
  frame:()=>{
   const site=SITES[activeSite].id==='harbour-low'&&ui.selected===activeSite;
   const gl=renderer.getContext();
   const raster=()=>{
    if(!site||view!==0||devicePixelRatio!==2||renderer.getPixelRatio()!==1.5||!(gl instanceof WebGL2RenderingContext)||gl.isContextLost())return false;
    const viewport=gl.getParameter(gl.VIEWPORT);
    if(!viewport||viewport.length!==4)return false;
    return classifyStreetRaster({
     css:[innerWidth,innerHeight],buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
     viewport:[viewport[0],viewport[1],viewport[2],viewport[3]],
     deviceScale:devicePixelRatio,rendererScale:renderer.getPixelRatio(),
     defaultRead:gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null,defaultDraw:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null,
     depthBits:gl.getParameter(gl.DEPTH_BITS),alphaBits:gl.getParameter(gl.ALPHA_BITS),samples:gl.getParameter(gl.SAMPLES),
    })==='prospect-retina';
   };
   return {mode:ui.mode,flight:f,dispatch:site&&ui.mode==='dispatch'&&seawardRoof?.state.phase==='ready',
    active:site&&(ui.mode==='flight'||ui.mode==='paused')&&f.status==='flying'&&seawardRoof?.state.phase==='active',
    inRaster:site&&view===0&&renderer.sortObjects&&!renderer.xr.enabled&&!renderer.shadowMap.enabled&&
     !showBuildingShadows&&!renderer.getScissorTest()&&renderer.capabilities.logarithmicDepthBuffer&&
     renderer.getRenderTarget()===null&&!scene.overrideMaterial&&(renderer.getPixelRatio()===1&&devicePixelRatio===1&&gl.drawingBufferWidth===1200&&
      gl.drawingBufferHeight===760||raster())&&camera.aspect===1200/760&&
     camera.layers.mask===1&&camera.fov===53&&camera.near===.08&&camera.far===350000};
  },
 }):undefined;
 renderer.domElement.addEventListener('webglcontextlost',()=>queensWaterfrontWalls?.dispose(),{once:true});
 const queensApron=waterfrontWallsRequested?new QueensApronSeat({renderer,camera,scene,source:()=>parking?.observeQueensApron(),
  frame:()=>{
   const gl=renderer.getContext(),p=camera.position;
   const dist=Math.hypot(Math.max(6087.36-p.x,0,p.x-6153.09),Math.max(p.y-2.58,0,2.11-p.y),
     Math.max(29491.24-p.z,0,p.z-29580.37));
   const q=Math.max(0,Math.min(1,(dist-450)/75));
   return {dispatch:ui.mode==='dispatch',clock:f.time,strength:1-q*q*(3-2*q),
    permitted:SITES[activeSite].id==='harbour-low'&&ui.selected===activeSite&&view===0&&
     (ui.mode==='dispatch'||((ui.mode==='flight'||ui.mode==='paused')&&f.status==='flying'))&&
     !showBuildingShadows&&!renderer.getScissorTest()&&renderer.capabilities.logarithmicDepthBuffer&&
     renderer.getRenderTarget()===null&&!scene.overrideMaterial&&
     !!streetHostBox(renderer.getPixelRatio(),gl.drawingBufferWidth,gl.drawingBufferHeight)&&camera.aspect===1200/760&&camera.layers.mask===1};
  },
 }):undefined;
 renderer.domElement.addEventListener('webglcontextlost',()=>queensApron?.dispose(),{once:true});
 const withQueensWall=()=>queensWaterfrontWalls?queensWaterfrontWalls.paint(originalQueensWaterfrontWorld):originalQueensWaterfrontWorld();
 const quietQueensRoad=waterfrontWallsRequested?new QueensQuietRoadSeat({renderer,camera,scene,apron:queensApron,
  source:()=>roads?.observeQueensQuietRoad(),
  frame:()=>{
   const gl=renderer.getContext(),p=camera.position;
   // Bounds enclose only the two signed existing paving spans.
   const d=Math.hypot(Math.max(5997.33-p.x,0,p.x-6123.10),Math.max(1.56-p.y,0,p.y-4.35),
    Math.max(29467.25-p.z,0,p.z-29706.39));
   const x=Math.max(0,Math.min(1,(d-445)/100));
   return {dispatch:ui.mode==='dispatch',clock:f.time,strength:1-x*x*(3-2*x),
    permitted:SITES[activeSite].id==='harbour-low'&&ui.selected===activeSite&&view===0&&
     (ui.mode==='dispatch'||((ui.mode==='flight'||ui.mode==='paused')&&f.status==='flying'&&seawardRoof?.state.phase==='active'))&&
     renderer.sortObjects&&!renderer.xr.enabled&&!renderer.shadowMap.enabled&&!showBuildingShadows&&
     !renderer.getScissorTest()&&renderer.capabilities.logarithmicDepthBuffer&&renderer.getRenderTarget()===null&&
     !scene.overrideMaterial&&!!streetHostBox(renderer.getPixelRatio(),gl.drawingBufferWidth,gl.drawingBufferHeight)&&
     camera.aspect===1200/760&&camera.layers.mask===1&&camera.fov===53};
  },
 }):undefined;
 renderer.domElement.addEventListener('webglcontextlost',()=>quietQueensRoad?.dispose(),{once:true});
 const drawWorld=()=>quietQueensRoad?quietQueensRoad.paint(withQueensWall):queensApron?queensApron.paint(withQueensWall):withQueensWall();

 const rE=new THREE.Euler(0,0,0,'YXZ');let oldMode=ui.mode;
 let ridgeDeparture:typeof f|undefined,princeDeparture:typeof f|undefined;
 const basinContactReady=()=>basinRaster()&&world.basinStandardCoastReady({x:f.x,z:f.z,reserve:basinSweep});
 const writeBasinStatus=(phase:'ready'|'stock'|'held')=>{
  if(diagnostic&&basinCoastOption.selected)Object.assign(window,{islandAirBasinStandardCoast:{
   phase,inlet:!!basinCoast&&phase==='ready',groundSafe:phase==='ready',
   lod:world.basinStandardCoastLOD,...basinCoast?.data,sand:basinSandStandard?.state??null}});
 };
 const holdBasinCoast=()=>{
  basinCoastHeld=true;basinCoastReadyDisplayed=false;
  ui.stop('Basin Head scenery changed. Choose a departure or restart to load original terrain.');
  writeBasinStatus('held');
 };
 renderer.setAnimationLoop((now:number)=>{
  const delta=Math.min(.10,Math.max(0,(now-last)*.001));last=now;
  if(basinCoastLeaving||basinCoastHeld)return;
  if(basinCoast&&!basinContactReady()){holdBasinCoast();return;}
  const basinBefore=basinCoast?{pilot:{...f},acc,time}:undefined;
  let basinStop:string|undefined;
  const checkBasinFrame=()=>{
   if(!basinBefore)return true;
   if(basinCoastLeaving||basinCoastHeld)return false;
   if(basinContactReady())return true;
   // The scene updater may already have advanced clocks or selected a
   // different camera LOD. Discard speculative pilot physics and do not
   // render; do not imply the renderer/world state itself was rewound.
   Object.assign(f,basinBefore.pilot);acc=basinBefore.acc;time=basinBefore.time;holdBasinCoast();return false;
  };
  time+=delta;
  const u=input.poll(pause);
  if(ordinaryGrant){
   if(ui.mode==='dispatch')envelopeInputNeutral=true;
   else if(u.pitch||u.yaw||u.roll||u.power||u.brake||input.keys.size||input.gamepad)envelopeInputNeutral=false;
  }
  if(basinCoastLeaving)return;
  if(ui.mode==='dispatch'&&(ui.selected!==activeSite||oldMode!=='dispatch')){
   eastWallPreview?.freshDispatch();
   standardRiverSeat?.resetDispatch();standardLakeSeat?.reset();cavendishSeat?.resetDispatch();princeLowFieldSeat?.reset();
   quaySeat?.reset();quayAdmitted=false;quayCandidate=undefined;courtSeat?.reset();courtElected=false;
  }
  if(ui.mode==='dispatch'&&ui.selected!==activeSite)reposition(ui.selected);
  if(standardEnvelopeStudy){
   if(ui.mode==='dispatch')envelopeInputNeutral=true;
   else if(u.pitch||u.yaw||u.roll||u.power||u.brake||input.keys.size||input.gamepad)envelopeInputNeutral=false;
  }
  if(standardEnvelope&&ui.mode==='dispatch'){
   if(standardEnvelope.state!=='off'&&(oldMode!=='dispatch'||!standardEnvelopeAtDispatch()))resetStandardEnvelope();
   if(standardEnvelopeAtDispatch()&&f.time===0)demandStandardEnvelope();
  }
  const dispatch=ui.mode==='dispatch',playing=ui.mode==='flight';
  if(dispatch&&olDrySeat&&SITES[activeSite]?.id===olDryTarget&&activeSite===ui.selected){
   warmOlDry();
   const supported=olDryRaster()&&view===0&&location.href===olEntryPath;
   const phase=olDrySeat.phase();
   ui.setOlearyPavement(!supported||phase==='old'?'stock':phase==='ready'?'ready':'checking');
  }else if(olDrySeat)ui.setOlearyPavement('inactive');
  beforeShoulderPaint=undefined;shoulderDrawFault=undefined;
  const fieldRoute=shoulderAllowed&&SITES[activeSite]?.id==='kings-fields'&&ui.selected===activeSite;
  if(dispatch&&fieldRoute){
   demandKingsShoulder();kingsShoulder?.dispatch(true,oldMode!=='dispatch');
   const phase=kingsShoulder?.stage;ui.setLocalScenery('Surveyed Kings field shoulder',phase==='ready'?'ready':phase==='stock'||shoulderUnable?'stock':'waiting',true);shoulderLabel=true;
  }else if(dispatch){
   kingsShoulder?.dispatch(false);if(shoulderLabel){ui.setLocalScenery('Surveyed Kings field shoulder','other',true);shoulderLabel=false;}
  }
  const fieldRetained=fieldRoute&&(playing||ui.mode==='paused'||ui.mode==='crash'||(['map','help','credits'].includes(ui.mode)&&['flight','paused','crash'].includes(ui.previous)));
  const fieldMode=dispatch?'stock':kingsShoulder?.before(f,fieldRetained);
  const fieldMessage='Surveyed field terrain changed. Return to Dispatch before continuing this flight.';
  if(fieldMode==='hold'){acc=0;time-=delta;if(playing)ui.stop(fieldMessage);return;}
  const fieldBefore=fieldMode==='measured'?{...f}:undefined,fieldAcc=acc;
  let fieldStop:string|undefined,fieldBlocked=false;
  if(fieldBefore)beforeShoulderPaint=()=>{
   if(fieldBlocked)return false;const phase=kingsShoulder?.after(fieldBefore,f);
   if(phase==='hold'){
    fieldBlocked=true;Object.assign(f,fieldBefore);acc=fieldAcc;time-=delta;ui.stop(fieldMessage);return false;
   }
   if(fieldStop)ui.stop(fieldStop);
   return true;
  };
  if(fieldBefore)shoulderDrawFault=()=>{
   if(fieldBlocked)return false;
   if(kingsShoulder?.rejectFrame(fieldBefore,f)==='hold'){fieldBlocked=true;Object.assign(f,fieldBefore);acc=fieldAcc;time-=delta;ui.stop(fieldMessage);return false;}
   return true;
  };
  beforeWoodPaint=undefined;
  const woodRoute=SITES[activeSite]?.id===WOOD_ISLANDS_HARBOUR_DEPARTURE.id&&ui.selected===activeSite;
  if(woodDry&&dispatch){
   woodDry.enterDispatch(woodRoute,oldMode!=='dispatch');
   ui.setLocalScenery('Wood Islands dry terrain',!woodRoute?'other':woodDry.dispatchState==='ready'?'ready':
    woodDry.dispatchState==='stock'?'stock':'waiting');
  }
  const woodRetained=playing||ui.mode==='paused'||ui.mode==='crash'||((ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&
   (ui.previous==='flight'||ui.previous==='paused'||ui.previous==='crash'));
  const woodMode=!dispatch?woodDry?.beforeFlight(f,woodRoute,playing,woodRetained,f.x,f.z):undefined;
  if(woodMode==='hold'){acc=0;time-=delta;if(playing)ui.stop('Measured terrain changed. Restart this departure for a new terrain check.');return;}
  const woodBefore=woodMode==='measured'?{...f}:undefined;
  let woodStop:string|undefined,woodDenied=false;
  if(woodBefore)beforeWoodPaint=()=>{
   if(woodDenied)return false;
   if(woodDry?.checkFrame()){
    if(woodStop){ui.stop(woodStop);woodStop=undefined;}
    return true;
   }
   woodDenied=true;Object.assign(f,woodBefore);acc=0;time-=delta;
   ui.stop('Measured terrain changed. Restart this departure for a new terrain check.');
   return false;
  };
  if(basinFinishAsked&&dispatch){
   const onSite=SITES[activeSite].id===BASIN_CANNERY_ROUTE&&ui.selected===activeSite;
   const phase=basinFinish?.phaseForDispatch;
   ui.setLocalScenery(basinFinishLabel,!onSite?'other':phase==='ready'?'ready':
    basinFinishUnavailable||phase==='held'?'stock':'waiting');
  }
  if(eastRimAsked&&dispatch){
   const onSite=SITES[activeSite].id===EAST_RIM_ROUTE&&ui.selected===activeSite,phase=eastRim?.dispatchPhase;
   ui.setLocalScenery(eastRimLabel,!onSite?'other':phase==='ready'?'ready':eastRimUnavailable||phase==='held'?'stock':'waiting');
  }
  if(railShingleAsked&&dispatch){
   const onSite=SITES[activeSite].id===RAIL_SHINGLE_ROUTE&&ui.selected===activeSite,phase=railShingle?.dispatchPhase;
   ui.setLocalScenery(railLabel,!onSite?'other':phase==='ready'?'ready':railUnavailable||phase==='held'?'stock':'waiting');
  }
  if(eastWallOption.requested&&dispatch){
   const route=SITES[activeSite].id,east=route==='east-light'&&ui.selected===activeSite;
   if(eastWallPreview)eastWallPreview.dispatch(route,east&&eastWallRenderer());
   const state=eastWallPreview?.phase;
   ui.setLocalScenery('East Point wall finish',!east?'other':state==='ready'?'ready':state==='held'?'stock':'waiting');
  }
  if(dispatch&&oldMode!=='dispatch'){
   vegetation.clearDispatchStand();dispatchStand?.leave(ui.selected);
  }else if(!dispatch&&oldMode==='dispatch'&&!playing)dispatchStand?.leave(ui.selected);
  if(standardIndustrial&&dispatch&&ui.selected===activeSite&&SITES[activeSite].id===OLEARY_STANDARD_INDUSTRIAL_ROUTE){
   buildings?.prepareStandardIndustrial();
   warmOlearyExterior();
   warmOlearyGround();
   ui.setOlearyIndustrial(buildings?.standardIndustrialReady?'ready':'checking');
   if(standardOlearyStation)ui.setOlearyStation(buildings?.standardOlearyStationReady?'ready':
    buildings?.standardOlearyStationUnavailable?'stock':'checking');
  }else if(standardIndustrial){
   ui.setOlearyIndustrial('inactive');
   if(standardOlearyStation){buildings?.leaveOlearyStationDispatch();ui.setOlearyStation('inactive');}
  }
  if(standardRiverSeat&&dispatch&&SITES[activeSite].id===INDIAN_RIVER_ROUTE){
   if(roads?.sourceGeometrySha256&&buildings?.standardIndianRiverSourceReady){
    const owner=buildings,road=roads.sourceGeometrySha256;
    standardRiverSeat.prepare(async signal=>{
     const {prepareStandardIndianRiverCohort}=await import('./render/indian-river/standard-cohort.ts');
     const route=()=>SITES[activeSite].id===INDIAN_RIVER_ROUTE;
     return prepareStandardIndianRiverCohort({base:worldBase,world,buildings:owner,vegetation,renderer,scene,camera,
      terrainSHA:terrainSha,roadsSHA:road,route,preparing:()=>route()&&ui.mode==='dispatch'},signal);
    });
   }
   ui.setIndianRiverStandard(standardRiverSeat.ready?'ready':standardRiverSeat.unavailable?'stock':'waiting');
  }
  if(courtSeat&&knightDispatch()&&buildings?.knightExteriorReady&&
     roads?.sourceGeometrySha256===MAPPED_PARKING.pinRoadGeometrySha256&&
     buildings.sourceAtlasSha256===MAPPED_PARKING.pinBuildingAtlasSha256&&cover.sourceSha===MAPPED_PARKING.pinCoverSha256){
   const r0=world.rollingCanopyOwner([72650.78,15616.325,72720.976,15699.709]);
   if(r0?.key==='27-14')courtSeat.prepare(async signal=>{
    const {prepareStMarysHardstand}=await import('./render/st-marys-hardstand/local-hardstand.ts');
    return prepareStMarysHardstand(world,scene,renderer,camera,signal,knightDispatch);
   });
  }
  if(knightStandard)ui.setKnightExterior(knightDispatch()?
   (buildings?.knightExteriorReady?'ready':buildings?.knightExteriorUnavailable?'stock':'waiting'):'other');
  if(cavendishSeat)ui.setCavendishWater(cavendishDispatch()?
   (cavendishSeat.ready?'ready':cavendishSeat.unavailable?'stock':'waiting'):'other');
  if(princeLowFieldSeat)ui.setPrinceLowField(princeLowFieldDispatch()?
   (princeLowFieldSeat.ready?'ready':princeLowFieldSeat.unavailable?'stock':'waiting'):'other');
  const retainPointPrim=!dispatch&&!((ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&ui.previous==='dispatch');

  world.trackBordenFrame(f.x,f.z);
  world.prepareAdaptiveTerrain(f.x,f.z,f.y,performance.now());
  // Commit verified near geometry before the fixed-step contact sampler.
  if(princePreview||standardPrince&&(SITES[activeSite].id===PRINCE_LANDSCAPE_ROUTE||world.princeLandscapeReady||!!princeRequest)){
   const route=SITES[activeSite].id===PRINCE_LANDSCAPE_ROUTE,begin=route&&playing;
   if(route&&ui.mode==='dispatch')preparePrinceSource();
   if(!route&&princeRequest){princeRequest.abort();princeRequest=undefined;}
   const retain=route&&(playing||ui.mode==='paused'||ui.mode==='crash'||
    (ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&(ui.previous==='flight'||ui.previous==='paused'||ui.previous==='crash'));
   if(!route||(!retain&&ui.mode!=='dispatch'))world.clearPrinceLandscape();
   if(route&&ui.mode==='dispatch'&&princeSource){
    if(world.princeLandscapeActive)world.clearPrinceLandscape();
    // Preparation already runs the complete exact-owner guard.
    world.preparePrinceLandscape(princeSource);
   }else world.checkPrinceLandscape();
   if(begin&&f!==princeDeparture){
    princeDeparture=f;
    if((princePreview||princeDispatchClearance===f)&&world.princeLandscapeReady&&f.status==='flying'&&f.y-world.groundHeight(f.x,f.z)>=30){
     world.armPrinceLandscape();
     if(!princePreview&&world.princeLandscapeActive)princeMeasuredFlight=f;
    }
    if(princeDispatchClearance===f)princeDispatchClearance=undefined;
   }
   ui.setPrinceLandscapeState(!route?'different':retain?(world.princeLandscapeActive?'playing':'stock'):
     world.princeLandscapeReady?'ready':(standardPrince&&world.princeLandscapeOwnerRejected||princeSourceFinished&&!princeSource)?'unavailable':'pending');
  }
  // Standard measured contact and painted terrain are one frame transaction.
  // Once lost, this departure can only retire to stock or hold until restart.
  if(!dispatch&&princeHeldFlight===f){acc=0;time-=delta;return;}
  const princeBefore=princeMeasuredFlight===f&&!dispatch?{...f}:undefined;
  const princeSweep=princeBefore?new PrinceStandardSweep(princeBefore):undefined;
  const princeFallback=(beforeSolver=false)=>{
   world.clearPrinceLandscape();princeMeasuredFlight=undefined;princeDispatchClearance=undefined;
   if(princeSweep?.canRetire(beforeSolver))return true;
   if(princeBefore)Object.assign(f,princeBefore);
   princeHeldFlight=f;acc=0;time-=delta;
   ui.stop('Measured grassland terrain changed. Return to Dispatch to start a new flight.');
   return false;
  };
  if(princeBefore&&!world.princeLandscapeActive&&!princeFallback(true))return;
  const ridgeRoute=SITES[activeSite].id===KINGS_RIDGE_ROUTE;
  if(ridgePreview||standardRidge&&(ridgeRoute||world.kingsRidgeContactActive)){
   const here=SITES[activeSite].id;
   if(standardRidge&&dispatch&&here===KINGS_RIDGE_ROUTE)prepareStandardRidge();
   const rightFlight=kingsRidgeAirState(here,ui.mode,ui.previous);
   const [a,b,c,d]=KINGS_DRY_CROWN.boundsXZ;
   const distance=Math.hypot(Math.max(0,a-f.x,f.x-c),Math.max(0,b-f.z,f.z-d));
   world.maintainKingsRidge();
   const routeGround=ridgePreview?crownGround:clearedRidgeGround;
   const ready=!!routeGround&&buildings?.kingsRidgeOwnerLive===true;
   if(!rightFlight.retain||!ready||distance>3900)world.clearKingsRidge();
   if(rightFlight.initiate&&ridgeDeparture!==f){
    // One decision per genuine departure. A late or incompatible pack stays
    // stock for the whole flight rather than rising under the aircraft.
    ridgeDeparture=f;world.clearKingsRidge();
    if(routeGround&&ready&&distance<2700&&f.status==='flying'&&f.y-world.groundHeight(f.x,f.z)>=45)
     world.installKingsRidge(routeGround);
   }
   if(here===KINGS_RIDGE_ROUTE||ridgePreview){
    const briefed=!!(ridgePreview?crownGround:standardRidgeGround)&&buildings?.kingsRidgeOwnerLive===true;
    ui.setKingsRidgeState(rightFlight.retain?(world.kingsRidgeContactActive?'playing':'stock'):
     here===KINGS_RIDGE_ROUTE?(briefed?'ready':ridgePreview?(crownGround?'pending':'unavailable'):
      standardRidgeDone&&!standardRidgeGround?'unavailable':'pending'):'different');
   }
  }else if(standardRidge)ui.setKingsRidgeState('different');
  if(cavendishSeat?.cleared){
   const retain=cavendishFrame()&&SITES[activeSite]?.id===CAVENDISH_STANDARD_WATER_ROUTE&&
    (playing||ui.mode==='paused'||ui.mode==='crash'||
     (ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&(ui.previous==='flight'||ui.previous==='paused'||ui.previous==='crash'));
   cavendishSeat.beforeStep(f,retain,playing&&f.status==='flying'&&f.y-world.groundHeight(f.x,f.z)>=40);
  }
  const riverRosterRefreshed=standardRiverSeat?.cleared===true;
  if(riverRosterRefreshed){
   const desired=indianRiverLensFlight(SITES[activeSite].id,ui.mode,ui.previous);
   vegetation.update(f.x,f.z,f.y);
   standardRiverSeat!.beforeStep(f,desired.retain,indianRiverCanCommit(desired.initiate,desired.retain,false,
    f.status,f.y-world.groundHeight(f.x,f.z)));
  }
  if(nearDunes.length&&f.status==='flying')updateNearDunes(f.x,f.z,f.y);
  if(museumAsked){vegetation.update(f.x,f.z,f.y);updateMuseumGround(!dispatch||options.has('qa'));}
  const riverFlight=localRiverLens?indianRiverLensFlight(SITES[activeSite].id,ui.mode,ui.previous):undefined;
  const retainChurch=!!churchCohort&&(!riverFlight||riverFlight.retain);
  const hasRiverGrade=!!riverFlight&&world.groundGradeInstalled(INDIAN_RIVER_GRADE.id);
  const canStageChurch=retainChurch&&(!riverFlight||indianRiverCanCommit(riverFlight.initiate,riverFlight.retain,hasRiverGrade,
   f.status,hasRiverGrade||!riverFlight.initiate?0:f.y-world.groundHeight(f.x,f.z)));
  if(churchCohort&&retainChurch){
   // Finalize the live roster and exact near-grade/shadow/owner transaction
   // before the fixed step. Keep the same roster for this rendered frame.
   vegetation.update(f.x,f.z,f.y);
   const ready=localRiverLens?buildings?.indianRiverLensDrawReady:buildings?.indianRiverPrepared;
   const proposal=canStageChurch&&ready&&churchCohort.art.inRange(camera.position)?
    (localRiverLens?world.stageIndianRiverLens(churchCohort.ground):world.stageStMarysNear(churchCohort.ground)):undefined;
   const matched=localRiverLens?vegetation.checkStMarysLensShadows(scene,churchCohort.shadowAdapter,INDIAN_RIVER_GRADE.id,proposal):
    vegetation.updateStMarysShadows(proposal);
   const committed=localRiverLens?world.setIndianRiverLens(matched):world.setStMarysGround(matched);
   if(!committed&&matched)vegetation.updateStMarysShadows();
   churchCohort.groundSun.live.value=committed?1:0;
   churchCohort.art.setView(camera.position,world,INDIAN_RIVER_GRADE.id,committed);
   buildings?.syncIndianRiver();
   if(localRiverLens&&(!committed||!buildings?.indianRiverActive)){
    world.setIndianRiverLens(false);vegetation.detachStMarysShadows();churchCohort.groundSun.live.value=0;
    churchCohort.art.setView(camera.position,world,INDIAN_RIVER_GRADE.id,false);buildings?.syncIndianRiver();
   }
  }else if(localRiverLens&&churchCohort){
   vegetation.detachStMarysShadows();world.dropIndianRiverLens();churchCohort.groundSun.live.value=0;
   churchCohort.art.setView(camera.position,world,INDIAN_RIVER_GRADE.id,false);buildings?.syncIndianRiver();
  }
  pointPrim?.before(buildings,f,camera.position,playing&&f.status==='flying',retainPointPrim);
  const rusticoRoute=SITES[activeSite].id===RUSTICO_LIGHT_ROUTE;
  if(rusticoRoute&&dispatch&&rusticoNeighbourCover==='cold'){
   rusticoNeighbourCover='checking';
   void verifyDecodedCover(cover).then(hash=>{
    rusticoNeighbourCover=hash===CANOPY_FENCE.pins.coverDecoded?'ready':'held';
   },()=>{rusticoNeighbourCover='held';});
  }
  // Retain a mounted seat on the contact-to-stop frame as well as pause.
  // Crash mode can never initiate a new scenery/ground transaction.
  const retainRustico=retainPointPrim;
  stdRustico?.before(rusticoRoute,retainRustico,playing&&f.status==='flying',dispatch,f,camera.position);
  if(basinBefore&&!checkBasinFrame())return;
  if(playing){
   acc+=delta;let n=0;while(acc>=FIXED_STEP&&n++<12){step(f,u,sceneSurface);princeSweep?.include(f);acc-=FIXED_STEP;}
   if(f.status==='stopped'){
    const note=mainland?.isLand(f.x,f.z)?'Mainland scenery boundary':f.notice;
    if(basinBefore)basinStop=note;else if(fieldBefore)fieldStop=note;else if(woodBefore)woodStop=note;else ui.stop(note);
   }
   const ll=geographic(f.x,f.z),[W,S,E,N]=terrain.spec.bounds;
   if(ll.lon<W-.07||ll.lon>E+.07||ll.lat<S-.04||ll.lat>N+.04){
    f.status='stopped';if(basinBefore)basinStop='Outside the survey area';else ui.stop('Outside the survey area');
   }
  }else acc=0;
  if(hangar9Apron){
   const local=SITES[activeSite].id===HANGAR9_ROUTE&&ui.selected===activeSite;
   if(ui.mode==='dispatch'){
    const compatible=local&&hangar9Apron.canPrepare();
    hangar9Apron.dispatch(compatible);
    ui.setLocalScenery('Hangar 9 apron',!local?'other':!compatible?'stock':hangar9Apron.phase);
   }
  }
  if(ui.mode!==oldMode){snap=true;oldMode=ui.mode;}
  const cinematic=dispatch||((ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&ui.previous==='dispatch');
  const phase=cinematic?(Math.sin(time*.14)*.009):0;
  aircraft.root.position.set(f.x,f.y,f.z);aircraft.root.rotation.set(f.pitch,-f.heading,-f.bank+phase,'YXZ');
  aircraft.setInterior(!cinematic&&view===1);
  if(playing||cinematic)aircraft.setControls(playing?u:{pitch:0,roll:0},delta);
  const propSpeed=f.engineOut?windmillOmegaRadS(f.speed):20+155*f.throttle;
  aircraft.prop.rotation.z+=(ui.mode==='flight'||cinematic)?delta*propSpeed:0;
  aircraft.setProp(propSpeed);
  aircraft.needles[0].rotation.z=-dialAngle(DIALS[0],equivalentAirspeed(f.speed,f.y)*1.94384);
  aircraft.setAltitude(f.y*3.280839895);
  aircraft.needles[2].rotation.z=-dialAngle(DIALS[2],f.throttle*100);
  aircraft.needles[3].rotation.z=-dialAngle(DIALS[3],f.vertical*196.85);
  rE.set(f.pitch,-f.heading,-f.bank+phase,'YXZ');rot.setFromEuler(rE);
  forward.set(Math.sin(f.heading),0,-Math.cos(f.heading));right.set(Math.cos(f.heading),0,Math.sin(f.heading));
  if(cinematic){
   // Dispatch backdrop deliberately offsets the aircraft to the right of the pilot desk.
   eye.copy(aircraft.root.position).addScaledVector(forward,-15).addScaledVector(right,8.8);eye.y+=5.5;
   tgt.copy(aircraft.root.position).addScaledVector(forward,5).addScaledVector(right,-9);tgt.y+=1.3;
   up.copy(cameraUp);
  }else if(view===1){
   eye.set(0,.73,-.36).applyQuaternion(rot).add(aircraft.root.position);
   tgt.set(0,-.02,-50).applyQuaternion(rot).add(eye);up.copy(cameraUp).applyQuaternion(rot);
  }else if(view===3&&options.has('sceneryObserver')){
   const v=observerView(f,camera.aspect);
   eye.set(...v.eye);tgt.set(...v.target);up.copy(cameraUp);
  }else{
   const far=view===2;const distance=(far?37:16.8)*Math.max(1,1.05/camera.aspect);eye.copy(aircraft.root.position).addScaledVector(forward,-distance);eye.y+=far?11:4.2;
   tgt.copy(aircraft.root.position).addScaledVector(forward,far?9:7.8);tgt.y+=far?2.1:1.18+Math.sin(f.pitch)*4.5;
   up.copy(cameraUp);
  }
  eye.y=Math.max(eye.y,world.groundHeight(eye.x,eye.z)+.58);
  if(snap||view===1){camera.position.copy(eye);aim.copy(tgt);}else{
    camera.position.lerp(eye,1-Math.exp(-delta*7));aim.lerp(tgt,1-Math.exp(-delta*10));
  }
  snap=false;camera.up.copy(up);camera.lookAt(aim);camera.updateMatrixWorld();
  groundY.copy(aircraft.root.position);world.update(camera.position,time);
  if(basinBefore&&!checkBasinFrame())return;
  victoria?.update(camera.position,(ui.mode==='flight'||ui.mode==='paused')&&buildings?.victoriaVacancyReady===true);
  wright?.update(camera.position,(ui.mode==='flight'||ui.mode==='paused')&&buildings?.victoriaVacancyReady===true);
  for(const fields of routeFields){
   const selected=SITES[activeSite]?.id===fields.route.id&&ui.mode!=='crash'&&
    !(ui.mode!=='flight'&&ui.mode!=='paused'&&ui.mode!=='dispatch'&&ui.previous==='crash');
   if(selected){
    const p=retainPointPrim?camera.position:groundY;
    fields.update(retainPointPrim,playing&&f.status==='flying',mappedFieldProof,p,
     p.y-terrain.atlasElevation(p.x,p.z),()=>world.mappedFieldGround(fields.materials,fields.route.tile,fields.route.scoped));
   }else fields.leave();
  }
  sourisShoreline?.update(camera.position);world.sourisWaterTie.value=sourisShoreline?.isActive()?1:0;foliage?.update(camera.position,time,ui.mode!=='crash');rustico?.update(camera.position);
  if(rusticoSoil){
   const active=!!rustico?.state.visible&&world.groundGradeInstalled(RUSTICO_GRADE.id);
   world.rusticoSoilStrength.value=Number(active);
   const near=active&&canTuft&&camera.position.y<26&&Math.hypot(camera.position.x-DRY_FRAME.origin[0],camera.position.z-DRY_FRAME.origin[1])<65;
   if(near&&!tuftsJob)tuftsJob=import('./render/dry-coast/tussocks.ts').then(m=>{tuftsModule=m;}).catch(()=>{});
   if(near&&tuftsModule&&!tuftBuild){
    tuftBuild=true;
    try{rusticoTufts=tuftsModule.makeDryTussocks(world,rusticoSoil);if(rusticoTufts)scene.add(rusticoTufts.mesh);}catch{/** Optional near silhouettes may remain absent. */}
   }
   if(rusticoTufts)rusticoTufts.mesh.visible=near;
  }
  northCape?.update(camera.position,time);
  streamedCape?.update(camera.position,time);
  regionalWind?.update(camera.position,time);
  if(basinFootbridge){
   const dx=camera.position.x-basinFootbridge.position.x,dz=camera.position.z-basinFootbridge.position.z;
   // A 10 m boardwalk needs no near-detail draw at the distant headlands.
   basinFootbridge.visible=dx*dx+dz*dz<3000**2;
  }
  if(basinWharf)basinWharf.visible=Math.hypot(camera.position.x-basinWharf.position.x,camera.position.z-basinWharf.position.z)<3100;
  if(basinCannery)basinCannery.visible=Math.hypot(camera.position.x-basinCannery.position.x,camera.position.z-basinCannery.position.z)<4600;
  const eyeAGL=camera.position.y-world.groundHeight(camera.position.x,camera.position.z);
  panmurePasture?.update(camera.position,time,playing&&f.status==='flying',!cinematic,()=>pastureBinding?.ready()?pastureOwner?.():undefined);
  if(nearshoreStandard)world.nearshoreLocalGain.value=nearshoreStandard.update(camera.position,time,playing&&f.status==='flying',!cinematic);
  // The shader's exact edge is 180 m of eye distance. A broad absolute
  // guard never fades an uphill fragment early when hovering over a hollow.
  if(standardMeadow)world.meadowStrength.value=standardMeadow.update(time,!cinematic&&camera.position.y<330,
   ()=>eyeAGL<190&&world.meadowNear(camera.position.x,camera.position.z));
  roads?.update(f.x,f.z,eyeAGL);
  gravelSurface?.update(camera.position,eyeAGL,playing,roads,gravelDrySeat,diagnostic);
  const barnAgl=barnStandard&&(f.x-BARN.gameXZ[0])**2+(f.z-BARN.gameXZ[1])**2<2700**2?
   f.y-world.visualGroundHeight(f.x,f.z):undefined;
  const schoolAgl=schoolFinishRequested&&georgetownSchoolWallNear(f.x,f.z)?f.y-world.groundHeight(f.x,f.z):undefined;
  gablesRoute=gablesStandard&&SITES[activeSite].id==='cavendish-dunelands-low'&&retainPointPrim&&
   camera.position.y<330&&Math.hypot(f.x-GABLES.centroidXZ[0],f.z-GABLES.centroidXZ[1])<1950;
  buildings?.update(f.x,f.z,barnAgl,f.y,schoolAgl);
  pointPrim?.after(f,camera.position,retainPointPrim);
  stdRustico?.after(rusticoRoute,retainRustico,camera.position);
  buildings?.syncStandardRusticoNeighbour(rusticoRoute&&retainRustico,rusticoNeighbourGround);
  if(rusticoNeighbourStandard){
   const show=rusticoRoute&&dispatch&&ui.selected===activeSite;
   if(show){
    const groundReady=rusticoNeighbourCover==='ready'&&rusticoNeighbourGround();
    if(groundReady)buildings?.prepareStandardRusticoNeighbour();
    ui.setRusticoNeighbourRoof(groundReady&&buildings?.standardRusticoNeighbourReady?'ready':
     rusticoNeighbourCover==='held'||buildings?.standardRusticoNeighbourUnavailable?'stock':'waiting');
   }else ui.setRusticoNeighbourRoof('other');
  }
  if(paintGeorgetownSun){
   const hasChurch=!!buildings?.stDavidsActive;
   if(georgetownGroundSun)georgetownGroundSun.live.value=hasChurch?1:0;
   else if(hasChurch&&georgetownSunPending){
    const mask=georgetownSunPending;georgetownSunPending=undefined;
    if(world.mountGeorgetownGroundSun(mask)){
     georgetownGroundSun=mask;mask.live.value=1;
    }else mask.uniforms.churchSunMask.value.dispose();
   }else if(hasChurch&&!georgetownSunFetched){
    georgetownSunFetched=true;
    // This checked 262-byte local asset is optional. Slow compatibility
    // rendering can delay processing its response during Dispatch; give it
    // a bounded budget without holding up an ordinary Begin.
    void loadChurchGroundSun(GEORGETOWN_GROUND_SUN,worldBase,fetch,6000).then(mask=>georgetownSunPending=mask).catch(()=>{});
   }
  }
  if(frontageAllowed&&!frontageProbe&&buildings?.summersideWaterRoofActive&&roads?.sourceGeometrySha256&&
     Math.hypot(f.x-SUMMERSIDE_FRONTAGE_ROOT[0],f.z-SUMMERSIDE_FRONTAGE_ROOT[1])<3100){
   frontageProbe=true;
   void authenticateSummersideFrontage(terrain,cover,terrainSha,roads.sourceGeometrySha256).then(verified=>{
    if(verified)frontageArmed=vegetation.installOpenRoadLane(verified);
   });
  }
  confederationTrail?.update(camera.position.x,camera.position.z,eyeAGL,ui.mode==='flight'||ui.mode==='paused');
  sidewalks?.update(camera.position.x,camera.position.z,eyeAGL);parking?.update(camera.position.x,camera.position.z,eyeAGL);if(!retainChurch&&!museumAsked&&!riverRosterRefreshed)vegetation.update(f.x,f.z,f.y);cruiseCrownPrefetch(f.x,f.z,eyeAGL);vegetation.updateVolume(camera.position.x,camera.position.z,eyeAGL);
  if(dispatch&&dispatchStand&&ui.selected===activeSite){
   dispatchStand.prepare(activeSite,plan=>{
    if(!dispatchForestRaster()||plan!==standRoute(activeSite))return false;
    if(dispatchForestCover==='cold'){
     dispatchForestCover='pending';
     void verifyDecodedCover(cover).then(h=>{dispatchForestCover=h===CANOPY_FENCE.pins.coverDecoded?'good':'bad';},
       ()=>{dispatchForestCover='bad';});
    }
    if(dispatchForestCover==='bad'||forestStream.heightPlanUnavailable(plan.owner,plan.sha256))return false;
    if(dispatchForestCover!=='good')return;
    const view=forestStream.captureHeightPlan(plan.owner,plan.sha256);
    return view?vegetation.prepareDispatchStand(view,f.x,f.z,plan):undefined;
   });
   const state=dispatchStand.state;
   ui.setDispatchWoodland(state==='active'?'other':state);
  }else if(dispatchStand)ui.setDispatchWoodland('other');
  if(museumShadow?.live&&(!buildings?.beaconsfieldPreviewActive||!world.groundGradeInstalled(BEACON_GRADE.id))){museumShadow.clear(vegetation.beaconsfieldShadowRoster());world.setBeaconsfieldGround(false);}
  victoriaCrown?.update(camera.position,!!victoria?.object?.parent);
  if(rollingModule)vegetation.updateRollingShadows(camera.position.x,camera.position.z,eyeAGL);
  if(miscoucheRequest){
   const d2=(camera.position.x-MISCOUCHE_OWNER[0])**2+(camera.position.z-MISCOUCHE_OWNER[1])**2;
   const nearby=Number.isFinite(camera.position.y)&&camera.position.y<(chooseMiscoucheStandard?342:970)&&d2<1100**2;
   const standReady=nearby&&miscoucheInfrastructure&&forestStream.hasHeightPlan('7-12',MISCOUCHE_EFI)&&
    roads?.sourceGeometrySha256==='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1'&&
    buildings?.sourceAtlasSha256==='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557';
   const canStart=!chooseMiscoucheStandard||playing&&f.status==='flying';
   if(standReady&&canStart&&miscoucheProof==='cold'){
    miscoucheProof='waiting';
    void verifyDecodedCover(cover).then(pin=>{
     miscoucheProof=pin===CANOPY_FENCE.pins.coverDecoded?'verified':'stock';
    }).catch(()=>{miscoucheProof='stock';});
   }
   if(standReady&&canStart&&miscoucheProof==='verified'&&!miscoucheJob){
    miscoucheJob=true;
    void import('./render/miscouche-fill.ts').then(module=>{miscoucheDef=module;}).catch(()=>{});
   }
   if(standReady&&canStart&&miscoucheDef&&!miscoucheArt&&!miscoucheRejected){
    try{
     miscoucheArt=miscoucheDef.createMiscoucheFill(scene,vegetation.crownFillMaterial(),(x,z)=>
      cover.distance(terrain,x,z)>=125&&world.surface(x,z).land?world.visualGroundHeight(x,z):undefined,chooseMiscoucheStandard);
    }catch{/** The isolated optional art may remain absent. */}
    if(!miscoucheArt)miscoucheRejected=true;
   }
   if(!nearby&&miscoucheArt){miscoucheArt.dispose();miscoucheArt=undefined;}
   miscoucheArt?.update(camera.position,!!standReady&&(!chooseMiscoucheStandard||!cinematic)&&d2<740**2&&vegetation.miscoucheFillRoster(),world.visualGroundEpoch,performance.now());
  }
  if(regionalCanopy){
   const lowScope=regionalCanopy.interested(f,camera.position);
   regionalCanopy.update(f,camera.position,lowScope?f.y-world.groundHeight(f.x,f.z):Infinity,
    eyeAGL,playing&&f.status==='flying',!cinematic,now);
  }
  duneSand?.update(camera.position.x,camera.position.z,eyeAGL);
  grassCoast?.update(camera.position.x,camera.position.y,camera.position.z);
  basinSandStandard?.update(camera.position.x,camera.position.y,camera.position.z);
  // If camera/LOD/owner changes away after the step, the craft is outside
  // the patch already. Clear the remaining draw lease before rendering.
  if(churchCohort&&(!churchCohort.art.inRange(camera.position)||
    !(localRiverLens?buildings?.indianRiverLensDrawReady&&buildings.indianRiverActive:buildings?.indianRiverPrepared)||
    !world.groundGradeInstalled(INDIAN_RIVER_GRADE.id))){
   if(localRiverLens){world.setIndianRiverLens(false);vegetation.detachStMarysShadows();}
   else {world.setStMarysGround(false);vegetation.updateStMarysShadows();}
   churchCohort.groundSun.live.value=0;
   churchCohort.art.setView(camera.position,world,INDIAN_RIVER_GRADE.id,false);buildings?.syncIndianRiver();
  }

  ui.update(f,world.groundHeight(f.x,f.z)-.12);audio.update(f.throttle,f.speed,playing&&!f.engineOut);
  if(world.buildingShadows){
   world.buildingShadows.render(camera.position,world.groundHeight(camera.position.x,camera.position.z),
    buildings?liveCasters:undefined);
  }
  churchCohort?.art.updateDetail(camera,renderer.getDrawingBufferSize(drawingBuffer).y);
  standardRiverSeat?.activeCohort?.updateDetail(renderer.getDrawingBufferSize(drawingBuffer).y);
  basilicaSun?.update(camera.position,delta);
  if(standardLakeSeat&&dispatch&&SITES[activeSite].id===DALVAY_STANDARD_ROUTE){
   // Let the ordinary airborne view settle before timing a local shader
   // packet. Begin stays available throughout the cold atlas build.
   const buildingsSettled=buildings?.diagnostics();
   if(buildingsSettled&&buildingsSettled.ready>0&&buildingsSettled.loading===0&&buildingsSettled.pending===0&&
      world.detailState().loading===0&&lakeFrame()&&world.dalvayWaterReceivers(true))standardLakeSeat.prepare(async signal=>{
    const permit=()=>!signal.aborted&&ui.mode==='dispatch'&&ui.selected===activeSite&&SITES[activeSite].id===DALVAY_STANDARD_ROUTE&&lakeFrame();
    if(!permit()||await verifyDecodedCover(cover)!==CANOPY_FENCE.pins.coverDecoded||!permit())return;
    const m=await import('./render/dalvay-lake-optics.ts');if(!permit())return;
    const data=await m.loadDalvayOptics(worldBase,(url,init)=>fetch(url,{...init,signal}));
    if(!data||!permit())return;
    return m.prepareStandardDalvayOptics(data,()=>lakeFrame()?world.dalvayWaterReceivers(true):undefined,
     olearyLinkPrograms(renderer,camera,scene,2,false,4600),signal,sort=>renderer.setOpaqueSort(sort));
   });
   ui.setDalvayWater(standardLakeSeat.ready?'ready':standardLakeSeat.unavailable?'stock':'waiting');
  }
  if(quaySeat&&quayDispatch()&&mainland&&roads&&quartermasterDocks?.spines===3&&
     quartermasterDocks.fingers===30&&quartermasterDocks.triangles===540){
   const q=buildings?.diagnostics();
   if(q&&q.ready>0&&!q.loading&&!q.pending&&!q.failed&&world.detailState().loading===0&&
      cavendishFrame()&&world.quartermasterQuayOwners())quaySeat.prepare(async signal=>{
    const candidate=await prepareQuartermasterQuay({renderer,scene,camera,cover,
     receive:()=>world.quartermasterQuayOwners(),link:olearyLinkPrograms(renderer,camera,scene,1,false,4500)},signal);
    if(candidate&&!signal.aborted&&quayDispatch())quayCandidate=candidate;
    return candidate;
   });
  }
  if(princeLowFieldSeat&&princeLowFieldDispatch()){
   const baseline=buildings?.diagnostics();
   // Never let the first cold atlas render spend the Dispatch budget.
   if(baseline&&baseline.ready>0&&!baseline.loading&&!baseline.pending&&world.detailState().loading===0&&
      cavendishFrame()&&princeLowFieldRange()&&princeLowFieldOwner())princeLowFieldSeat.prepare(async signal=>{
    const preparing=()=>!signal.aborted&&princeLowFieldDispatch()&&princeLowFieldRange();
    if(!preparing()||!await mappedFieldProof()||!preparing())return;
    const {preparePrinceLowField}=await import('./render/prince-low-standard-field.ts');
    if(!preparing())return;
    return preparePrinceLowField({base:worldBase,renderer,scene,camera,owner:princeLowFieldOwner,preparing},signal);
   });
  }
  if(cavendishSeat&&cavendishDispatch()){
   // Dispatch is playable before the ordinary stock streams finish. Start the
   // bounded source/shader preflight after they settle, not during cold atlas
   // compilation when timer callbacks can outlive the same frame's proof.
   const baseline=buildings?.diagnostics();
   if(baseline&&baseline.ready>0&&!baseline.loading&&!baseline.pending&&world.detailState().loading===0&&
      cavendishFrame()&&world.cavendishWaterReceiverReady)cavendishSeat.prepare(async signal=>{
    const permitted=()=>!signal.aborted&&cavendishFrame()&&SITES[activeSite]?.id===CAVENDISH_STANDARD_WATER_ROUTE;
    if(!cavendishDispatch()||!permitted()||await verifyDecodedCover(cover)!==CANOPY_FENCE.pins.coverDecoded||
       !cavendishDispatch()||!permitted())return;
    const pond=await loadCavendishWaterCore(DUNELANDS,worldBase,(url,init)=>{
     const s=init?.signal;return fetch(url,{...init,signal:s?AbortSignal.any([signal,s]):signal});
    },2400);
    if(!pond||!cavendishDispatch()||!permitted())return;
    return world.prepareCavendishWater(pond,camera,olearyLinkPrograms(renderer,camera,scene,3,false,5300),signal,permitted);
   });
  }

  if(dalvayAllowed){
   const p=camera.position,near=Math.hypot(p.x-9914.042434018622,p.z-9677.795112696944)<3400&&p.y<1350;
   const eligible=near&&!scene.overrideMaterial&&!renderer.getRenderTarget()&&!renderer.getContext().isContextLost()&&!renderer.xr.isPresenting;
   if(eligible&&!dalvayRequested&&world.dalvayWaterReceivers()){
    dalvayRequested=true;dalvayOpticsAdmission='cover';
    void (async()=>{if(await verifyDecodedCover(cover)!==CANOPY_FENCE.pins.coverDecoded){dalvayOpticsAdmission='unavailable';return;}
     dalvayOpticsAdmission='module';const m=await import('./render/dalvay-lake-optics.ts');
     dalvayOpticsAdmission='asset';const body=await m.loadDalvayOptics(worldBase);
     if(!body){dalvayOpticsAdmission='unavailable';return;}
     dalvayVisual=new m.DalvayLakeOptics(body);dalvayOpticsAdmission='ready';
    })().catch(()=>{dalvayOpticsAdmission='unavailable';});
   }
   if(eligible||dalvayVisual?.active)dalvayVisual?.update(()=>eligible?world.dalvayWaterReceivers():undefined);
  }
  if(daltonSite&&buildings?.daltonCampusRoofState==='active'){
   buildings.checkDaltonCampusFrame(SITES[activeSite]===DALTON_CAMPUS_ROUTE&&
    (playing||ui.mode==='paused')&&f.status==='flying'&&daltonRaster());
  }
  buildings?.syncTerminalWall();
  if(world.kingsRidgeContactActive&&buildings?.kingsRidgeOwnerLive!==true)world.clearKingsRidge();
  if(aircraftDepth)world.prepareAircraftRunwayCast(aircraft.root.position,camera,
   SITES[activeSite].id==='cysu'&&(ui.mode==='flight'||ui.mode==='paused'||((ui.previous==='flight'||ui.previous==='paused')&&
    (ui.mode==='map'||ui.mode==='help'||ui.mode==='credits'))));
  if(dispatch&&capeLightDispatch()){
   requestCapeLight();requestVisitor();
   capeLightPreview?.dispatch(true,capeLightSupported());
   const phase=capeLightPreview?.phase;
   ui.setLocalScenery(NORTH_CAPE_LIGHT_LABEL,phase==='ready'?'ready':
    !lightOption.visible||capeLightUnavailable||phase==='held'||!capeLightRaster()?'stock':'waiting',false,
    !capeVisitorOption.requested?'':visitorPhase==='ready'&&visitorReady()?'Visitor centre roof finish ready.':
     !visitorPixels()||visitorPhase==='held'?'The visitor centre will keep its original roof finish.':'Checking the visitor centre roof finish.');
   capeLightLabel=true;
  }else if(!dispatch&&capeLightPreview){
   const retained=playing||ui.mode==='paused'||((ui.mode==='map'||ui.mode==='help'||ui.mode==='credits')&&
    (ui.previous==='flight'||ui.previous==='paused'));
   const wantsCapeDraw=retained&&capeLightRoute(activeSite)&&ui.selected===activeSite&&f.status==='flying';
   capeLightPreview.update(wantsCapeDraw,wantsCapeDraw&&capeLightPreview.phase==='active'&&capeLightSupported());
   if(visitorPhase==='active'&&(!wantsCapeDraw||capeLightPreview.phase!=='active'||!capeLightSupported()||!visitorReady()))
    resetVisitor(true);
  }
  if(dispatch&&side4&&SITES[activeSite]?.id===SOURIS_SIDE4_ROUTE&&ui.selected===activeSite){
   const compatible=side4Raster();warmSide4(compatible);
   const live=compatible&&side4.phase==='ready'&&side4Offer?.still()===true&&side4Peer()&&side4Art?.ready();
   const state=live?'ready':!compatible||side4.phase==='stock'||side4.phase==='ready'?'stock':'waiting';
   ui.setLocalScenery(side4Label,state,false,state==='ready'?'Souris harbour façade ready for this flight.':
    state==='stock'?'This flight will use the original Souris harbour scenery.':
    'Preparing the Souris harbour façade. You can begin now with the original scenery.','replace');
   side4LabelDisplayed=true;
  }else if(side4LabelDisplayed){
   ui.setLocalScenery(side4Label,'other');side4LabelDisplayed=false;
  }
  if(civicSite)buildings?.clearMontagueCivicPaint();
  if(basinBefore&&!checkBasinFrame())return;
  if(basinStop)ui.stop(basinStop);
  const endRidge=world.beginKingsRidgeDraw(camera);
  const activeRiver=standardRiverSeat?.activeCohort;
  const activeDunelands=cavendishSeat?.activeCohort;
  let dunesDrawn=false;
  let endDunelands:undefined|(()=>void),endPrinceField:undefined|(()=>void);
  const quayDraws=quayCandidate?.draws??0;
  let endRiver:undefined|(()=>void),endPrince:undefined|(()=>void),endCapeSky:undefined|(()=>void),
      endLake:undefined|(()=>void),endRim:undefined|(()=>void),endBorden:undefined|(()=>void);
  try{
   endDunelands=activeDunelands?.beginDraw();
   if(activeDunelands&&!endDunelands)cavendishSeat?.closeFlight();
   endRiver=activeRiver?.beginDraw();
   if(activeRiver&&!endRiver)standardRiverSeat?.closeFlight();
   endPrince=world.beginPrinceLandscapeDraw();
   if(princeBefore&&princeMeasuredFlight===f&&!endPrince&&!princeFallback())return;
   if(reviewCapeSky||standardCapeSky&&capeTryonSkySeatStandardDraw(SITES[activeSite].id,view,ui.mode))
    endCapeSky=world.capeTryonSkySeat?.begin(camera);
   else world.capeTryonSkySeat?.releaseView();

   if(standardLakeSeat)endLake=standardLakeSeat.beginDraw(f,dalvayDefaultFlight(SITES[activeSite].id,ui.mode,ui.previous)&&lakeFrame());
   if(datedStandReview){
   let end:undefined|(()=>void);
   try{end=datedStandReview.beforeFrame({site:SITES[activeSite].id,mode:ui.mode,view,now});}
   catch{datedStandReview.dispose();}
   try{endRim=world.beginRegularNorthRimDraw(camera);endBorden=world.beginBordenShoreArc(camera);submitWorld();}
   finally{endBorden?.();endBorden=undefined;endRim?.();endRim=undefined;end?.();}
  }else{
   endRim=world.beginRegularNorthRimDraw(camera);endBorden=world.beginBordenShoreArc(camera);
   const route=SITES[activeSite].id;
   const finishFields=route===KINGS_DUNES_MAPPED_PASS.id?
    dunesFields?.beginScopedDraw(()=>lakeFrame()?world.mappedFieldGround(dunesFields.materials,dunesFields.route.tile,true):undefined):undefined;
   dunesDrawn=!!finishFields;
   try{
    if(princeLowFieldSeat)endPrinceField=princeLowFieldSeat.beginDraw(f,route===PRINCE_LOW_FIELD_ROUTE&&
     retainPointPrim&&f.status==='flying'&&princeLowFieldRange());
    let endQuay:undefined|(()=>void);
    if(quaySeat&&quayAdmitted){
     const use=route===QUAY_ROUTE&&view===0&&f.status==='flying'&&(playing||ui.mode==='paused')&&cavendishFrame();
     if(!use){quaySeat.closeFlight();quayAdmitted=false;}
     else if(camera.position.y<275&&Math.hypot(camera.position.x-5950,camera.position.z-29811)<675){
      endQuay=quaySeat.beginDraw(f,true);
      if(!endQuay)quayAdmitted=false;
     }
    }
    try{
     eastWallPreview?.frame(route,playing&&view===0&&f.status==='flying'&&camera.fov===53&&camera.zoom===1,eastWallRenderer());
     const eastVisible=eastWallPreview?.owner;
     eastWallDrawn=false;
     try{
      if(eastVisible&&buildings)eastWallDrawn=buildings.drawEastVillageLocal(renderer,camera,eastVisible,drawWorld);
      else if(eastRim)eastRim.draw(eastRimFrame(),drawWorld);
      else if(hangar9Apron)hangar9Apron.render(route===HANGAR9_ROUTE&&view===0&&f.status!=='stopped'&&(ui.mode==='flight'||ui.mode==='paused')&&
       !!buildings?.princeSurveyRoofActive&&!!buildings.princeRoofContactActive,drawWorld);
      else{
       const wood=woodSkyAddon;
       const endWood=wood&&route===WOOD_ISLANDS_HARBOUR_DEPARTURE.id&&view===0&&
        (playing||ui.mode==='paused')&&f.status==='flying'?world.beginWoodSkyUnderlay(wood.runtime,renderer,camera,
         (row,c,ap)=>vegetation.woodShadowDisjoint(row,c,ap,wood.bounds)):undefined;
       // The original Borden and Wood water closures retain exclusive ownership.
       let endBridgeSun:undefined|(()=>void);
       try{
        if(view===0&&(playing||ui.mode==='paused')&&f.status==='flying')
         endBridgeSun=world.beginBridgeSun(camera,!!endBorden||!!endWood||!!endRim||!!endLake||!!endCapeSky||!!endRiver||!!endPrince||!!endDunelands||!!endRidge||!!endPrinceField||!!endQuay||!!finishFields);
        if(civicFrontPreview&&route===SOURIS_CIVIC_ROUTE){
         const frame={site:route,mode:ui.mode,view,altitudeM:f.y-world.groundHeight(f.x,f.z),state:f.status};
         if(ui.mode==='dispatch'){
          if(buildings?.sourisCivicFrontPresent())civicFrontPreview.prime(frame);
         }
         let painted=false;
         if(ui.mode==='dispatch'){
          civicFrontPreview.board(drawWorld);
          ui.setLocalScenery('Town Hall frontage',civicFrontPreview.phase==='ready'?'ready':civicFrontPreview.phase==='stock'?'stock':'waiting',
           false,'Lower street-facing details only. The original roof and sidewalks are unchanged.');
         }
         else if(sourisCivicOpted)painted=civicFrontPreview.draw(frame,drawWorld);
         else drawWorld();
         if(diagnostic){
          const p=projectSite(SITES[activeSite].lon,SITES[activeSite].lat);
          if(ui.mode==='dispatch'){sourisCivicHistory.length=0;}
          else if(f.time>(sourisCivicHistory.at(-1)?.time??-1)){
           sourisCivicHistory.push({time:f.time,d:Math.hypot(f.x-p.x,f.z-p.z),painted,mode:ui.mode,view,native:civicFrontPreview.nativeLegend()});
           if(sourisCivicHistory.length>32)sourisCivicHistory.shift();
          }
          Object.assign(window,{islandAirSourisCivicFront:{phase:civicFrontPreview.phase,painted,site:route,history:sourisCivicHistory,native:civicFrontPreview.nativeLegend()}});
         }
        }else {
         if(civicFrontPreview&&civicFrontPreview.phase!=='idle')civicFrontPreview.close();
         drawWorld();
        }
       }finally{try{endBridgeSun?.();}finally{endWood?.();}}
      }
     }finally{eastWallGain.value=0;}
    }finally{endQuay?.();}
   }finally{try{endPrinceField?.();}finally{finishFields?.();}}
  }
  }finally{
   try{endBorden?.();}finally{
    try{endRim?.();}finally{
     try{endLake?.();}finally{
      try{endCapeSky?.();}finally{
       try{endPrince?.();}finally{
        try{endRiver?.();}finally{try{endDunelands?.();}finally{endRidge?.();}}
       }
      }
     }
    }
   }
  }
  // Do not consume a promise surfacing between a click and a later frame: require one completed ready Dispatch paint.
  shoulderReadyDisplayed=!!(dispatch&&fieldRoute&&kingsShoulder?.stage==='ready'&&ui.isLocalSceneryReady('Surveyed Kings field shoulder'));
  princeReadyDisplayed=!!(dispatch&&standardPrince&&SITES[activeSite].id===PRINCE_LANDSCAPE_ROUTE&&world.princeLandscapeReady&&ui.isPrinceLandscapeReady());
  if(seacowClay&&diagnostic)Object.assign(window,{islandAirSeacowClay:seacowClay.state});
  if(forestPreview&&diagnostic)Object.assign(window,{islandAirGeorgetownWoodland:forestPreview.state});
  if(diagnostic&&woodDry)Object.assign(window,{islandAirWoodDry:{stage:woodDry.dispatchState,
   mode:woodMode,measured:woodDry.usesMeasured,denied:woodDenied}});
  capeLightReadyDisplayed=!!(dispatch&&capeLightDispatch()&&capeLightPreview?.phase==='ready'&&
   ui.isLocalSceneryReady(NORTH_CAPE_LIGHT_LABEL));
  visitorShown=capeLightReadyDisplayed&&visitorPhase==='ready'&&visitorReady();
  if(diagnostic&&capeVisitorOption.requested)Object.assign(window,{islandAirNorthCapeVisitorSteel:{
   phase:visitorPhase,profile:visitorSteel?.profile??null,shown:visitorShown,draw:visitorDraw??null}});
  if(diagnostic&&capeLightRoute(activeSite))Object.assign(window,{islandAirNorthCapeLightPreview:{
   ...(capeLightPreview?.state??{phase:!dispatch||!lightOption.visible||capeLightUnavailable?'held':'waiting',mounted:false,solidDraws:0,paneDraws:0}),
   authorityReady:lightOption.visible&&capeLightSupported()}});

  if(world.tryonRockState==='pending'&&roads&&buildings&&mainland&&world.detailState().loading===0)
   void world.prepareTryonRock(camera);
  if(world.capeWetState==='pending')void world.prepareCapeWet(camera);
  if(daltonSite){
   const local=dispatch&&ui.selected===activeSite&&SITES[activeSite]===DALTON_CAMPUS_ROUTE;
   if(local){
    const state=daltonBuildingFailed?'stock':buildings?.daltonCampusRoofState;
    const raster=daltonRaster();
    daltonReadyPainted=!!(raster&&state==='ready'&&
     buildings?.daltonCampusStockPaint(renderer.renderLists.get(scene,0).opaque));
    ui.setLocalScenery(DALTON_CAMPUS_LABEL,daltonReadyPainted?'ready':raster&&state!=='stock'?'waiting':'stock');
    daltonLabel=true;
   }else{
    daltonReadyPainted=false;
    daltonLabel=false;
   }
   if(diagnostic)Object.assign(window,{islandAirDaltonRoof:{
    route:SITES[activeSite].id,phase:daltonRetired||daltonBuildingFailed?'stock':
     buildings?.daltonCampusRoofState??'waiting',readyPainted:daltonReadyPainted,retired:daltonRetired}});
  }
  if(civicSite){
   const local=dispatch&&ui.selected===activeSite&&SITES[activeSite]===MONTAGUE_CIVIC_SITE;
   const raster=local&&civicRaster()&&civicAtOwnSpawn();
   civicReady=!!(raster&&buildings?.montagueCivicPainted);
   if(local){
    const state=civicReady?'ready':civicFailed||!raster?'stock':'waiting';
    ui.setLocalScenery(MONTAGUE_CIVIC_LABEL,state,false,civicReady?'Former Town Hall scenery: Ready.':
     state==='stock'?'The close pass is unavailable in this view. Begin will use Montague River.':
     'Checking the former Town Hall scenery. Wait for Ready; beginning now will use Montague River.','replace');civicLabel=true;
   }else if(civicLabel){ui.setLocalScenery(MONTAGUE_CIVIC_LABEL,'other');civicLabel=false;}
   if(diagnostic)Object.assign(window,{islandAirMontagueCivic:{ready:civicReady,
    ownerPainted:buildings?.montagueCivicPainted===true,site:SITES[activeSite].id}});
  }else if(civicAsked&&dispatch&&SITES[ui.selected]?.id==='montague'){
   ui.setLocalScenery(MONTAGUE_CIVIC_LABEL,'stock',false,'The close pass could not be verified. Begin uses the original Montague River departure.','replace');civicLabel=true;
  }
  if(basinCoastOption.requested&&dispatch&&SITES[ui.selected]?.id===BASIN_CANNERY_ROUTE){
   basinCoastReadyDisplayed=!!basinCoast&&world.basinStandardCoastLOD===112;
   ui.setLocalScenery(basinCoastLabel,basinCoastReadyDisplayed?'ready':basinCoast?'waiting':'stock',true);
  }
  if(basinCoastOption.selected)writeBasinStatus(basinCoast?'ready':'stock');
  if(diagnostic){
   if(eastRimAsked)Object.assign(window,{islandAirEastPointRimPreview:eastRim?.state??{
    phase:eastRimUnavailable||eastRimEarly?'held':'waiting',submitted:false,
    reason:eastRimUnavailable?'original rim source unavailable':eastRimEarly?'Begin before optional module':'',
   }});
   if(basinFinishAsked)Object.assign(window,{islandAirBasinCanneryFinish:basinFinish?.state??{
    phase:basinFinishUnavailable||basinFinishEarly?'held':'waiting',submitted:0,
    reason:basinFinishUnavailable?'original inlet source unavailable':basinFinishEarly?'Begin before module was ready':'',
   }});
   if(railShingleAsked)Object.assign(window,{islandAirRailShinglePreview:railShingle?.state??{
    phase:railUnavailable||railEarly?'held':'waiting',submitted:0,
    reason:railUnavailable?'ordinary renderer unavailable':railEarly?'Begin before optional module':'',
   }});
   const riverReceiver=endRiver?activeRiver?.shadowInfo():undefined;
   Object.assign(window,{islandAirKingsDunesFieldState:dunesFields&&{...dunesFields.state,drawn:dunesDrawn}});
   if(datedStandReview&&new URLSearchParams(standardSearch).has('diagnostics'))
    Object.assign(window,{islandAirNorthCapeStandReview:datedStandReview.status});
   if(kingsFields)Object.assign(window,{islandAirKingsFields:{state:kingsFields.state,gain:kingsFields.gain}});
   if(queensFields)Object.assign(window,{islandAirQueensFields:{state:queensFields.state,gain:queensFields.gain}});
   if(princeFields)Object.assign(window,{islandAirPrinceFields:{state:princeFields.state,gain:princeFields.gain}});
   Object.assign(window,{islandAirDiagnostics:{spinnakersStreetGrade:spinnakersStreet?.state??'stock',woodShoreJoin:world.woodSeamState,eastPointWallAvailable:eastWallPreview?.available??false,eastPointWallSubmitted:eastWallDrawn,eastPointWalls:eastWallPreview?{phase:eastWallPreview.phase,gain:eastWallDrawn?1:0}:null,seawardRoof:seawardRoof?.state??{phase:'inactive',submitted:false},regularNorthRim:world.regularNorthRimState,west2Rim:world.west2RimState,south21Rim:world.south21RimState,foundersWestWall:buildings?.foundersWestActive??false,georgetownSchoolWallStage:buildings?.georgetownSchoolWallStage,georgetownSchoolWalls:buildings?.georgetownSchoolWallsActive??false,olearyWarehouse150:buildings?.olearyWarehouseActive?'authored':'stock',olearyIndustrial192:buildings?.standardIndustrialDrawn||buildings?.olearyIndustrialActive?'authored':'stock',olearyIndustrialStandard:standardIndustrial,olearyIndustrialReady:buildings?.standardIndustrialReady??false,olearyExterior:buildings?.olearyExteriorActive||buildings?.standardOlearyStationDrawn?'authored':'stock',olearyStationReady:buildings?.standardOlearyStationReady??false,olearyStationUnavailable:buildings?.standardOlearyStationUnavailable??false,dalvayExterior:buildings?.dalvayExteriorActive?'authored':'stock',dalvayGlazing:buildings?.dalvayExteriorActive&&dalvayGlazingActive?'reflected':'stock',dalvayWaterOptics:endLake?{active:true,visualOnly:true,receivers:['17-12','17-13']}:dalvayVisual?.state??null,dalvayWaterAdmission:dalvayOpticsAdmission,dalvayWaterStandard:standardLake,dalvayWaterReady:standardLakeSeat?.ready??false,standardKnight:knightStandard,standardKnightReady:buildings?.knightExteriorReady??false,standardKnightUnavailable:knightDispatch()&&buildings?.knightExteriorUnavailable===true,sourisKnightExterior:buildings?.knightExteriorActive?'authored':'stock',seacowExterior:buildings?.seacowExteriorActive?'authored':'stock',basilicaSun:basilicaSun?.state??null,basilicaExterior,regionalWind:regionalWind?.diagnostics()??null,sourisShoreline:sourisShoreline?.state??null,panmurePasture:panmurePasture?.state??null,standardMeadow:standardMeadow?.state??null,regionalCanopy:regionalCanopy?.state??null,pointPrim:pointPrim?.state??null,hogPhoto:world.hogPhoto?.opacity.value===1,hogWestAerial:world.westDuneOptics?.gain.value===1,duneSand:duneSand?.note()??null,grassCoast:grassCoast?.diagnostics()??null,basinSandStandard:basinSandStandard?.state??null,indianRiver:buildings?.indianRiverActive??false,indianRiverLocalLens:localRiverLens,indianRiverStandard:standardRiver,indianRiverStandardReady:standardRiverSeat?.ready??false,kingsRidgePreview:ridgePreview,kingsRidgeStandard:standardRidge,kingsRidgeAuthority:!!(ridgePreview?crownGround:standardRidgeGround)&&buildings?.kingsRidgeOwnerLive===true,kingsRidgeContact:world.kingsRidgeContactActive,princeLandscape:world.princeLandscapeActive,princeLandscapeReady:world.princeLandscapeReady,indianRiverSun:churchCohort?.groundSun.live.value===1||!!endRiver,indianRiverDetail:churchCohort?.art.detail??standardRiverSeat?.activeCohort?.detail()??null,indianRiverPrepared:buildings?.indianRiverPrepared??false,indianRiverShadowReceivers:endRiver?4:vegetation.stMarysShadowReceivers,indianRiverShadowTriangles:riverReceiver?.triangles??vegetation.stMarysShadowTriangles,indianRiverReceiverState:riverReceiver??null,provinceGrass:grass?.stream.state??null,provinceFields:fieldStudy?.stream.state??null,cropRowsReview:!!world.fieldPilot,beaconsfieldReview:buildings?.beaconsfieldPreviewActive??false,beaconsfieldGrade:!!museumShadow?.live,beaconsfieldGradeShadows:museumShadow?.count??0,beaconsfieldGradeShadowTriangles:museumShadow?.triangles??0,greenGablesReview:buildings?.greenGablesPreviewActive??false,greenGablesBarnReview:buildings?.greenGablesBarnPreviewActive??false,summersideStation:buildings?.summersideStationActive??false,stDavids:buildings?.stDavidsActive??false,stDavidsGroundSun:georgetownGroundSun?.live.value===1,site:SITES[activeSite].id,mode:ui.mode,camera:names[view],x:f.x,z:f.z,altitude:f.y,heading:f.heading,bank:f.bank,speed:f.speed,throttle:f.throttle,engineOut:f.engineOut,
    summersideTerminalWallPreview:buildings?.terminalWallActive??false,summersideTerminalWallDrawn:buildings?.terminalWallDrawn??false,
    newGlasgowRoofTone:buildings?.newGlasgowRoofToneActive??false,
    legacyShore:world.legacyShoreState,openCoast:world.openCoastState,panmureCoast:world.panmureCoastState,tryonCoast:world.tryonCoastState,tryonRockPreview:world.tryonRockActive,tryonRockState:world.tryonRockState,capeWetState:world.capeWetState,...(world.capeTryonSkySeat?{capeTryonSkySeat:world.capeTryonSkySeat.state}:{}),shoreFoamDetail:standardBreakers,openRipples,hangar9ApronPhase:hangar9Apron?.phase??null,hangar9ApronDrawn:hangar9Apron?.active??false,princeRoofContact:buildings?.princeRoofContactActive??false,princeSurveyRoof:buildings?.princeSurveyRoofActive??false,townWallStudy:buildings?.townWallReview??false,townWallProfile:buildings?.townWallProfile??null,nearshoreStandard:nearshoreStandard?.state??null,nearshoreFoamStudy:world.nearshoreFoamArmed&&world.nearshoreFoamMode.value>=1.5&&world.nearshoreLocalGain.value>0,canopyLight:directionalCanopy,northCape:(northCape??streamedCape?.art)?.counts??null,adaptiveTerrain:world.adaptiveState,forestFloor:world.floorState,dispatchStandHeight:dispatchStand?{state:dispatchStand.state,adjusted:vegetation.dispatchStandAdjusted}:null,buildingShadows:world.buildingShadows?.state??null,hedgerows:{...hedgeStream.state,visible:vegetation.hedgeCount},woodlandStream:forestStream.state,miscoucheFill:miscoucheArt?.mesh.visible?miscoucheArt.total:0,miscoucheFillGain:miscoucheArt?.gain??0,woodlandVolume:vegetation.volumeCount,woodlandCull:vegetation.woodlandCull,woodlandBark:barkLoader?vegetation.woodlandBark:null,woodlandCrown:crownStream?{...crownStream.state,rosterEligible:vegetation.crownBaseCount}:null,woodlandGroundedShadows:vegetation.groundedShadowCount,rollingForestShadows:vegetation.rollingShadowState,rollingForestPreflight:rollingPreflight,woodlandHeights:forestHeights?.ids??[],mappedLaneCanopy:tryMappedLaneCanopy?vegetation.openRoadLaneState:null,summersideOpenGround:frontageArmed?vegetation.openRoadLaneState:null,aerialPerspective:daylight?.armed&&daylight.gain.value>0,orthophotoSeams:ortho?.diagnostics(),marsh:marsh?.diagnostics(),marshFoliage:foliage?.diagnostics(),rudderAngle:aircraft.rudderAngle(),altitudeAngles:aircraft.altitudeAngles(),controlAngles:aircraft.controlAngles(),inlandSurveys:terrain.inlandGrids.map(g=>g.spec.id),coastalSurveys:terrain.coastalSurveys,coastalRefinements:terrain.coastalRefinements,coastalBenches:world.coastalBenches,shelteredWater:world.shelteredWater,bowleyPond:world.bowleyPond,cavendishWaterCore:world.hasFreshwaterSource(DUNELANDS.id)?DUNELANDS.id:null,standardCavendishWater:standardDunelands,standardCavendishReady:cavendishSeat?.ready??false,standardCavendishUnavailable:cavendishSeat?.unavailable??false,
    ...(quaySeat?{quartermasterQuay:{ready:quaySeat.ready,unavailable:quaySeat.unavailable,
     admitted:quayAdmitted,submitted:(quayCandidate?.draws??0)>quayDraws}}:{}),
    standardPrinceLowField:!!princeLowFieldSeat,standardPrinceLowFieldReady:princeLowFieldSeat?.ready??false,
    standardPrinceLowFieldUnavailable:princeLowFieldDispatch()&&princeLowFieldSeat?.unavailable===true,standardPrinceLowFieldDrawn:!!endPrinceField,
    standardCavendishActive:activeDunelands?.state().contact===true,standardCavendishDrawn:!!endDunelands,localGroundGrade:world.activeGroundGrade,localGroundGrades:world.activeGroundGrades,kingsDryCrownBlend:world.kingsDryCrownBlend,northRusticoLighthouse:rustico?.state??stdRustico?.state??null,rusticoMassingReview:buildings?.rusticoMassingPreviewActive??false,standardRusticoNeighbourReady:rusticoNeighbourCover==='ready'&&buildings?.standardRusticoNeighbourReady===true&&rusticoNeighbourGround(),standardRusticoNeighbourActive:buildings?.standardRusticoNeighbourActive??false,rusticoHarbourRoof:buildings?.rusticoHarbourRoofActive??false,sourisWestFacing:buildings?.sourisWestFacingActive??false,olearyAccessRoof:buildings?.olearyAccessRoofActive??false,rusticoDrySoil:world.rusticoSoilStrength.value>0,rusticoDryTussocks:rusticoTufts?.mesh.visible?rusticoTufts.roots.length:0,gablesGravelReview:world.gravelStrength.value>0,gablesTrailReview:world.trailStrength.value>0,gablesFairwayReview:!!fairway?.strength.value,harbourShoreline:cover.harbour?.plan.id??null,montagueFoundation:cover.montague?.plan.id??null,montagueBridge:roads?.bridgePreviewActive??false,spinnakersDeck:buildings?.spinnakersActive??false,northBaywalkCourt:world.baywalkActive,northBaywalkRamp:buildings?.northBaywalkActive??false,northBaywalkRoad:roads?.baywalkRoadActive??false,northBaywalkConcrete:buildings?.northConcreteActive??false,basinShoreline:cover.basin?.plan.id??null,basinFootbridge:!!basinFootbridge,basinFootbridgeVisible:basinFootbridge?.visible??false,basinCanneryVisible:basinCannery?.visible??false,basinWharfVisible:basinWharf?.visible??false,basinWharfToe:cover.wharfToe,quartermasterDocks:quartermasterDocks??null,sourisLighting:sourisLighting?.active.value?sourisLighting.id:null,groundY:world.groundHeight(f.x,f.z),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,roads:!!roads,pavement:roads?.pavementStatus??null,runway03Pavement:world.runway03PavementLive.value===1,summersideRunwayPavement:world.summersideRunwayPavementLive.value===1,aircraftRunwayCast:aircraftDepth?.state??null,seatedRoads:roads?.seatState??null,sidewalks:sidewalks?.state??null,parking:parking?.state??null,gravelSurface:gravelSurface?.state??null,confederationTrail:confederationTrail?.state??null,buildings:!!buildings,buildingTiles:buildings?.diagnostics(),sourisEastExterior:buildings?.sourisEastActive??false,summersideMeasuredRoofs:buildings?.summersideRoofCount??0,mainland:!!mainland,detail:world.detailState(),layerWarnings:layerWarnings.slice()}});
  }
 });
}
run().catch(err=>{console.error(err);failUI(err instanceof Error?err.message:String(err));});

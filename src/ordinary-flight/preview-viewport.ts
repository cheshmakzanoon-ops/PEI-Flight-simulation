/** Exact candidate preview raster profiles. This is a detached validation
 * variant: the additional tuple has no player or compatibility authority. */
export const GEORGETOWN_PREVIEW_VIEWPORTS=Object.freeze([
 Object.freeze({width:1200,height:760,dpr:1}),
 Object.freeze({width:1280,height:720,dpr:1})
] as const);
export type GeorgetownPreviewViewport=(typeof GEORGETOWN_PREVIEW_VIEWPORTS)[number];
export function pickGeorgetownPreviewViewport(width:number,height:number,dpr:number){
 return GEORGETOWN_PREVIEW_VIEWPORTS.find(q=>q.width===width&&q.height===height&&q.dpr===dpr);
}

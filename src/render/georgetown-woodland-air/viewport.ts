type ForestViewport='desktop-1200x760-1x'|'retina-960x608-1.5x'|'wide-1280x720-1x';
/** Only exact reviewed targets, never arbitrary resize or aspect tolerance. */
export function forestViewportMode(w:number,h:number,p:number):ForestViewport|undefined{
 if(w===1200&&h===760&&p===1)return 'desktop-1200x760-1x';
 if(w===1280&&h===720&&p===1)return 'wide-1280x720-1x';
 if(w===1440&&h===912&&p===1.5)return 'retina-960x608-1.5x';
}

/** The renderer's cached ratio may lag a monitor move; check the wide browser viewport live. */
export function forestViewportDeviceStillMatches(mode:ForestViewport,w:number,h:number,browserRatio:number){
 return mode!=='wide-1280x720-1x'||w===1280&&h===720&&browserRatio===1;
}

import {highDensityStreetSize} from '../queens-harbour-walls/street-raster-size.ts';
const old=[1200,760] as const;
/** Original 1× seating is unchanged. A single historically tested higher
 * density mode is considered only on the ordinary, exact Souris bookmark. */
export function sourisViewport(w:number,h:number,device:number,ratio:number,cssW:number,cssH:number,exactBookmark:boolean){
 if(device===1&&ratio===1&&w===1200&&h===760)return old;
 return exactBookmark?highDensityStreetSize(ratio,w,h,device,cssW,cssH):undefined;
}

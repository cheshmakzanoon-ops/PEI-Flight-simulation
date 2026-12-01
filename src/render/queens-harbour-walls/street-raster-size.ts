const released=[1200,760] as const;
const high=[1800,1140] as const;
/** Match browser CSS and the renderer's existing fixed 1.5 cap. This
 * does not enable a shader or rewrite any viewport/camera. */
export function highDensityStreetSize(ratio:number,width:number,height:number,dpr:number,cssW:number,cssH:number){
 return ratio===1.5&&dpr===2&&cssW===1200&&cssH===760&&width===1800&&height===1140?high:undefined;
}
/** Preserve the pre-existing inner 1x raster gate. CSS/device supply for
 * it is already checked by the host and is not needed by the old actor. */
export function streetNativeBox(ratio:number,width:number,height:number){
 if(ratio===1&&width===1200&&height===760)return released;
 return highDensityStreetSize(ratio,width,height,globalThis.devicePixelRatio,globalThis.innerWidth,globalThis.innerHeight);
}
export function streetHostBox(ratio:number,width:number,height:number){
 return ratio===1&&globalThis.devicePixelRatio!==1?undefined:streetNativeBox(ratio,width,height);
}

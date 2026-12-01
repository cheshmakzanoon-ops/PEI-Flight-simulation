/** Detached test contract draft. The new physical raster is not in production
 * until normal and missing-art flights pass actual native browser sampling. */
export type DesktopRaster={
 css:readonly [number,number];
 buffer:readonly [number,number];
 viewport:readonly [number,number,number,number];
 deviceScale:number;rendererScale:number;
 defaultRead:boolean;defaultDraw:boolean;depthBits:number;alphaBits:number;samples:number;
};
export type Approval='released-1x'|'prospect-retina'|'stock';
export function classifyStreetRaster(host:DesktopRaster):Approval{
 const {css,buffer,viewport:v,deviceScale,rendererScale}=host;
 if(css[0]!==1200||css[1]!==760||host.samples!==4||host.depthBits!==24||host.alphaBits!==8||
  !host.defaultDraw||!host.defaultRead||v[0]!==0||v[1]!==0||v[2]!==buffer[0]||v[3]!==buffer[1])return 'stock';
 if(deviceScale===1&&rendererScale===1&&buffer[0]===1200&&buffer[1]===760)return 'released-1x';
 // Match the project's existing renderer pixel cap. CSS camera aspect,
 // viewport instrumentation and controls remain exactly the same.
 if(deviceScale===2&&rendererScale===1.5&&buffer[0]===1800&&buffer[1]===1140)return 'prospect-retina';
 return 'stock';
}

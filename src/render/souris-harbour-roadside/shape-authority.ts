import type {BufferGeometry} from 'three';

/** One verified allocation authenticates the whole V3 draw, the published
 * V5 prefix and the previously published Harbour roof prefix independently
 * of any optional shader or current terrain/camera gain. */
export type RoadsideShape=Readonly<{
 geometry:BufferGeometry;above:BufferGeometry;foundation:BufferGeometry;
 fullDraw:24411;oldDraw:23667;roofDraw:22065;
 current:()=>boolean;supportedRange:(count:number)=>boolean;dispose:()=>void;
}>;

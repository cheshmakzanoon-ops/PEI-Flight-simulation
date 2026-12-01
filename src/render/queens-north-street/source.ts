import type {BufferGeometry,Mesh,ShaderMaterial} from 'three';

export const NORTH_STREET_TILE='q120010';
export const NORTH_STREET_ROUTE='charlottetown-north-roofs';
export type NorthStreetSource=Readonly<{target:Mesh<BufferGeometry,ShaderMaterial>;live:()=>boolean;atlas:string;raw:ArrayBuffer}>;

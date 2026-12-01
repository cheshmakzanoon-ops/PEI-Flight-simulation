import type * as T from 'three';
export type RoadOwner=Readonly<{mesh:T.Mesh;geometry:T.BufferGeometry;material:T.Material;sourceRoad:string;current:()=>boolean}>;
export type JoinedRoad=Readonly<{owner:RoadOwner;joined:T.BufferGeometry}>;
export type SourceLease=Readonly<{mesh:T.Mesh;scene:T.Scene;current:()=>boolean;prefix:T.BufferGeometry;donor:T.ShaderMaterial}>;
/** Minted by the actual Harbour session for the selected native bracket only. */
export type RoadRoofChoice=Readonly<{mesh:T.Mesh;scene:T.Scene;prefix:T.BufferGeometry;geometry:T.BufferGeometry;donor:T.ShaderMaterial;
 branch:'published'|'above-grade';live:()=>boolean}>;
export type GroundLease=Readonly<{mesh:T.Mesh;stock:T.Material}>;
export type Peers=Readonly<{roof:SourceLease;ground:GroundLease}>;
export type Context=Readonly<{renderer:T.WebGLRenderer;camera:T.Camera;scene:T.Scene}>;
export type Artwork=Readonly<{material:T.MeshStandardMaterial;gain:{value:number};still:()=>boolean;
 currentDraw:()=>boolean;linked:()=>boolean;roofPrefix:()=>boolean;dispose:()=>void}>;
export type Load=()=>Promise<{prepare:(ctx:Context,o:JoinedRoad,registered:()=>boolean,signal:AbortSignal,roof:SourceLease)=>Promise<Artwork|undefined>}>;

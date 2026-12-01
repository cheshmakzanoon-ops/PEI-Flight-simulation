import type {Mesh,Scene,BufferGeometry,ShaderMaterial} from 'three';
export type CurrentSide4Offer=Readonly<{mesh:Mesh<BufferGeometry,ShaderMaterial>;wire:ArrayBuffer;still:()=>boolean}>;
export type NarrowRemainder=Readonly<{owner:CurrentSide4Offer['mesh'];geometry:BufferGeometry;still:()=>boolean}>;
export type PreparedSide4=Readonly<{ready:()=>boolean;sealRoof:()=>void;draw:(paint:()=>void)=>boolean;retire:()=>void;
 borrowNarrowRemainder:()=>NarrowRemainder|undefined;report:Readonly<{triangles:number;vertices:number;drawGoal:number;onlySides:readonly number[]}>}>;
export declare function prepareSide4ForVerifiedOwner(offer:CurrentSide4Offer,scene:Scene,frameAllowed:()=>boolean):Promise<PreparedSide4|undefined>;

export declare function prepareSide4WithOptionalWideRoof(offer:CurrentSide4Offer,scene:Scene,frameAllowed:()=>boolean,wantRoof:boolean):Promise<PreparedSide4|undefined>;

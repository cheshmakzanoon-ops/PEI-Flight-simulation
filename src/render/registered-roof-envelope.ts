import type {RoofPlane} from './neutral-roof.ts';

type PlanPoint=readonly [lon:number,lat:number];
type Building={height:number;minHeight?:number;footprint:readonly (readonly number[])[];holes?:unknown};
type Local={x:number;z:number};
type TilePin={id:string;count:number;bytes:number;offset:number;bounds:readonly number[]};

export interface RegisteredRoofRow{
 readonly index:number;
 readonly height:number;
 readonly minimum:number;
 readonly footprint:readonly PlanPoint[];
 readonly center:readonly [number,number];
 readonly groundDatum:number;
 readonly cornerGround:readonly number[];
 readonly planes:readonly RoofPlane[];
}
export interface RoofCollection extends TilePin{
 readonly atlas:string;
 readonly digest:string;
 readonly rows:readonly RegisteredRoofRow[];
}

/** Identity is checked against the very same bytes the normal stream decoded. */
export function signedRoofTile(manifest:RoofCollection,atlas:string|undefined,tile:TilePin){
 return atlas===manifest.atlas&&tile.id===manifest.id&&tile.count===manifest.count&&tile.bytes===manifest.bytes&&
  tile.offset===manifest.offset&&tile.bounds.length===4&&manifest.bounds.every((v,i)=>v===tile.bounds[i]);
}

/** Small author-approved collection only. Never infer an interchangeable neighbouring donor. */
export function roofRowLocks(manifest:RoofCollection,atlas:string|undefined,tile:TilePin,wire:string|undefined,features:readonly Building[]){
 if(wire!==manifest.digest||!signedRoofTile(manifest,atlas,tile)||features.length!==manifest.count)return;
 const valid=new Map<number,RegisteredRoofRow>();
 for(const pin of manifest.rows){
  const row=features[pin.index];
  if(!row||valid.has(pin.index)||row.height!==pin.height||row.minHeight!==pin.minimum||row.holes!==undefined||
    row.footprint.length!==pin.footprint.length||pin.cornerGround.length!==pin.footprint.length)continue;
  if(pin.footprint.every(([lon,lat],i)=>{const p=row.footprint[i];return p?.length===2&&p[0]===lon&&p[1]===lat;}))valid.set(pin.index,pin);
 }
 return valid.size?valid:undefined;
}

/** Even a signed source plan is not permission to float/bury its rim on changed terrain. */
export function seatRegisteredRoof(pin:RegisteredRoofRow,center:Local,ring:readonly Local[],base:number,ground:(x:number,z:number)=>number){
 if(!Number.isFinite(center.x+center.z+base)||ring.length!==pin.cornerGround.length||
    Math.abs(center.x-pin.center[0])>.005||Math.abs(center.z-pin.center[1])>.005||Math.abs(base-pin.groundDatum)>.45)return;
 for(let i=0;i<ring.length;i++){
  const {x,z}=ring[i];if(!Number.isFinite(x)||!Number.isFinite(z))return;
  const h=ground(x,z);if(!Number.isFinite(h)||Math.abs(h-pin.cornerGround[i])>.50)return;
 }
 return {datum:pin.groundDatum,planes:pin.planes,downtown:false};
}

import type {RoofPlane} from './neutral-roof.ts';

/** A 2020 CanElevation fit to an existing, otherwise flat AEB footprint.
 * Only the complete, in-order signed owner can replace its old cap and
 * couple that ridge to its original upper wall rim. The wall-foot profile stays put.
 * No new imagery, facade classification, lighting or ground is inferred. */
export const TIGNISH_TILE='q221232';
export const TIGNISH_ROOF_ROUTE='tignish-rooftops';
const atlasSHA='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557';
const wireSHA='e463fe9b6df51d4d8ca540dc3074496fbee609a680a206e7b5ce0f5fbf9ecb8d';
const limits=[-64.072885,46.936889,-64.033335,46.95486] as const;
type Tile={id:string;offset:number;bytes:number;count:number;bounds:readonly number[]};
type Row={height:number;minHeight?:number;footprint:readonly (readonly number[])[];holes?:unknown};
type Point={x:number;z:number};
const footprint=[[-64.035006,46.954824],[-64.035008,46.954849],[-64.034851,46.95486],[-64.034849,46.954849],[-64.034798,46.95485],[-64.034801,46.954831],[-64.034817,46.954832],[-64.034834,46.954741],[-64.034771,46.954643],[-64.035038,46.954563],[-64.035056,46.954818]] as const;
const ground=[20.02847,20.09709,20.09204,20.14091,20.11675,20.13773,20.15487,20.21577,20.13207,20.10999,20.10214] as const;
const datum=20.1390153;
// y above the measured central bare-earth datum. Each is [base, dy/dx, dy/dz]
// in the actual renderer's east/south frame about this row's own vertex mean.
const planes:readonly RoofPlane[]=[[5.341220708,-0.419676303,0.024998558],[9.074735245,0.493405337,-0.028459799]];
export const TIGNISH_ROW=158;

export function tignishRoofRequested(q:URLSearchParams){
 return [...q.keys()].every(k=>k==='departure'||k==='scenery'||k==='diagnostics')&&
  q.getAll('departure').length<=1&&q.getAll('scenery').length<=1&&q.getAll('scenery').every(v=>v===''||v==='standard');
}
export function tignishTile(hash:string|undefined,t:Tile){
 return hash===atlasSHA&&t.id===TIGNISH_TILE&&t.count===310&&t.offset===3765681&&t.bytes===13660&&
  t.bounds.length===4&&limits.every((v,k)=>v===t.bounds[k]);
}
export function tignishOwner(hash:string|undefined,t:Tile,digest:string|undefined,rows:readonly Row[]){
 if(digest!==wireSHA||!tignishTile(hash,t)||rows.length!==t.count)return false;
 const r=rows[TIGNISH_ROW];return !!r&&r.height===7.11&&r.minHeight===2.04&&r.holes===undefined&&
  r.footprint.length===footprint.length&&footprint.every((p,k)=>{const q=r.footprint[k];
   return !!q&&q.length===2&&p[0]===q[0]&&p[1]===q[1];});
}
export function tignishRidge(ring:readonly Point[],center:Point,base:number,sample:(x:number,z:number)=>number){
 if(!Number.isFinite(base)||Math.abs(base-datum)>.45||ring.length!==ground.length||
  Math.abs(center.x+64088.59357597)>.005||Math.abs(center.z+50554.64611384)>.005||
  !Number.isFinite(center.x+center.z))return;
 for(let i=0;i<ring.length;i++){
  const p=ring[i],v=sample(p.x,p.z);
  if(!Number.isFinite(v)||Math.abs(v-ground[i])>.50)return;
 }
 return {datum,planes,downtown:false};
}

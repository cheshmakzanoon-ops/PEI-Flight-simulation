/** A detached profile qualifier. Never assigns a terrain owner or shoreline. */
export type ProfileCell=Readonly<{
 inlandM:number; elevationM:number; surfaceM:number;
 stockDryM:number; supportsNativeSource:boolean;
}>;
export type AlongStation=Readonly<{ alongM:number; cells:readonly ProfileCell[] }>;
export type ProfileRule=Readonly<{
 minStockDryM:number; maxSurfaceAboveGroundM:number;
 minInlandSlopeMPerM:number; minRisingSlopeMPerM:number;
 minProfileWidthM:number; minReliefM:number;
 maxNativeSampleGapM:number; maxAlongStationGapM:number;
 maxAlongDriftMPerM:number; maxAlongHeightDeltaM:number;
 minimumContinuousAlongM:number;
}>;

type FaceRange=Readonly<{start:number;end:number;low:number;high:number;observed:number}>;
export type ProfileBand=Readonly<{
 along:[number,number]; lengthM:number; stations:number;
 minMeasuredReliefM:number; minMeasuredWidthM:number;
 faces:readonly (Readonly<{alongM:number}> & FaceRange)[];
}>;
function allows(c:ProfileCell,r:ProfileRule) {
 return c.supportsNativeSource && Number.isFinite(c.elevationM) && Number.isFinite(c.surfaceM) &&
   Number.isFinite(c.inlandM) && Number.isFinite(c.stockDryM) &&
   c.stockDryM>=r.minStockDryM && c.surfaceM>=c.elevationM-.20 &&
   c.surfaceM-c.elevationM<=r.maxSurfaceAboveGroundM;
}
/** Retain every eligible continuous rising part of a station. */
function stationFaces(station:AlongStation,r:ProfileRule):FaceRange[] {
 const out:FaceRange[]=[],v=station.cells;
 for(let a=0;a<v.length-1;a++){
  const x=v[a];if(!allows(x,r))continue;
  for(let b=a+1;b<v.length;b++){
   const y=v[b],previous=v[b-1],dx=y.inlandM-previous.inlandM,dy=y.elevationM-previous.elevationM;
   if(!allows(y,r)||dx<=0||dx>r.maxNativeSampleGapM||dy/dx<r.minInlandSlopeMPerM)break;
   const width=y.inlandM-x.inlandM,rise=y.elevationM-x.elevationM;
   if(width>=r.minProfileWidthM&&rise>=r.minReliefM&&rise/width>=r.minRisingSlopeMPerM)
    out.push({start:x.inlandM,end:y.inlandM,low:x.elevationM,high:y.elevationM,observed:b-a+1});
  }
 }
 return out;
}

function allowableJoin(a:FaceRange,b:FaceRange,gap:number,r:ProfileRule) {
 return Math.max(Math.abs(a.start-b.start),Math.abs(a.end-b.end))<=r.maxAlongDriftMPerM*gap &&
   Math.abs(a.low-b.low)<=r.maxAlongHeightDeltaM && Math.abs(a.high-b.high)<=r.maxAlongHeightDeltaM;
}

/**
 * Find the longest supported chain, not the sum of disconnected streaks.
 * All stations are in the registered metre domain before sampling. Input
 * rows cannot be reordered, smoothed or omitted to bridge missing terrain.
 * No selected band alone qualifies a shore, collision, geology or art.
 */
export function strongestAlongshoreBand(
 stations:readonly AlongStation[],r:ProfileRule,
):ProfileBand|undefined {
 const keys:(keyof ProfileRule)[]=[
  'minStockDryM','maxSurfaceAboveGroundM','minInlandSlopeMPerM','minRisingSlopeMPerM',
  'minProfileWidthM','minReliefM','maxNativeSampleGapM','maxAlongStationGapM',
  'maxAlongDriftMPerM','maxAlongHeightDeltaM','minimumContinuousAlongM',
 ];
 if(keys.some(k=>!Number.isFinite(r[k])||r[k]<0)||
    !r.maxNativeSampleGapM||!r.maxAlongStationGapM||!r.minimumContinuousAlongM||
    stations.length>2500||stations.some(s=>s.cells.length>40))throw new RangeError('Invalid profile bounds.');
 type Row = (FaceRange & {alongM:number;first:number;previous:Row|undefined});
 let previous:Row[]=[], best:Row|undefined, joins=0;
 for(let i=0;i<stations.length;i++){
  const s=stations[i], gap=i?s.alongM-stations[i-1].alongM:0;
  if(!Number.isFinite(s.alongM)||i&&gap<=0||
     s.cells.some((c,j)=>!Number.isFinite(c.inlandM)||j>0&&c.inlandM<=s.cells[j-1].inlandM))
    throw new RangeError('Station or transect source coordinates are not strictly increasing.');
  const faceRows=stationFaces(s,r).map(face=>{
   let bestLocal:Row|undefined;
   if(gap&&gap<=r.maxAlongStationGapM)for(const old of previous) {
    if(++joins>8_000_000)throw new RangeError('Offline profile join budget exceeded.');
    if(allowableJoin(old,face,gap,r)&&(!bestLocal||old.first<bestLocal.first))bestLocal=old;
   }
   return {...face,alongM:s.alongM,first:bestLocal?.first??s.alongM,previous:bestLocal};
  });
  for(const row of faceRows)if(!best||row.alongM-row.first>best.alongM-best.first)best=row;
  previous=faceRows;
 }
 if(!best||best.alongM-best.first<r.minimumContinuousAlongM)return;
 const faces:ProfileBand['faces'][number][]=[];
 for(let row:Row|undefined=best;row;row=row.previous){
  const {alongM,start,end,low,high,observed}=row;
  faces.push({alongM,start,end,low,high,observed});
 }
 return {along:[best.first,best.alongM],lengthM:best.alongM-best.first,stations:faces.length,
  minMeasuredReliefM:Math.min(...faces.map(a=>a.high-a.low)),
  minMeasuredWidthM:Math.min(...faces.map(a=>a.end-a.start)),faces:faces.reverse()};
}

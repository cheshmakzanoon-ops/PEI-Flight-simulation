/** Models end transitions for a bounded road-seat study. This neither
 * activates player scenery nor asserts any real road/sidewalk geometry. */
type Point=Readonly<{x:number;z:number}>;
type Span=Readonly<{start:Point;end:Point;expectedMaximumWidth:number}>;
type Local=Readonly<{distance:number;weight:number;physicalFull:boolean}>;
const subtract=(a:Point,b:Point)=>({x:a.x-b.x,z:a.z-b.z});
const magnitude=(p:Point)=>Math.hypot(p.x,p.z);
const dot=(a:Point,b:Point)=>a.x*b.x+a.z*b.z;
const in01=(x:number)=>Math.max(0,Math.min(1,x));
const unit= (x:number)=>{const q=in01(x);return q*q*(3-2*q);};
const metric=(p:Point)=>Number.isFinite(p.x)&&Number.isFinite(p.z);
/** Two explicit cubic transitions. Caller must separately check terrain and
 * original road ownership. The curb may exist only on the full-weight part. */
export function buildContactRamp(segments:readonly Span[],rampMetres:number){
 if(!Number.isFinite(rampMetres)||rampMetres<20||rampMetres>40||segments.length<2||segments.length>48)return;
 const rows:{p:Span;d:Point;l:number;s:number}[]=[];let length=0;
 for(const [i,p]of segments.entries()){
  const i0=i-1,d=subtract(p.end,p.start),l=magnitude(d);
  if(!metric(p.start)||!metric(p.end)||l<2.5||l>28.15||!Number.isFinite(p.expectedMaximumWidth)||p.expectedMaximumWidth<2||p.expectedMaximumWidth>7||
    i0>=0&&magnitude(subtract(segments[i0].end,p.start))>.004)return;
  rows.push({p,d,l,s:length});
  length+=l;
 }
 if(length<rampMetres*2+20)return;
 const fixed=(s:number):Local=>{
  if(!Number.isFinite(s)||s<=0||s>=length)return {distance:s,weight:0,physicalFull:false};
  const w=unit(s/rampMetres)*unit((length-s)/rampMetres);
  return {distance:s,weight:w,physicalFull:s>=rampMetres+.08&&s<=length-rampMetres-.08};
 };
 const locate=(p:Point):Local|undefined=>{
  if(!metric(p))return;
  const hits=rows.flatMap(({p:r,d,l,s},index)=>{
   const v=subtract(p,r.start),q=dot(v,d)/(l*l);
   const within=in01(q),side=magnitude({x:v.x-d.x*within,z:v.z-d.z*within});
   return q<-.0004||q>1.0004||side>r.expectedMaximumWidth+.015?[]:[{distance:s+within*l,side,index}];
  }).sort((a,b)=>a.side-b.side||a.index-b.index);
  if(!hits.length)return;
  // Near a physical kept bend, agree on same arc length; don't splice a
  // remote parallel or overlapping loop onto a different road section.
  const best=hits[0];
  if(hits.slice(1).some(x=>Math.abs(x.distance-best.distance)>.016))return;
  return fixed(best.distance);
 };
 /** Only with a separately proven original primitive owner supplied. */
 const locateOwned=(sourceSegment:number,p:Point):Local|undefined=>{
  const row=rows[sourceSegment]; if(!row||!Number.isSafeInteger(sourceSegment)||!metric(p))return;
  const {p:r,d,l,s}=row,v=subtract(p,r.start),q=dot(v,d)/(l*l);
  const within=in01(q),side=magnitude({x:v.x-d.x*within,z:v.z-d.z*within});
  if(q<-.0004||q>1.0004||side>r.expectedMaximumWidth+.015)return;
  const station=within*l;
  return fixed(s+(station<=.001?0:l-station<=.001?l:station));
 };
 return {length,rampMetres,locate,locateOwned,fixed};
}

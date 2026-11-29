/** Source-free QA prototype. Does not replace the ordinary near tree asset.
 * Fill the old registered height without exceeding the old width cylinder.
 * The author receives and mutates only a freshly constructed donor geometry.
 */
type Attribute={count:number;getX(i:number):number;getY(i:number):number;getZ(i:number):number;
 setXYZ(i:number,x:number,y:number,z:number):unknown;needsUpdate:boolean};
type Crown={getAttribute(k:string):Attribute;computeBoundingSphere():void;computeBoundingBox():void};
export function normalizeFreshCrown(donor:Crown){
 const pos=donor.getAttribute('position'),normal=donor.getAttribute('normal');
 if(pos.count!==normal.count||pos.count<3)throw Error('distinct literal branch inputs required');
 let support=0,low=Infinity,high=-Infinity;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   if(![x,y,z,normal.getX(i),normal.getY(i),normal.getZ(i)].every(Number.isFinite))throw Error('unregistered branch number');
   support=Math.max(support,Math.hypot(x,z));low=Math.min(low,y);high=Math.max(high,y);
 }
 if(support<.2||support>.65||low<-.002||low>0||high<.9||high>1.15)throw Error('unknown original volume proportions');
 // Keep the measured input height, never inflate a narrower conifer family.
 // Small inward relative guard contains computed Float32 roundoff at .5.
 const s=Math.min(1,(.5*(1-1e-7))/support), sy=1/(high-low);
 for(let i=0;i<pos.count;i++){
  const t=(pos.getY(i)-low)*sy;
  pos.setXYZ(i,pos.getX(i)*s,Math.max(0,Math.min(t,1)),pos.getZ(i)*s);
  const x=normal.getX(i)/s,y=normal.getY(i)/sy,z=normal.getZ(i)/s;
  const n=Math.hypot(x,y,z);
  if(!Number.isFinite(n)||n<=1e-7)throw Error('unknown branch normal');
  normal.setXYZ(i,x/n,y/n,z/n);
 }
 pos.needsUpdate=true;normal.needsUpdate=true;
 donor.computeBoundingBox();donor.computeBoundingSphere();
 return {oldNormalizedRadius:support,oldMinY:low,oldMaxY:high,xzScale:s,heightScale:sy};
}

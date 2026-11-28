/** Angle-weighted shading on the single closed flower. No runtime topology-repair or global edge graph. */
export function smoothFlower(p:number[],n:number[],labels:string[]){
 const sums=new Map<string,number[]>(),points=new Map<string,number[]>(),corners:[number,string,string,string][]=[];
 // Match the exact Float32 coordinates that the renderer uploads, independent of repeated UV corners.
 const vertex=(at:number)=>{const v=[Math.fround(p[at]),Math.fround(p[at+1]),Math.fround(p[at+2])],id=v.join(',');if(!points.has(id))points.set(id,v);return id;};
 for(let f=0;f<labels.length;f++)if(labels[f]==='single formed flower skin'){
  const a=9*f,ids=[vertex(a),vertex(a+3),vertex(a+6)] as [string,string,string];corners.push([a,...ids]);
  for(let j=0;j<3;j++){
   const x=points.get(ids[j])!,y=points.get(ids[(j+1)%3])!,z=points.get(ids[(j+2)%3])!;
   const u=y.map((v,k)=>v-x[k]),v=z.map((w,k)=>w-x[k]);const co=u.reduce((s,w,k)=>s+w*v[k],0)/(Math.hypot(...u)*Math.hypot(...v));
   const angle=Math.acos(Math.min(1,Math.max(-1,co))),sum=sums.get(ids[j])??[0,0,0];for(let k=0;k<3;k++)sum[k]+=n[a+k]*angle;sums.set(ids[j],sum);
  }
 }
 for(const [a,...ids] of corners)for(let j=0;j<3;j++){
  const sum=sums.get(ids[j])!,h=Math.hypot(...sum);for(let k=0;k<3;k++)n[a+3*j+k]=sum[k]/h;
 }
}

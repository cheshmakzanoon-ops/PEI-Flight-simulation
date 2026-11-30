type Point=readonly [number,number,number];
export type WallCandidate=Readonly<{id:string;owner:number;corners:readonly [Point,Point,Point,Point];out:Point;
 triangles:number;representativeOpeningM:number}>;
type Lens=Readonly<{width:number;height:number;eye:Point;projection:readonly number[];view:readonly number[]}>;
const mul=(a:readonly number[],[x,y,z,w]:readonly number[])=>[
 a[0]*x+a[4]*y+a[8]*z+a[12]*w,a[1]*x+a[5]*y+a[9]*z+a[13]*w,
 a[2]*x+a[6]*y+a[10]*z+a[14]*w,a[3]*x+a[7]*y+a[11]*z+a[15]*w];
export function ordinaryWallBudget(candidates:readonly WallCandidate[],lens:Lens,previous:ReadonlySet<string>=new Set(),
 limit={extraTriangles:12000,owners:18,enterPixels:5,keepPixels:4.25}){
 if(!Number.isInteger(limit.extraTriangles)||!Number.isInteger(limit.owners)||limit.extraTriangles<0||limit.owners<0||
  !Number.isFinite(limit.enterPixels)||!Number.isFinite(limit.keepPixels)||limit.enterPixels<limit.keepPixels||limit.keepPixels<2||
  lens.projection.length!==16||lens.view.length!==16||![...lens.projection,...lens.view,...lens.eye,lens.width,lens.height].every(Number.isFinite)||
  lens.width<10||lens.height<10)return;
 const project=(p:Point)=>{
  const c=mul(lens.projection,mul(lens.view,[...p,1]));
  if(!(c[3]>0)||!c.every(Number.isFinite))return;
  return [(c[0]/c[3]+1)*lens.width*.5,(1-c[1]/c[3])*lens.height*.5,c[2]/c[3]];
 };
 const rows:{candidate:WallCandidate;pixels:number;score:number}[]=[];
 const known=new Set<string>(),owners=new Set<number>();
 for(const c of candidates){
  if(known.has(c.id)||!Number.isInteger(c.triangles)||c.triangles<=2||!Number.isInteger(c.owner)||
    !Number.isFinite(c.representativeOpeningM)||c.representativeOpeningM<.43||c.representativeOpeningM>2||
    c.corners.length!==4||[...c.corners.flat(),...c.out].some(p=>!Number.isFinite(p))||Math.abs(Math.hypot(...c.out)-1)>1e-6)continue;
  known.add(c.id);
  const center=[0,1,2].map(i=>c.corners.reduce((a,p)=>a+p[i],0)*.25) as [number,number,number],
    delta=center.map((x,i)=>lens.eye[i]-x);
  if(Math.hypot(...delta)>450||delta.reduce((a,x,i)=>a+x*c.out[i],0)<=0)continue;
  const p=c.corners.map(project);
  if(p.some(x=>!x))continue;
  const a=p as number[][];
  if(a.every(q=>q[2]>1)||a.every(q=>q[2]<-1))continue;
  const x0=Math.max(0,Math.min(...a.map(x=>x[0]))),x1=Math.min(lens.width,Math.max(...a.map(x=>x[0]))),
    y0=Math.max(0,Math.min(...a.map(x=>x[1]))),y1=Math.min(lens.height,Math.max(...a.map(x=>x[1])));
  if(x1<=x0||y1<=y0)continue;
  const s=project(center),t=project([center[0],center[1]+c.representativeOpeningM,center[2]]);
  if(!s||!t)continue;
  const pixels=Math.hypot(s[0]-t[0],s[1]-t[1]),last=previous.has(c.id);
  if(pixels<(last?limit.keepPixels:limit.enterPixels))continue;
  rows.push({candidate:c,pixels,score:((x1-x0)*(y1-y0))*Math.min(20,pixels)*(last?1.08:1)});
 }
 rows.sort((a,b)=>b.score-a.score||(a.candidate.id<b.candidate.id?-1:a.candidate.id>b.candidate.id?1:0));
 const selected=[];let extraTriangles=0;
 for(const row of rows){
  const c=row.candidate;
  if(extraTriangles+c.triangles-2>limit.extraTriangles||!owners.has(c.owner)&&owners.size===limit.owners)continue;
  owners.add(c.owner);extraTriangles+=c.triangles-2;selected.push({id:c.id,owner:c.owner,pixels:row.pixels,triangles:c.triangles});
 }
 return Object.freeze({selected,eligible:rows.length,owners:owners.size,extraTriangles});
}

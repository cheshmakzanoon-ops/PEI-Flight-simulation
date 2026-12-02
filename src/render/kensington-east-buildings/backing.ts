/** CPU validation for a selected real render only, not a new route, timer,
 * first aperture or source of native optical ownership. */
import {Matrix3,Matrix4,Vector4}from'three';
import {WALLS}from'./shape.generated.ts';
import {SOURCE}from'./source-pins.ts';
type Pt=Readonly<[number,number]>;
type Tri=Readonly<[Pt,Pt,Pt]>;
type Edge=Readonly<[Pt,Pt]>;
type Rect=readonly[number,number,number,number];
const EPS=1e-8;
const cross=(a:Pt,b:Pt)=>a[0]*b[1]-a[1]*b[0];
const sub=(a:Pt,b:Pt):Pt=>[a[0]-b[0],a[1]-b[1]];
function fullSections(tris: readonly Tri[],rect:Rect){
 const [l,b,r,t]=rect,ev=new Set<number>([l,r]);
 const cells=tris.filter(p=>Math.min(...p.map(x=>x[0]))<r&&Math.max(...p.map(x=>x[0]))>l&&
  Math.min(...p.map(x=>x[1]))<t&&Math.max(...p.map(x=>x[1]))>b);
 const push=(x:number)=>{if(x>l&&x<r)ev.add(x);};
 let edges:Edge[]=[];
 for(const a of cells){
  for(let i=0;i<3;i++){
   const u=a[i],v=a[(i+1)%3];push(u[0]);edges.push([u,v]);
   if(v[1]===u[1])continue;
   for(const g of [b,t]){
    const f=(g-u[1])/(v[1]-u[1]);
    if(f>0&&f<1)push(u[0]+f*(v[0]-u[0]));
   }
  }
 }
 for(let i=0;i<edges.length;i++){
  const [a,b]=edges[i],d=sub(b,a);
  for(let j=i+1;j<edges.length;j++){
   const [p,q]=edges[j],e=sub(q,p),z=cross(d,e);
   if(Math.abs(z)<1e-13)continue;
   const m=sub(p,a), u=cross(m,e)/z,v=cross(m,d)/z;
   if(u>0&&u<1&&v>0&&v<1)push(a[0]+u*d[0]);
  }
 }
 const x=[...ev].sort((a,b)=>a-b);
 const adequate=(u:number)=>{
  const intervals:Pt[]=[];
  for(const tri of cells){
   const ys:number[]=[];
   for(let i=0;i<3;i++){
    const a=tri[i],z=tri[(i+1)%3];
    if(u<Math.min(a[0],z[0])-EPS||u>Math.max(a[0],z[0])+EPS)continue;
    if(Math.abs(z[0]-a[0])<1e-14){ys.push(a[1],z[1]);continue;}
    const f=Math.max(0,Math.min(1,(u-a[0])/(z[0]-a[0])));
    ys.push(a[1]+f*(z[1]-a[1]));
   }
   if(ys.length>=2)intervals.push([Math.min(...ys),Math.max(...ys)]);
  }
  intervals.sort((a,b)=>a[0]-b[0]);let y=b;
  for(const [lo,hi]of intervals){
   if(hi<y)continue;
   if(lo>y+EPS)return false;
   y=Math.max(y,hi);
   if(y>=t-EPS)return true;
  }
  return false;
 };
 // Polygon slice ordering is constant between every vertex/proper
 // intersection/boundary event. Test their closed endpoints and interiors.
 return x.length>=2&&x.every((a,i)=>adequate(a)&&(!i||adequate((a+x[i-1])*.5)));
}
export function exactCameraBacking(pos:Float32Array,P:readonly number[],V:readonly number[],inverse:readonly(readonly number[])[]){
 if(pos.length!==29334*3||P.length!==16||V.length!==16||inverse.length!==3)return false;
 const matrix=new Matrix4().fromArray(P).multiply(new Matrix4().fromArray(V)).multiply(new Matrix4().fromArray(SOURCE.qMatrix));
 return WALLS.every((w,i)=>{
  const mm=new Matrix3().fromArray(inverse[i]),e=mm.elements,tri:Tri[]=[];
  for(let j=w.trayRange[0];j<w.trayRange[1];j+=3){
   const poly:Pt[]=[];
   for(let l=j;l<j+3;l++){
    const v=new Vector4(pos[3*l],pos[3*l+1],pos[3*l+2],1).applyMatrix4(matrix);
    if(!Number.isFinite(v.w)||v.w<=.1)return false;
    const x=v.x/v.w,y=v.y/v.w,z=e[2]*x+e[5]*y+e[8];
    if(!Number.isFinite(z)||z<=.01)return false;
    poly.push([(e[0]*x+e[3]*y+e[6])/z,(e[1]*x+e[4]*y+e[7])/z]);
   }
   if(Math.abs(cross(sub(poly[1],poly[0]),sub(poly[2],poly[0])))>1e-11)tri.push(poly as unknown as Tri);
  }
  const m=.017;
  return w.mouths.every(([l,b,r,t])=>fullSections(tri,[l+m,b+m,r-m,t-m]));
 });
}

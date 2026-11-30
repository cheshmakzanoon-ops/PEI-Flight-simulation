import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';
export type V=readonly [number,number,number];
export type V2=readonly [number,number];
export type SurfacePoint=Readonly<{p:V; uv?:V2; c?:V}>;
const white:V=[1,1,1];
const zero:V2=[0,0];
const as3=(p:SurfacePoint|V):SurfacePoint=>Array.isArray(p)?{p:p as V}:p as SurfacePoint;
type Bucket={P:number[];N:number[];U:number[];C:number[]};
export class MeshKernel{
 private readonly buckets=new Map<number,Bucket>();
 private readonly n=new Vector3();
 private readonly a=new Vector3();
 private readonly b=new Vector3();
 private readonly c=new Vector3();
 tr(k:number,x:SurfacePoint|V,y:SurfacePoint|V,z:SurfacePoint|V){
  const t=[as3(x),as3(y),as3(z)];
  const {n,a,b,c}=this;
  a.set(...t[0].p);b.set(...t[1].p).sub(a);c.set(...t[2].p).sub(a);
  n.crossVectors(b,c);
  if(n.lengthSq()<2e-19||!Number.isFinite(n.lengthSq()))throw Error('degenerate authored triangle');
  n.normalize();
  const v=this.buckets.get(k)??{P:[],N:[],U:[],C:[]};
  this.buckets.set(k,v);
  for(const p of t){v.P.push(...p.p);v.N.push(...n.toArray());v.U.push(...(p.uv??zero));v.C.push(...(p.c??white));}
 }
 quad(k:number,a:SurfacePoint|V,b:SurfacePoint|V,c:SurfacePoint|V,d:SurfacePoint|V){this.tr(k,a,b,c);this.tr(k,a,c,d);}
 geometry(){
  const G=new BufferGeometry();
  const P:number[]=[],N:number[]=[],U:number[]=[],C:number[]=[];
  for(const [k,v] of [...this.buckets].sort(([a],[b])=>a-b)){
   G.addGroup(P.length/3,v.P.length/3,k);
   for(const x of v.P)P.push(x);for(const x of v.N)N.push(x);for(const x of v.U)U.push(x);for(const x of v.C)C.push(x);
  }
  G.setAttribute('position',new Float32BufferAttribute(P,3));G.setAttribute('normal',new Float32BufferAttribute(N,3));
  G.setAttribute('uv',new Float32BufferAttribute(U,2));G.setAttribute('color',new Float32BufferAttribute(C,3));
  G.computeBoundingBox();G.computeBoundingSphere();return G;
 }
}

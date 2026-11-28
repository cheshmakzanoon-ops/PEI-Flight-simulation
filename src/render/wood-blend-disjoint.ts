import * as T from 'three';
type Vec=readonly [number,number,number,number];
type Side=Readonly<{coeff:Vec;error:Vec}>;
type Perspective=T.PerspectiveCamera;
/** A conservative intersectable rectangle in ordinary device clip space. */
export type DeviceAperture=Readonly<{left:number;right:number;bottom:number;top:number}>;
const bitBound=(m:Vec,x0:number,y0:number,z0:number,x1:number,y1:number,z1:number)=>
 m[3]+m[0]*(m[0]<0?x0:x1)+m[1]*(m[1]<0?y0:y1)+m[2]*(m[2]<0?z0:z1);
const ordered=(b:readonly number[])=>b.every(Number.isFinite)&&b[0]<=b[3]&&b[1]<=b[4]&&b[2]<=b[5];
const line=(a:Vec,b:Vec,t:number):Vec=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2],a[3]+t*b[3]];
const neg=(v:Vec):Vec=>[-v[0],-v[1],-v[2],-v[3]];
const vec=(a:readonly number[],k:number):Vec=>[a[k],a[k+4],a[k+8],a[k+12]];
// Three uploads Float32 matrices. The conservative two-stage bound includes
// frounded coefficients and covers either association of multiplication,
// FMA or separate rounded operations. Absolute product retains cancellation
// terms at large absolute projected world coordinates.
const U=2**-24,ERR=32*U/(1-32*U);
const identity=new T.Matrix4();
function clipTransform(P:T.Matrix4,V:T.Matrix4){
 const pf=new T.Matrix4().fromArray(P.elements.map(Math.fround)),vf=new T.Matrix4().fromArray(V.elements.map(Math.fround));
 const real=new T.Matrix4().multiplyMatrices(pf,vf);
 const ap=new T.Matrix4().fromArray(pf.elements.map(Math.abs)),av=new T.Matrix4().fromArray(vf.elements.map(Math.abs));
 const e=new T.Matrix4().multiplyMatrices(ap,av).elements.map(q=>q*ERR+1e-30);
 return {real,error:e};
}
const errWith=(x:Vec,w:Vec,n:number):Vec=>line(x,w,Math.abs(n));

export function woodAperture(g:T.BufferGeometry,c:Perspective,width:number,height:number):DeviceAperture|undefined{
 const attr=g.getAttribute('position');if(!(attr instanceof T.BufferAttribute)||attr.count!==192||width<320||height<240)return;
 const {real:m,error}=clipTransform(c.projectionMatrix,c.matrixWorldInverse),dx=4/width,dy=4/height;
 const ex=vec(error,0),ey=vec(error,1),ew=vec(error,3);
 const q=new T.Vector4(),box=[Infinity,Infinity,-Infinity,-Infinity];
 for(let i=0;i<attr.count;i++){
  const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
  q.set(x,y,z,1).applyMatrix4(m);
  const bound=(k:Vec)=>k[3]+k[0]*Math.abs(x)+k[1]*Math.abs(y)+k[2]*Math.abs(z);
  const dw=bound(ew),fx=bound(ex),fy=bound(ey),a=q.w-dw,b=q.w+dw;
  if(!q.toArray().every(Number.isFinite)||a<=.08)return;
  const xn=q.x-fx,xp=q.x+fx,yn=q.y-fy,yp=q.y+fy;
  box[0]=Math.min(box[0],xn/a-dx,xn/b-dx);box[1]=Math.min(box[1],yn/a-dy,yn/b-dy);
  box[2]=Math.max(box[2],xp/a+dx,xp/b+dx);box[3]=Math.max(box[3],yp/a+dy,yp/b+dy);
 }
 if(box[0]>1||box[2]<-1||box[1]>1||box[3]<-1)return;
 return {left:Math.max(-1,box[0]),right:Math.min(1,box[2]),bottom:Math.max(-1,box[1]),top:Math.min(1,box[3])};
}
export function aperturePlanes(p:T.Matrix4,a:DeviceAperture,view:T.Matrix4=identity):readonly Side[]{
 const {real,error}=clipTransform(p,view);
 const x=vec(real.elements,0),y=vec(real.elements,1),z=vec(real.elements,2),w=vec(real.elements,3);
 const ex=vec(error,0),ey=vec(error,1),ez=vec(error,2),ew=vec(error,3);
 const S=(c:Vec,e:Vec,k:number):Side=>({coeff:line(c,w,k),error:errWith(e,ew,k)});
 return [S(x,ex,-a.left),S(neg(x),ex,a.right),S(y,ey,-a.bottom),S(neg(y),ey,a.top),
         S(z,ez,1),S(neg(z),ez,1)];
}
export function disjointWoodBox(planes:readonly Side[],b:readonly [number,number,number,number,number,number]){
 if(!ordered(b))return false;
 return planes.some(({coeff,error})=>{
  const e=error[3]+error[0]*Math.max(Math.abs(b[0]),Math.abs(b[3]))+
   error[1]*Math.max(Math.abs(b[1]),Math.abs(b[4]))+error[2]*Math.max(Math.abs(b[2]),Math.abs(b[5]));
  return bitBound(coeff,...b)+e < -1e-5;
 });
}
/** Unknown material, custom vertex program or non-rigid source is never
 * promoted by its scene name or a guessed bounding sphere. */
export function rigidWoodBlendDisjoint(o:T.Object3D,g:T.BufferGeometry,m:T.Material,c:Perspective,ap:DeviceAperture){
 if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh||o instanceof T.InstancedMesh||o instanceof T.BatchedMesh||
   g instanceof T.InstancedBufferGeometry||o.geometry!==g||o.material!==m||
   !(m instanceof T.MeshBasicMaterial||m instanceof T.MeshStandardMaterial||m instanceof T.MeshPhongMaterial||
     m instanceof T.MeshLambertMaterial)||
   'displacementMap' in m&&m.displacementMap!=null||g.morphAttributes.position?.length||
   'precision' in m&&m.precision&&m.precision!=='highp'||'wireframe' in m&&m.wireframe||
   'defines' in m&&!!m.defines&&typeof m.defines==='object'&&Object.keys(m.defines).length>0||
   m.onBeforeRender!==T.Material.prototype.onBeforeRender||
   o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender||
   m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey)return false;
 const data=g.getAttribute('position');
 if(!(data instanceof T.BufferAttribute)||!data.count||data.itemSize!==3||data.normalized||
    !(data.array instanceof Float32Array)||data.gpuType!==T.FloatType)return false;
 const box=new T.Box3().setFromBufferAttribute(data);
 const modelView=new T.Matrix4().multiplyMatrices(c.matrixWorldInverse,o.matrixWorld);
 return disjointWoodBox(aperturePlanes(c.projectionMatrix,ap,modelView),[...box.min.toArray(),...box.max.toArray()]);
}

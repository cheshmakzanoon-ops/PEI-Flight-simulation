import * as T from 'three';
type Pair=readonly [number,number];
type Source={size:Pair;origin:Pair;step:readonly [Pair,Pair]};
/** Studio-only context fill outside the signed DTM. No new measured pavers or terrain cells. */
export function makeStudioApron(q:Source,d:Float32Array,material:T.Material,planeY=27.58){
 const [rows,cols]=q.size;
 if(d.length!==rows*cols||cols<4||rows<4||!Number.isFinite(planeY))throw Error('invalid local stage apron');
 // Follow the same grid samples as the native perimeter including the four corners once.
 const rim:Pair[]=[];
 for(let x=0;x<cols-1;x++)rim.push([x,0]);
 for(let z=0;z<rows-1;z++)rim.push([cols-1,z]);
 for(let x=cols-1;x>0;x--)rim.push([x,rows-1]);
 for(let z=rows-1;z>0;z--)rim.push([0,z]);
 const [B0,B1]=q.step,[ox,oz]=q.origin;
 const at=(x:number,z:number)=>[ox+B0[0]*x+B0[1]*z,oz+B1[0]*x+B1[1]*z];
 const center=at((cols-1)*.5,(rows-1)*.5);
 const P:number[]=[],uv:number[]=[],indices:number[]=[];
 const n=rim.length, rings=[0,.2,.49,.72,1];
 for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
  const [u,v]=rim[i],q0=rings[j],w=q0*q0*(3-2*q0);
  const [x,z]=at(u,v),xx=x+(x-center[0])*.40*q0,zz=z+(z-center[1])*.40*q0;
  const h=d[v*cols+u]*(1-w)+planeY*w;P.push(xx,h,zz);uv.push(xx,zz);
  if(j<rings.length-1){
   const a=j*n+i,b=j*n+(i+1)%n,c=a+n,e=b+n;
   if(B0[0]*B1[1]-B0[1]*B1[0]>0)indices.push(a,b,c,b,e,c);
   else indices.push(a,c,b,b,c,e);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;mesh.name='Outside surveyed limits: studio context fill';return mesh;
}

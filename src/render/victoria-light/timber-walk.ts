import * as T from 'three';

/** Interior approach only: preserved line of low returns agrees with the
 * timber aisle beside the entrance in the July 2022 references. */
export const WALK={start:2.53,end:8.04,hallHalf:.71,edge:.095,step:.166} as const;
type Point=[number,number,number];
type PointAt=(down:number,across:number)=>number;
const U=WALK.hallHalf+WALK.edge;

export function victoriaTimberWalk(localGround:PointAt):T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined {
 const {start,end,step,hallHalf}=WALK;
 const layers=35,across=[-U,-hallHalf,0,hallHalf,U];
 const ts=Array.from({length:layers+1},(_,i)=>start+(end-start)*i/layers);
 const points=ts.map(t=>across.map(u=>localGround(t,u)));
 if(points.some(q=>q.some(y=>!Number.isFinite(y)||Math.abs(y)>.32)||
   Math.max(...q)-Math.min(...q)>.067))return;
 if(points.some((q,i)=>i>0&&q.some((y,k)=>Math.abs(y-points[i-1][k])>.040)))return;

 const vert:number[]=[],flat:number[]=[],which:number[]=[],indices:number[]=[];
 const ages=[new T.Color(0xb29572),new T.Color(0xab8862),new T.Color(0xc3a782)];
 const colorAt=(role:number,index:number)=>role===0?ages[index%3]:role===1?new T.Color(0x8b7357):new T.Color(0x594b3b);
 const push=(p:Point,t:number,u:number,role:number,n:number)=>{
   const number=vert.length/3,c=colorAt(role,n);
   vert.push(...p);flat.push(c.r,c.g,c.b);which.push(t,u,role);return number;
 };
 const face=(a:[Point,number,number],b:[Point,number,number],c:[Point,number,number],d:[Point,number,number],role:number,n:number)=>{
   const ix=push(...a,role,n),y=push(...b,role,n),z=push(...c,role,n),w=push(...d,role,n);
   indices.push(ix,y,z,ix,z,w);
 };
 const point=(i:number,j:number,lower=false):[Point,number,number]=>{
   const t=ts[i],u=across[j],base=points[i][j];
   // The terminal beyond the pinned aisle is not asserted. The short
   // simulated lap slips into the existing grade rather than ending on a wall.
   const fall=T.MathUtils.smoothstep(t,end-.43,end);
   const fraction=1-T.MathUtils.smoothstep(t,start,start+.35);
   const rise=.045+.043*fraction-.079*fall;
   const edging=(j===0||j===4)?.027*(1-fall):0;
   return [[-t,base+(lower?-.075:rise+edging),u],t,u];
 };
 for(let i=0;i<layers;i++){
   for(let j=0;j<4;j++)face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),j===0||j===3?1:0,Math.floor((ts[i]-start)/step));
   face(point(i,0,true),point(i+1,0,true),point(i+1,0),point(i,0),2,0);
   face(point(i+1,4,true),point(i,4,true),point(i,4),point(i+1,4),2,0);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vert,3));
 g.setAttribute('color',new T.Float32BufferAttribute(flat,3));
 g.setAttribute('timberCoord',new T.Float32BufferAttribute(which,3));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.90,metalness:0});
 m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 timberCoord; varying vec3 vTimber;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvTimber=timberCoord;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vTimber;
 float timberHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 `).replace('#include <color_fragment>',`#include <color_fragment>
 if(vTimber.z<1.5){
   vec2 uv=vTimber.xy-vec2(${start},0.);
   float j=uv.x/${step}, pitch=fwidth(j);
   float seam=1.-smoothstep(.019,.019+max(.010,pitch*.65),abs(fract(j+.5)-.5));
   float px=fwidth(uv.y),gx=fwidth(uv.x);
   float row=floor(j),g=timberHash(vec2(floor(uv.y*2.7),floor(uv.x*117.)+row));
   float across=1.-smoothstep(.02,.080,vTimber.z);
   float grains=(g-.5)*(.14-.09*across)*(1.-smoothstep(.004,.019,gx))*(1.-smoothstep(.03,.13,px));
   diffuseColor.rgb*=1.+grains-.28*seam*across*(1.-smoothstep(.18,.86,pitch));
 }
 `);
 };
 m.customProgramCacheKey=()=> 'victoria-approach-timber-v1';
 const mesh=new T.Mesh(g,m);mesh.name='Victoria Seaport Museum · timber approach';return mesh;
}

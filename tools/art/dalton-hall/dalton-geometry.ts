import * as THREE from 'three';
import {neutralRoofEdge,neutralRoofHeight,neutralRoofTriangles,type RoofPlane} from '../../../src/render/neutral-roof.ts';
type XZ={x:number;z:number};
type Corner={xz:XZ; toe:number};
type Options={corners:readonly Corner[];planes:readonly RoofPlane[]};
const zero:Readonly<XZ>={x:0,z:0};
const area=(a:XZ,b:XZ,c:XZ)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
/** Survey-seated author scaffold. Same ground plan; no generic roof or façade windows. */
export function emitDaltonSurveyBody({corners,planes}:Options) {
 if(corners.length!==31||planes.length!==4||corners.some(c=>!Number.isFinite(c.toe+c.xz.x+c.xz.z))||planes.some(p=>p.length!==3||p.some(v=>!Number.isFinite(v))))throw Error('unknown Dalton survey shape');
 const ring=corners.map(c=>c.xz);
 const ear=THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(p.x,-p.z)),[]);
 const roof:number[]=[],wall:number[]=[],slateUV:number[]=[],brickUV:number[]=[];
 const h=(a:XZ)=>neutralRoofHeight(a,zero,planes);
 let wallU=0;
 const winding=ring.reduce((s,a,i)=>{const b=ring[(i+1)%ring.length];return s+(a.x*b.z-b.x*a.z);},0);
 if(Math.abs(winding)<600)throw Error('collapsed survey boundary');
 function top(p:XZ,frame:readonly [number,number]){
  const [gx,gz]=frame;
  const l=Math.hypot(gx,gz), pitch=Math.hypot(1,l);
  roof.push(p.x,h(p),p.z);
  slateUV.push((-gz*p.x+gx*p.z)/l,(gx*p.x+gz*p.z)*pitch/l);
 }
 for(const f of ear){
  const face=[ring[f[0]],ring[f[1]],ring[f[2]]] as [XZ,XZ,XZ];
  for(const [a,b,c] of neutralRoofTriangles(face,zero,planes)){
   const mid={x:(a.x+b.x+c.x)/3,z:(a.z+b.z+c.z)/3};
   const plane=planes.reduce((lo,cur)=>neutralRoofHeight(mid,zero,[cur])<neutralRoofHeight(mid,zero,[lo])?cur:lo);
   const frame=plane.slice(1) as [number,number];
   if(Math.hypot(...frame)<.10)throw Error('unknown flat facet in Dalton hipped shell');
   if(area(a,b,c)<0){top(a,frame);top(b,frame);top(c,frame);}
   else{top(a,frame);top(c,frame);top(b,frame);}
  }
 }
 function brick(a:XZ,y:number,u:number){wall.push(a.x,y,a.z);brickUV.push(u,y);}
 for(let i=0;i<ring.length;i++){
  const j=(i+1)%ring.length, a=ring[i],b=ring[j],ys=corners[i].toe,ye=corners[j].toe;
  const width=Math.hypot(b.x-a.x,b.z-a.z);
  if(width<=.04)throw Error('invalid wall edge');
  const points=neutralRoofEdge(a,b,zero,planes);
  for(let k=1;k<points.length;k++){
   const L=points[k-1],R=points[k],dp=(q:XZ)=>Math.hypot(q.x-a.x,q.z-a.z);
   const ul=dp(L),ur=dp(R),fl=lerp(ys,ye,ul/width),fr=lerp(ys,ye,ur/width),hl=h(L),hr=h(R);
   if(Math.min(hl-fl,hr-fr)<=8)throw Error('roof or wall collapsed into physical site');
   const l=wallU+ul,r=wallU+ur;
   const quad:[[XZ,number,number],[XZ,number,number],[XZ,number,number],[XZ,number,number]]=[[L,fl,l],[R,fr,r],[R,hr,r],[L,hl,l]];
   const indexes=winding>0?[0,2,1,0,3,2]:[0,1,2,0,2,3];
   for(const n of indexes)brick(...quad[n]);
  }
  wallU+=width;
 }
 function mesh(P:number[],uv:number[],name:string){
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.name=name;
   return g;
 }
 return {slate:mesh(roof,slateUV,'Dalton surveyed hip'),side:mesh(wall,brickUV,'Dalton original plan and seat')};
}

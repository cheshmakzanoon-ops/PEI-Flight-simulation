/** Private Cape contact compatibility experiment. Not used by the shipped app. */
import {CoastalGrid,facet,GROUND_LIFT,type MeshSurveySpec} from '../../../src/sim/coastal-terrain.ts';

type Extent=Readonly<{left:number;right:number;top:number;bottom:number}>;
type ReadHeight=(x:number,z:number)=>number;
const SIDE=65, MASTER=193, DELTA_COUNT=4225, INPUT_BYTES=12675;
const SPEC=Object.freeze({id:'cape-bear-contact-prospect',tileX:25,tileZ:20,firstX:37,firstZ:86,cellsX:4,cellsZ:4,sub:16,
 relativeToParent:true,sparseRelative:true,sha256:'0e8204fc1d4708a5e647702bd43dbdceafeea287a11dab576d43002370a70c1b'} satisfies MeshSurveySpec);
const MAX_RADIUS_M=217.7;
/** Constructor for already authenticated source bytes. Read-only and local. */
export class PrivateCapeContactField {
 readonly grid:CoastalGrid;
 private readonly samePrecisionStock:CoastalGrid;
 private readonly weights:Uint8Array;
 private readonly xz:readonly [number,number,number,number];
 constructor(ext:Extent,grade:ArrayBuffer,master:ArrayBuffer,atlas:ReadHeight){
  if(grade.byteLength!==INPUT_BYTES||master.byteLength!==723)throw Error('Cape contact packet lengths changed');
  const g=new DataView(grade),weight=new DataView(master),delta=new Int16Array(DELTA_COUNT);
  const w=this.weights=new Uint8Array(MASTER*MASTER);
  for(let i=0;i<delta.length;i++){
   const x=i%SIDE,z=Math.floor(i/SIDE),d=g.getInt16(i*2,true),r=g.getUint8(DELTA_COUNT*2+i);
   if(d < -51 || d >369 || (d!==0&&r===0) || ((x===0||x===64||z===0||z===64)&&(d!==0||r!==0)))
    throw Error('Cape contact packet crosses signed visual support');
   delta[i]=d;
  }
  let last=-1;
  for(let o=0;o<master.byteLength;o+=3){
   const i=weight.getUint16(o,true),a=weight.getUint8(o+2),x=i%MASTER,z=Math.floor(i/MASTER);
   if(i<=last||i>=w.length||!a||x===0||x===MASTER-1||z===0||z===MASTER-1)throw Error('Cape contact mask crosses signed support');
   w[i]=a;last=i;
  }
  this.grid=new CoastalGrid(ext,{spec:SPEC,samples:delta,renderWeights:new Uint8Array(grade,DELTA_COUNT*2)},atlas);
  this.samePrecisionStock=new CoastalGrid(ext,{spec:SPEC,samples:new Int16Array(DELTA_COUNT)},atlas);
  const {x0,x1,z0,z1}=this.grid;
  const position=[x0,x1,z0,z1,this.grid.stepX,this.grid.stepZ];
  const profiles=[
   [56850.153758418324,57067.76200246969,55028.34558426995,55237.67489783246,3.4001288133025156,3.2707705244142837],
   [56850.15375841835,57067.76200246972,55028.34558426995,55237.67489783246,3.4001288133025165,3.2707705244142837]
  ];
  if(!profiles.some(g=>g.every((v,i)=>position[i]===v))||x1-x0>MAX_RADIUS_M||z1-z0>MAX_RADIUS_M)
   throw Error('Cape archived inputs are not registered to this terrain: '+JSON.stringify(position));
  this.xz=[x0,z0,x1,z1];
 }
 height(x:number,z:number,stock:number,covered:boolean,runway:boolean):number {
  const [X,Z,U,V]=this.xz;
  if(!covered||runway||!(x>=X&&x<=U&&z>=Z&&z<=V))return stock;
  const dx=this.grid.stepX,dz=this.grid.stepZ,u=(x-X)/dx,v=(z-Z)/dz;
  const y=this.grid.localHeight(u,v)+GROUND_LIFT,old=this.samePrecisionStock.localHeight(u,v)+GROUND_LIFT;
  const wx=Math.min(MASTER-1,3*u),wz=Math.min(MASTER-1,3*v),i=Math.min(MASTER-2,Math.floor(wx)),j=Math.min(MASTER-2,Math.floor(wz)),k=j*MASTER+i;
  const w=this.weights,held=facet(wx-i,wz-j,w[k],w[k+1],w[k+MASTER],w[k+MASTER+1])/255;
  if(held===1)return y;
  const delta=y-old;
  if(delta===0&&held===0)return stock;
  return stock+(delta+held*(old-stock));
 }
}

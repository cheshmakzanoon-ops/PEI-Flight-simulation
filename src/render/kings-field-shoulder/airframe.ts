import {PINS} from './pins.ts';
export interface FieldPose {x:number;y:number;z:number;speed:number;status:string}
const origin=PINS.stockOrigin;
const grid={left:64194.432,top:17296.737,width:54.402045,height:52.332277};
const cells=PINS.rows.map(([i,j])=>[grid.left+(i-60)*grid.width,grid.top+(j-37)*grid.height] as const);
const maxHeight=20; // The signed physical transition is at most 19.257469 m; see the continuous bound in the Standard replay kit.
function insideSegment(ax:number,az:number,bx:number,bz:number,l:number,t:number,r:number,b:number){
 let lo=0,hi=1;
 for(const [a,v,min,max] of [[ax,bx-ax,l,r],[az,bz-az,t,b]]){
  if(!v){if(a<min||a>max)return false;continue;}
  const t0=(min-a)/v,t1=(max-a)/v;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>hi)return false;
 }
 return true;
}
/** Conservative swept check: allow conversion to original physics only when the whole possible step is clear, never from its last center alone. */
export function safeFieldDismiss(before:FieldPose,after:FieldPose=before){
 if(![before.x,before.y,before.z,before.speed,after.x,after.y,after.z,after.speed].every(Number.isFinite))return false;
 // Twelve substeps at 90Hz are the hard app maximum. The reserve also covers a meter of gear/roundoff and 20m/s wind.
 if(before.speed<0||after.speed<0||before.speed>160||after.speed>160)return false;
 const buffer=1+(Math.max(before.speed,after.speed)+20)*12/90;
 if(before.status==='flying'&&after.status==='flying'&&Math.min(before.y,after.y)>maxHeight+1.40+5+buffer)return true;
 for(const [x,z] of cells)if(insideSegment(before.x,before.z,after.x,after.z,x-buffer,z-buffer,x+grid.width+buffer,z+grid.height+buffer))return false;
 return true;
}
export function inFieldBox(x:number,z:number){
 return x>=64194.4&&x<=64412.1&&z>=17296.7&&z<=17506.1;
}
export function approachReady(p:FieldPose,stock:number){return p.status==='flying'&&Number.isFinite(p.y)&&Number.isFinite(stock)&&p.y-stock>=35&&safeFieldDismiss(p);}
export const local=(x:number,z:number)=>[x-origin[0],z-origin[2]] as const;
export interface FieldRoster {stems:Float32Array;shapes:Float32Array;revision:number;total:number;original:number}
export function fieldClearance(){
 let previous:FieldRoster|undefined,ok=false;
 return (v:FieldRoster)=>{
  if(!v||!Number.isInteger(v.total)||v.total<1||v.total>120000||v.total*3>v.stems.length||v.total*4>v.shapes.length)return false;
  if(previous&&v.total===previous.total&&v.original===previous.original&&v.revision===previous.revision&&v.stems===previous.stems&&v.shapes===previous.shapes)return ok;
  let good=true;
  for(let i=0;i<v.total;i++){
   const x=v.stems[3*i],z=v.stems[3*i+2],height=v.shapes[4*i],width=v.shapes[4*i+1],reach=2*height+.6*width+.25;
   if(!Number.isFinite(x+z+reach)||height<0||width<0){good=false;break;}
   if(x+reach<64194.4||x-reach>64412.1||z+reach<17296.7||z-reach>17506.1)continue;
   if(cells.some(([l,t])=>Math.hypot(Math.max(0,l-x,x-l-grid.width),Math.max(0,t-z,z-t-grid.height))<=reach)){good=false;break;}
  }
  previous={...v};ok=good;return good;
 };
}

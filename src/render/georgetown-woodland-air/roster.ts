import {treeRandom} from '../../sim/tree-layout.ts';
import {FOREST_CELL_MASK} from './cells.ts';
const X=4176,Z=2864,W=48,maxRoots=1281;
export function memberAt(x:number,z:number,variant:number,tone:number){
 const gx=Math.floor(x/12),gz=Math.floor(z/12),i=gx-X,k=gz-Z;
 if(i<0||i>=W||k<0||k>=W)return -1;
 const n=k*W+i;if(!((FOREST_CELL_MASK[n>>>5]>>>(n&31))&1))return -1;
 const t=treeRandom(gx,gz,43),v=t<.15?3:t<.36?2:t<.68?1:0;
 return Math.fround((gx+treeRandom(gx,gz,11))*12)===x&&Math.fround((gz+treeRandom(gx,gz,84))*12)===z&&
   variant===v&&tone===Math.fround(.79+treeRandom(gx,gz,21)*.45)?n:-1;
}
export interface ForestSlots {stems:Float32Array;shapes:Float32Array;original:number;total:number;revision:number}
export interface Versions {stem:number;shape:number;hedge:number}
/** Inspect the immutable generator keys only on an actual source rewrite.
 * A standalone version bump without a new original roster is a failed lease, not permission to accept new inputs.
 * Observe original prefix; the hedge suffix can never enter the shader's slot mask. */
export class ForestRosterLock {
 private epoch?:{r:number;end:number;count:number;v:Versions;stems:Float32Array;shapes:Float32Array;n:number};
 private readonly seen=new Uint32Array(72);
 scans=0;
 check(p:ForestSlots,v:Versions):number|undefined{
  const e=this.epoch;
  if(!Number.isSafeInteger(p.revision)||!Number.isSafeInteger(p.original)||!Number.isSafeInteger(p.total)||
    p.original<0||p.original>p.total||p.total>45000||p.stems.length!==135000||p.shapes.length!==180000)return;
  if(e&&(p.stems!==e.stems||p.shapes!==e.shapes||p.revision<e.r))return;
  if(e&&p.revision===e.r)return e.end===p.original&&e.count===p.total&&v.stem===e.v.stem&&v.shape===e.v.shape&&v.hedge===e.v.hedge?e.n:undefined;
  this.seen.fill(0);this.scans++;let n=0;
  for(let i=0;i<p.original;i++){
   const x=p.stems[3*i],z=p.stems[3*i+2];if(x<50112||x>50688||z<34368||z>34944)continue;
   const j=memberAt(x,z,p.shapes[4*i+2],p.shapes[4*i+3]),y=p.stems[3*i+1],h=p.shapes[4*i],w=p.shapes[4*i+1];
   if(j<0||!Number.isFinite(y)||!Number.isFinite(h)||!Number.isFinite(w)||h<2||h>32||w<=0||w>38||y<0||y>32||!Number.isFinite(x)||!Number.isFinite(z))return;
   // Authored stock width before two independent Float32 writes, including
   // the original streamed stand-height route, never a moved/resized replacement tree.
   const ratio=.83+treeRandom(Math.floor(x/12),Math.floor(z/12),9)*.35;
   if(Math.abs(w-h*ratio)>0.000008)return;
   const word=j>>>5,bit=1<<(j&31);if(this.seen[word]&bit)return;this.seen[word]|=bit;n++;
  }
  if(n>maxRoots)return;
  this.epoch={r:p.revision,end:p.original,count:p.total,v:{...v},stems:p.stems,shapes:p.shapes,n};return n;
 }
}

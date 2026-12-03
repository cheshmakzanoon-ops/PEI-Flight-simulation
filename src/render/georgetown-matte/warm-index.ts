/** The current original indexed School draw omits only the old Church proxy.
 * Tile source positions and all six native attribute layouts remain intact. */
import {BufferAttribute,type BufferGeometry} from 'three';
import {baseRows,matteRows,sha,visibleWalls} from './geometry.ts';
const church=[14070,14136] as const;
const oldRows=baseRows-(church[1]-church[0]);
const oldPin='3650b47bd283d708f4c67f277577dcc574234b6a8b554741ab4be3af113f23be';
const omit=(v:number)=>visibleWalls.some(([from,to])=>v>=from&&v<to);
const toBytes=(a:Uint16Array)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength).slice();
const originalRaw=(i:number)=>i<church[0]?i:i+church[1]-church[0];
export function deriveWarmIndex(input:Uint16Array){
 if(!(input instanceof Uint16Array)||input.length!==oldRows||!input.every((v,i)=>v===originalRaw(i)))return;
 const result=new Uint16Array(oldRows-12+matteRows);
 let pos=0;
 for(const v of input)if(!omit(v))result[pos++]=v;
 if(pos!==oldRows-12)return;
 for(let v=0;v<matteRows;++v)result[pos++]=baseRows+v;
 return result;
}
export async function qualifyWarmIndex(g:BufferGeometry,permit:()=>boolean){
 const ix=g.index;
 if(!(ix instanceof BufferAttribute)||!(ix.array instanceof Uint16Array)||ix.itemSize!==1||ix.normalized||ix.count!==oldRows||
    g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||!permit())return;
 const values=ix.array,version=ix.version,stable=()=>permit()&&g.index===ix&&ix.array===values&&ix.version===version&&
   ix.count===oldRows&&ix.itemSize===1&&!ix.normalized&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity;
 const data=toBytes(values),out=deriveWarmIndex(new Uint16Array(data.buffer));
 if(!out||await sha(data)!==oldPin||!stable())return;
 return {index:out,current:stable,original:ix};
}

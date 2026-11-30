import {createHash} from 'node:crypto';
import {BufferAttribute,BufferGeometry,FloatType,InstancedBufferAttribute,InstancedBufferGeometry,StaticDrawUsage} from 'three';
import {Q18} from './owner.generated.ts';
const H=(bytes:Uint8Array)=>createHash('sha256').update(bytes).digest('hex');
const expectedNames=Object.keys(Q18.lanes).sort().join(',');
type Witness=Readonly<{tile:string;source:string;matrix:readonly number[];vertexShaderSHA256:string;fragmentShaderSHA256:string;available:boolean}>;
/** CPU tag table for a future original-only proof. It cannot replace a
 * material, draw or change any state. Never import this from the player. */
export function prepareQueensOrdinaryProof(g:BufferGeometry,w:Witness){
 if(w.tile!==Q18.tile||w.source!==Q18.exactChunkSHA256||!w.available||
    w.matrix.length!==16||!Q18.stockMatrix.every((x,i)=>w.matrix[i]===x)||
    w.vertexShaderSHA256!==Q18.stockProgram.vertex||w.fragmentShaderSHA256!==Q18.stockProgram.fragment||
    g instanceof InstancedBufferGeometry||g.index||g.getIndirect()||Object.keys(g.morphAttributes).length||g.groups.length||g.drawRange.count!==Infinity||g.drawRange.start!==0||
    Object.keys(g.attributes).sort().join(',')!==expectedNames)return;
 for(const [key,rule]of Object.entries(Q18.lanes)){
  const a=g.getAttribute(key);
  if(!(a instanceof BufferAttribute)||a instanceof InstancedBufferAttribute||a.normalized||a.gpuType!==FloatType||a.usage!==StaticDrawUsage||a.version!==0||a.count!==rule.count||a.itemSize!==rule.itemSize||
   a.array.constructor.name!==rule.type||H(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))!==rule.sha)return;
 }
 const face=g.getAttribute('facadeStyle'),town=g.getAttribute('townWallFit'),top=g.getAttribute('topFlag'),normal=g.getAttribute('normal');
 const glyphs=new Uint16Array(Q18.vertexCount);
 let count=0;
 for(const r of Q18.rows){
  const [a,b]=r.span;
  for(let i=a;i<b;i++){
   if(face.getX(i)!==0||town.getX(i)!==0||town.getY(i)!==0||town.getZ(i)!==0)return;
  }
  for(const [start,end]of r.pairs){
   if(start<a||end>b||end!==start+6||start%3||glyphs.subarray(start,end).some(v=>v!==0))return;
   for(let i=start;i<end;i++){
    if(top.getX(i)!==0||Math.abs(normal.getY(i))>.006)return;
    glyphs[i]=r.row+1;
   }
   count++;
  }
 }
 if(count!==110)return;
 return Object.freeze({tag:new BufferAttribute(glyphs,1,false),pairedWallCount:count,
  scope:'detached CPU role readiness only, current seven CPU stock lanes unmodified; caller shader digest labels only'});
}

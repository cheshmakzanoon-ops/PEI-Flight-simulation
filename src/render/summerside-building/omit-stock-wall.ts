/** Detached render adapter. This does not opt into or start the artwork. */
import {BufferAttribute,BufferGeometry,StaticDrawUsage} from 'three';
import {SOURCE_264 as S} from './signed-stock-facade.ts';
import {CASES} from './cohort-indices.generated.ts';
const sha=async(w:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',w)),x=>x.toString(16).padStart(2,'0')).join('');
const ordinary=(g:BufferGeometry)=>g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.groups.length&&
 g.getIndirect()===null&&!Object.keys(g.morphAttributes).length;
type Owner={geometry:BufferGeometry;current:()=>boolean;tile:string;ordinal:number;row:string;chunk:string;matrix:readonly number[]};
export type Intake=(p:{kind:string;ok:boolean;facts?:unknown})=>void;
export async function exactStockWallOmission(o:Owner,report:Intake=()=>{}){
 const g=o.geometry,p=g.getAttribute('position'),f=g.getAttribute('topFlag'),sourceIndex=g.index;
 const index=sourceIndex?.array,indexVersion=sourceIndex?.version;
 const indexKind=!sourceIndex||sourceIndex instanceof BufferAttribute&&index instanceof Uint32Array&&sourceIndex.itemSize===1&&!sourceIndex.normalized&&sourceIndex.usage===StaticDrawUsage;
 const facts={tile:o.tile===S.tile,ordinal:o.ordinal===S.ordinal,row:o.row===S.sourceRow,chunk:o.chunk===S.chunk,
  ownerTranslation:o.matrix.length===S.localM.length&&S.localM.every((x,i)=>Object.is(x,o.matrix[i])),
  shaAPI:!!globalThis.crypto?.subtle,current:o.current(),indexAndRanges:ordinary(g)&&indexKind,typedPosition:p instanceof BufferAttribute&&p.array instanceof Float32Array,
  typedRoof:f instanceof BufferAttribute&&f.array instanceof Float32Array,validArity:p?.itemSize===3&&f?.itemSize===1&&p.count===f.count,
  ownerCount:!!p&&p.count===69906,staticWrite:p instanceof BufferAttribute&&f instanceof BufferAttribute&&p.usage===StaticDrawUsage&&f.usage===StaticDrawUsage};
 const ready=Object.values(facts).every(Boolean);
 report({kind:'original-omission-layout',ok:ready,facts:{...facts,matrix:o.matrix,glyphCount:p?.count,indexCount:g.index?.count,
  range:[g.drawRange.start,Number.isFinite(g.drawRange.count)?g.drawRange.count:'Infinity'],morph:Object.keys(g.morphAttributes),groups:g.groups.length}});
 if(!ready||!(p instanceof BufferAttribute)||!(f instanceof BufferAttribute))return;
 const positions=p.array,flags=f.array,n=p.count,pa=p.version,fa=f.version;
 const valid=()=>o.current()&&ordinary(g)&&g.index===sourceIndex&&sourceIndex?.array===index&&sourceIndex?.version===indexVersion&&
  g.getAttribute('position')===p&&g.getAttribute('topFlag')===f&&p.array===positions&&f.array===flags&&
  p.version===pa&&f.version===fa&&S.starts.every(k=>flags[k]===0&&flags[k+1]===0&&flags[k+2]===0);
 const live=valid();
 report({kind:'original-exact-rendered-wall-roof-zero',ok:live,facts:{flags:S.starts.map(k=>[flags[k],flags[k+1],flags[k+2]])}});
 if(!live)return;
 const view=positions.subarray(S.range[0]*3,S.range[1]*3),payload=new Uint8Array(view.buffer,view.byteOffset,view.byteLength).slice();
 const hash=await sha(payload),verified=hash===S.positions&&valid();
 report({kind:'current-original-s264-live-position-scope',ok:verified,facts:{hash,bytes:payload.length}});
 if(!verified)return;
 const sourceDigest=index?await sha(new Uint8Array(index.buffer,index.byteOffset,index.byteLength).slice()):null;
 const shape=CASES.find(k=>k.priorSha===sourceDigest&&k.prior===(sourceIndex?.count??n));
 report({kind:'current-unchanged-wharf-station-cohort-index',ok:!!shape&&valid(),facts:{hash:sourceDigest,mode:shape?.id,rows:sourceIndex?.count??n}});
 if(!shape||!valid())return;
 const E=new Uint32Array(shape.out),target=new Set<number>();
 for(const k of S.starts)for(let q=0;q<3;q++)target.add(k+q);
 let i=0,j=0;
 for(let at=0;at<shape.prior;at++){
  const k=index?index[at]:at;
  if(target.has(k)){j++;continue;}
  E[i++]=k;
 }
 const fromExact=await sha(new Uint8Array(E.buffer))===shape.outSha;
 if(i!==E.length||j!==target.size||!fromExact||!valid())return;
 return {index:new BufferAttribute(E,1),valid,shape};
}

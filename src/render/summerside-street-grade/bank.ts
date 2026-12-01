/** Compose only the unchanged registered road with the exact five replacement banks. */
import {BufferAttribute,BufferGeometry,StaticDrawUsage} from 'three';
const bankNames=['P','N','C','roadSurface','crossingSlot'] as const;
type Key=typeof bankNames[number];
type AttributeBank=Float32Array|Int8Array|Uint8Array;
type WordKeys=Readonly<{prior:string;prefix:string;replacement:string;suffix:string;composed:string}>;
const layout={
 P:{attr:'position',size:3,Kind:Float32Array,normalized:false},
 N:{attr:'normal',size:3,Kind:Float32Array,normalized:false},
 C:{attr:'color',size:3,Kind:Float32Array,normalized:false},
 roadSurface:{attr:'roadSurface',size:2,Kind:Int8Array,normalized:true},
 crossingSlot:{attr:'crossingSlot',size:1,Kind:Uint8Array,normalized:false}
}as const;
const hash=async(a:AttributeBank)=>{
 const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength).slice();
 const r=await crypto.subtle.digest('SHA-256',b);
 return Array.from(new Uint8Array(r),q=>q.toString(16).padStart(2,'0')).join('');
};
const carry=(p:AttributeBank)=>new Uint8Array(p.buffer,p.byteOffset,p.byteLength);
export type Trial=Readonly<{rows:number;cut:readonly[number,number];replacementRows:number;
 sha:Readonly<Record<Key,WordKeys>>}>;
const plain=(o:BufferGeometry)=>!o.index&&!o.groups.length&&o.drawRange.start===0&&o.drawRange.count===Infinity&&
 !Object.keys(o.morphAttributes).length&&o.getIndirect()===null&&Object.keys(o.attributes).length===5;
export async function prepareStreetSurface(old:BufferGeometry,receive:Readonly<Record<Key,AttributeBank>>,t:Trial,current:()=>boolean){
 const [lo,hi]=t.cut;
 if(!globalThis.crypto?.subtle||!current()||!plain(old)||[lo,hi,t.rows,t.replacementRows].some(x=>!Number.isSafeInteger(x)||x%3)||
  lo<0||hi<=lo||hi>t.rows||t.replacementRows<3||t.replacementRows>1500)return;
 const leases=bankNames.map(k=>{
  const l=layout[k],o=old.getAttribute(l.attr),v=receive[k];
  if(!(o instanceof BufferAttribute)||!(o.array instanceof l.Kind)||!(v instanceof l.Kind)||o.normalized!==l.normalized||o.usage!==StaticDrawUsage||
   o.itemSize!==l.size||o.count!==t.rows||v.length!==t.replacementRows*l.size)return;
  const oldWords=o.array as AttributeBank;
  return {l,o,k,oldWords,version:o.version,v:v.slice() as AttributeBank};
 });
 if(leases.some(x=>!x))return;
 const bb=old.boundingBox,bs=old.boundingSphere;
 const bound=()=>current()&&plain(old)&&old.boundingBox===bb&&old.boundingSphere===bs&&leases.every(p=>p&&old.getAttribute(p.l.attr)===p.o&&
  p.o.array===p.oldWords&&p.o.version===p.version&&p.o.normalized===p.l.normalized&&p.o.itemSize===p.l.size&&p.o.usage===StaticDrawUsage);
 const cooked=await Promise.all(leases.map(async p0=>{
  const p=p0!,c=t.sha[p.k],s=p.l.size,a=p.oldWords,pre=a.subarray(0,lo*s),post=a.subarray(hi*s);
  const [z,first,last,own]=await Promise.all([hash(a),hash(pre),hash(post),hash(p.v)]);
  if(z!==c.prior||first!==c.prefix||last!==c.suffix||own!==c.replacement)return;
  // Existing mapped paint may neither be moved nor invented, even if a
  // caller were to submit otherwise internally self-consistent digests.
  if(p.k==='crossingSlot'&&(!a.subarray(lo,hi).every(x=>x===0)||!p.v.every(x=>x===0)))return;
  if(p.k==='roadSurface'&&!p.v.every((x,i)=>i%2?x===64:x>=-127&&x<=127))return;
  const comb=new p.l.Kind((t.rows-hi+lo+t.replacementRows)*s);
  carry(comb).set(carry(pre),0);carry(comb).set(carry(p.v),pre.byteLength);carry(comb).set(carry(post),pre.byteLength+p.v.byteLength);
  if(await hash(comb)!==c.composed)return;
  return {l:p.l,comb};
 }));
 if(!bound()||cooked.some(x=>!x))return;
 const g=new BufferGeometry();
 for(const p0 of cooked){const p=p0!;g.setAttribute(p.l.attr,new BufferAttribute(p.comb,p.l.size,p.l.normalized));}
 g.computeBoundingBox();g.computeBoundingSphere();
 return {geometry:g,current:bound,dispose(){g.dispose();}};
}

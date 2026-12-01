import {BufferAttribute,BufferGeometry,StaticDrawUsage,DataTexture,FloatType,RGBAFormat,NearestFilter,NoColorSpace,Vector3,
 type Sphere,type Mesh}from 'three';
import {ART}from './asset.generated.ts';
import {ATTR,PART}from './skin.ts';
export const safe=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
export const keys=['position','normal','color','uv','topFlag','facadeStyle']as const;
type AttrName=typeof keys[number];
const bytes=(a:ArrayBufferView)=>{if(!(a.buffer instanceof ArrayBuffer))throw Error('not copied stock buffers');
 return new Uint8Array(a.buffer,a.byteOffset,a.byteLength);};
export const sha=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
export const layout=(g:BufferGeometry)=>!g.groups.length&&!g.indirect&&!Object.keys(g.morphAttributes).length&&g.drawRange.start===0&&g.drawRange.count===Infinity;
const equal=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.prototype.every.call(a,(q,i)=>q===b[i]);
const plain=(a:unknown,size:number,n:number,kind:typeof Float32Array|typeof Uint8Array|typeof Uint16Array,originalVersion=0):a is BufferAttribute=>
 a instanceof BufferAttribute&&a.array instanceof kind&&a.array.buffer instanceof ArrayBuffer&&a.array.length===n*size&&
 a.itemSize===size&&a.count===n&&!a.normalized&&a.usage===StaticDrawUsage&&a.version===originalVersion;
const size:Record<AttrName,number>={position:3,normal:3,color:3,uv:2,topFlag:1,facadeStyle:1};
export async function takeExactBytes(body:ReadableStream<Uint8Array>|null,n:number){
 if(body===null||!Number.isSafeInteger(n)||n<=0||n>ART.rawBytes)return;
 const q=new Uint8Array(n),r=body.getReader();let used=0;
 try{
  while(true){
   const a=await r.read();
   if(a.done)return used===n?q:undefined;
   if(a.value.length>n-used){void r.cancel().catch(()=>{});return;}
   q.set(a.value,used);used+=a.value.length;
  }
 }catch{return;}
 finally{r.releaseLock();}
}
export function canonicalOldE(){
 const r=new Uint16Array(ART.oldIndexed);let k=0;
 for(let i=0;i<ART.old;i++){
  if((i>=13584&&i<13641)||(i>=26535&&i<26577))continue;
  r[k++]=i;
 }
 if(k!==r.length)throw Error('wrong old Standard index scope');
 return r;
}
export function originalStyledIds(){
 const r=new Uint16Array(ART.old);
 for(const [a,b,q]of ART.activeRows)r.fill(q,a,b);
 return r;
}
type Asset={raw:Uint8Array<ArrayBuffer>;part:(k:keyof typeof ART.parts)=>Uint8Array<ArrayBuffer>};
export async function decodeExteriors(packet:Uint8Array<ArrayBuffer>,current:()=>boolean):Promise<Asset|undefined>{
 try{
  if(!safe(current)||!globalThis.crypto?.subtle||packet.length!==ART.wireBytes)return;
  const sealed=packet.slice();
  if(await sha(sealed)!==ART.wireSHA||!safe(current))return;
  const raw=await takeExactBytes(new Blob([sealed]).stream().pipeThrough(new DecompressionStream('gzip')),ART.rawBytes);
  if(!raw||!safe(current)||await sha(raw)!==ART.rawSHA)return;
  const part=(k:keyof typeof ART.parts)=>{const p=ART.parts[k];return raw.slice(p.off,p.off+p.bytes);};
  const all=await Promise.all(Object.entries(ART.parts).map(async([k,p])=>p.sha===await sha(part(k as keyof typeof ART.parts))));
  if(!all.every(Boolean)||!safe(current))return;
  return {raw,part};
 }catch{return;}
}
const stamp=(q:BufferAttribute)=>[q,q.array,q.version,q.itemSize,q.count,q.normalized,q.usage,q.gpuType] as const;
const vec=(x:Sphere|null)=>x?[...x.center.toArray(),x.radius]:[];
const tableIntact=(t:DataTexture,word:Float32Array,w:number,h:number)=>t.image.data===word&&t.image.width===w&&t.image.height===h&&
 t.format===RGBAFormat&&t.type===FloatType&&t.colorSpace===NoColorSpace&&!t.flipY&&!t.generateMipmaps&&t.magFilter===NearestFilter&&t.minFilter===NearestFilter;
const sameValues=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
function texture(a:Uint8Array<ArrayBuffer>,w:number,h:number){
 const raw=new Float32Array(a.buffer);
 if(raw.length!==w*h*4||!raw.every(Number.isFinite))throw Error('malformed immutable material strip');
 const t=new DataTexture(raw,w,h,RGBAFormat,FloatType);t.magFilter=t.minFilter=NearestFilter;t.flipY=false;
 t.generateMipmaps=false;t.colorSpace=NoColorSpace;t.needsUpdate=true;
 return {t,raw};
}
export async function buildTwoExteriors(original:BufferGeometry,packet:Uint8Array<ArrayBuffer>,current:()=>boolean){
 // First wait on optional packet validation. No clone, GPU or image upload is
 // created while the signed existing streamer (or permission) isn't current.
 const asset=await decodeExteriors(packet,current);
 if(!asset||!safe(current)||!layout(original)||original.index||Object.keys(original.attributes).length!==keys.length||!original.boundingSphere)return;
 const before=keys.map(k=>[k,original.getAttribute(k)] as const);
 if(before.some(([k,a])=>!plain(a,size[k],ART.old,k==='facadeStyle'?Uint8Array:Float32Array,k==='normal'?1:0)))return;
 const src=before.map(([k,a])=>({k,a:a as BufferAttribute,word:bytes(a.array).slice(),profile:stamp(a as BufferAttribute)}));
 const sphere=original.boundingSphere,box=original.boundingBox,bb=box?[...box.min.toArray(),...box.max.toArray()]:[],sv=vec(sphere);
 const stable=()=>safe(current)&&layout(original)&&original.index===null&&Object.keys(original.attributes).length===keys.length&&
  original.boundingSphere===sphere&&original.boundingBox===box&&sameValues(vec(sphere),sv)&&sameValues(box?[...box.min.toArray(),...box.max.toArray()]:[],bb)&&
  src.every(({k,a,profile})=>original.getAttribute(k)===a&&sameValues(profile,stamp(a)));
 const untouched=()=>stable()&&src.every(({word,a})=>equal(bytes(a.array),word));
 const digests=await Promise.all(src.map(async({k,word})=>{
  const a=await sha(word);
  return k==='uv'?a===ART.originalStocks.uvChromium||a===ART.originalStocks.uvNode:a===ART.originalStocks[k];
 }));
 if(!digests.every(Boolean)||!untouched())return;
 const e0=canonicalOldE();
 if(await sha(bytes(e0))!==ART.originalStocks.E||!untouched())return;
 const role0=originalStyledIds(),top=original.getAttribute('topFlag'),style=original.getAttribute('facadeStyle');
 if(!role0.every((r,i)=>r===0||top.getX(i)===0&&style.getX(i)===0))return;
 const oldE=new Uint16Array(ART.combinedIndexed),tailE=new Uint16Array(asset.part('E').buffer);
 if(tailE.length!==ART.added||!tailE.every((a,i)=>a===ART.old+i))return;
 oldE.set(e0);oldE.set(tailE,e0.length);
 const g=new BufferGeometry();let t:ReturnType<typeof texture>|undefined,f:ReturnType<typeof texture>|undefined,success=false;
 try{
  for(const {k,word}of src){
   const a=asset.part(k),out=new Uint8Array(word.length+a.length);out.set(word);out.set(a,word.length);
   const v=k==='facadeStyle'?out:new Float32Array(out.buffer);if(v.length!==ART.new*size[k]||!v.every(Number.isFinite))return;
   g.setAttribute(k,new BufferAttribute(v,size[k]));
  }
  const roles=new Uint16Array(ART.new),parts=new Uint8Array(ART.new);
  const r=new Uint16Array(asset.part('roleId').buffer),p=asset.part('part');
  if(r.length!==ART.added||p.length!==ART.added||r.some((x,i)=>!([1,2,5,6].includes(x))||p[i]<1||p[i]>6||
    (i%3!==0&&(x!==r[i-i%3]||p[i]!==p[i-i%3]))))return;
  roles.set(role0);roles.set(r,ART.old);parts.set(p,ART.old);
  g.setAttribute(ATTR,new BufferAttribute(roles,1));g.setAttribute(PART,new BufferAttribute(parts,1));g.setIndex(new BufferAttribute(oldE,1));
  g.boundingSphere=sphere.clone();g.boundingBox=box?.clone()??null;
  const pos=g.getAttribute('position'),v=new Vector3();
  for(let i=ART.old;i<ART.new;i++){
   v.fromBufferAttribute(pos,i);
   if(!sphere.containsPoint(v)||!!box&&!box.containsPoint(v))return;
  }
  const ta=asset.part('v2Description'),tf=asset.part('groundDescription');
  if(ta.slice(54*16*3,54*16*5).some(Boolean)||tf.slice(21*16*3,21*16*5).some(Boolean))return;
  t=texture(ta,54,7);f=texture(tf,21,7);
  if(!untouched())return;
  const offered=Object.entries(g.attributes).map(([k,a])=>[k,stamp(a as BufferAttribute)] as const);
  const index=g.index!,indexStamp=stamp(index),textureStamp=[t.t.version,f.t.version]as const;
  let alive=true;
  // Capture the unchanged official q shed+station-composed live geometry
  // only during its sorted draw. Never alter its original index or attributes.
  const seen=new WeakMap<BufferGeometry,ReturnType<typeof stamp>>();
  const matchesOriginal=(owner:Mesh,q:BufferGeometry)=>{
   if(!alive||!stable()||q===original||owner.geometry!==q||!layout(q)||
     Object.keys(q.attributes).length!==keys.length||q.boundingSphere!==sphere||q.boundingBox!==box||
     !src.every(({k,a})=>q.getAttribute(k)===a)||!plain(q.index,1,ART.oldIndexed,Uint16Array))return false;
   const found=seen.get(q);
   if(found)return sameValues(found,stamp(q.index));
   if(!equal(q.index.array,e0))return false;
   seen.set(q,stamp(q.index));return true;
  };
  const tables={finish:t.t,contact:f.t},oldT=t,newT=f;
  const ready=(prefixOnly=false)=>alive&&stable()&&!g.groups.length&&!g.indirect&&!Object.keys(g.morphAttributes).length&&
   g.drawRange.start===0&&g.drawRange.count===(prefixOnly?ART.oldIndexed:Infinity)&&offered.length===Object.keys(g.attributes).length&&
   offered.every(([k,a])=>sameValues(stamp(g.getAttribute(k) as BufferAttribute),a))&&g.index===index&&sameValues(stamp(index),indexStamp)&&
   sameValues(vec(g.boundingSphere),sv)&&oldT.t.version===textureStamp[0]&&newT.t.version===textureStamp[1]&&
   tableIntact(oldT.t,oldT.raw,54,7)&&tableIntact(newT.t,newT.raw,21,7);
  success=true;return {geometry:g,tables,ready,matchesOriginal,stillOriginal:untouched,
   dispose(){if(alive){alive=false;g.dispose();oldT.t.dispose();newT.t.dispose();}}};
 }catch{return;}
 finally{if(!success){g.dispose();t?.t.dispose();f?.t.dispose();}}
}
export type PreparedGeometry=NonNullable<Awaited<ReturnType<typeof buildTwoExteriors>>>;

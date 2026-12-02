/** Exact CPU detached preparation only. No prelink, scene insert or native proof. */
import {BufferAttribute,BufferGeometry,Box3,FloatType,InstancedBufferAttribute,StaticDrawUsage,Vector3}from'three';
import {OLD,EXTRA}from './typed-maple-pins.ts';
const P=28686,T=1230;
type Bank=keyof typeof OLD;
type TailKey=keyof typeof EXTRA;
type Tail=Readonly<Record<TailKey,Float32Array>>;
const old=Object.keys(OLD) as Bank[], tail=Object.keys(EXTRA) as TailKey[];
const abi=(x:unknown,n:number,w:number,kind:'f32'|'u8'):x is BufferAttribute=>
 x instanceof BufferAttribute&&!(x instanceof InstancedBufferAttribute)&&x.array instanceof(kind==='f32'?Float32Array:Uint8Array)&&
 x.count===n&&x.itemSize===w&&!x.normalized&&x.gpuType===FloatType&&x.usage===StaticDrawUsage;
const shape=(g:BufferGeometry,n:number)=>!g.index&&!g.getIndirect()&&!g.groups.length&&g.drawRange.start===0&&
 g.drawRange.count===Infinity&&!g.morphTargetsRelative&&!Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).length===n;
const bytes=(r:ArrayBufferView)=>new Uint8Array(r.buffer,r.byteOffset,r.byteLength);
const exact=(a:ArrayBufferView,b:ArrayBufferView)=>{ const x=bytes(a),y=bytes(b);return x.length===y.length&&x.every((v,i)=>v===y[i]);};
const digest=async(a:ArrayBufferView)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(a).slice())),x=>x.toString(16).padStart(2,'0')).join('');
const observedModel=[1,0,0,0,0,1,0,0,0,0,1,0,-35005.1640625,0,6886.095703125,1]as const;
const poses=(m:ArrayLike<number>)=>m.length===observedModel.length&&observedModel.every((q,i)=>Object.is(m[i],q));
export async function appendMaple(g:BufferGeometry,t:Tail,model:()=>ArrayLike<number>,signal:AbortSignal){
 if(signal.aborted||!shape(g,old.length)||!poses(model())||Object.keys(t).length!==tail.length||!tail.every(k=>
   t[k]instanceof Float32Array&&t[k].length===T*EXTRA[k].width&&t[k].every(Number.isFinite)))return;
 const previous=old.flatMap(k=>{
  const a=g.getAttribute(k),pin=OLD[k];
  return abi(a,P,pin.width,pin.type)?[{k,a,store:a.array,v:a.version,baseline:a.array.slice(),pin}]:[];
 });
 if(previous.length!==old.length)return;
 const oldSphere=g.boundingSphere,oldBox=g.boundingBox,sphere=oldSphere?.clone(),box=oldBox?.clone();
 const suffix=Object.fromEntries(tail.map(k=>[k,t[k].slice()]))as Tail;
 const sourceStill=(verify=false)=>!signal.aborted&&poses(model())&&shape(g,old.length)&&g.boundingSphere===oldSphere&&g.boundingBox===oldBox&&
  (!sphere||sphere.equals(oldSphere!))&&(!box||box.equals(oldBox!))&&previous.every(o=>g.getAttribute(o.k)===o.a&&o.a.array===o.store&&
   abi(o.a,P,o.pin.width,o.pin.type)&&o.a.version===o.v&&(!verify||exact(o.baseline,o.store)));
 const admitted=await Promise.all([...previous.map(q=>digest(q.baseline).then(x=>x===q.pin.sha)),...tail.map(k=>digest(suffix[k]).then(x=>x===EXTRA[k].sha))]);
 if(!admitted.every(Boolean)||!sourceStill(true)||!tail.every(k=>exact(suffix[k],t[k])))return;
 const g2=new BufferGeometry(),p0=previous.find(q=>q.k==='position')!;
 const inside=box??new Box3().setFromBufferAttribute(new BufferAttribute(p0.baseline,3)),p3=new Vector3();
 for(let j=0;j<T;j++){
  p3.fromArray(suffix.position,j*3);
  if(!inside.containsPoint(p3)||sphere&&!sphere.containsPoint(p3))return;
 }
 const supportedKinds=[2,3,4,5,6],art=suffix.mapleArt,sourceFace=[28350,23694,18576];
 for(let j=0;j<T;j+=3){
  const [kind,which,bay,unused]=Array.from(art.subarray(j*4,j*4+4));
  if(!supportedKinds.includes(kind)||which<1||which>3||!Number.isInteger(which)||!Number.isInteger(bay)||bay<0||bay>2||unused!==sourceFace[which-1]||
    Array.from({length:8},(_,n)=>art[j*4+4+n]).some((v,n)=>v!==[kind,which,bay,unused][n%4]))return;
 }
 const specificIndices=new Set<Bank>(['position','normal','uv']);
 for(const q of previous){
  const a=q.pin.type==='f32'?new Float32Array((P+T)*q.pin.width):new Uint8Array((P+T)*q.pin.width);
  a.set(q.baseline);
  if(specificIndices.has(q.k))a.set(suffix[q.k as Exclude<TailKey,'mapleArt'>],q.baseline.length);
  g2.setAttribute(q.k,new BufferAttribute(a,q.pin.width,false));
 }
 const markers=new Float32Array((P+T)*4);markers.set(art,P*4);g2.setAttribute('mapleArt',new BufferAttribute(markers,4,false));
 g2.boundingSphere=sphere??null;g2.boundingBox=box??null;
 const controlSphere=sphere?.clone(),controlBox=box?.clone();
 const got=Object.entries(g2.attributes).map(([k,x])=>({k,attr:x as BufferAttribute,
   live:x.array,baseline:x.array.slice(),v:(x as BufferAttribute).version,w:x.itemSize,x:(x.array instanceof Float32Array?'f32':'u8')as 'f32'|'u8'}));
 const candidateStill=(verify=false)=>!signal.aborted&&shape(g2,old.length+1)&&g2.boundingBox===(box??null)&&g2.boundingSphere===(sphere??null)&&
  (!controlBox||controlBox.equals(box!))&&(!controlSphere||controlSphere.equals(sphere!))&&got.every(q=>g2.getAttribute(q.k)===q.attr&&
    abi(q.attr,P+T,q.w,q.x)&&q.attr.version===q.v&&q.attr.array===q.live&&(!verify||exact(q.baseline,q.live)));
 if(!candidateStill(true))return;
 return {geometry:g2,sourceStill,candidateStill};
}

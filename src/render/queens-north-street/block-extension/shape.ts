import {BufferAttribute,Vector3} from 'three';
import {NORTH_STREET as P} from '../signed-plan.generated.ts';
import {exactBackedMouths} from '../mouth-contract.ts';
import {EXTENT_406 as E} from './extent.generated.ts';

type Tail=Readonly<Record<string,BufferAttribute | undefined>>;
const type={Float32Array,Int16Array,Uint8Array};
const w=.00033;
const near=(a:number,b:number)=>Math.abs(a-b)<=w;
export const faces=[...P.faces,...E.faces.map(x=>x.appearance)].sort((a,b)=>a.first-b.first);
const affectedFaces=faces.map(x=>({begin:x.first,end:x.last}));
const {r1538Look,...others}=E.combined;
export const shape={...P.shape,appendedRows:E.originalRows+E.additionalRows,affectedFaces,
 tail:others,appearance:{sha:r1538Look.sha,upperStyle:5 as const}};

export function combinedArt(primary:Readonly<Record<string,BufferAttribute>>,extra:Tail){
 if(!exactBackedMouths(primary,P.proof,P.faces)||!newFramesComplete(extra))return;
 const all:Record<string,BufferAttribute>={};
 for(const [name,p] of Object.entries(E.combined)){
  const a=primary[name];const b=extra[name];const expected=E.pack.parts[name as keyof typeof E.pack.parts];
  if(!a||a.count!==E.originalRows||a.itemSize!==p.size||!(a.array instanceof type[p.type])||a.normalized||
   (expected&&(!b||b.itemSize!==p.size||b.count!==E.additionalRows||b.normalized||!(b.array instanceof type[p.type]))))return;
  const data=new type[p.type](shape.appendedRows*p.size);
  data.set(a.array);
  if(b)data.set(b.array,a.array.length);
  all[name]=new BufferAttribute(data,p.size,false);
 }
 return all;
}

export function newFramesComplete(t:Tail){
 const {position:p,normal:n,r1538Look:m,uv}=t;
 if(!p||!n||!m||!uv||p.count!==E.additionalRows||n.count!==p.count||m.count!==p.count||uv.count!==p.count||
    p.itemSize!==3||n.itemSize!==3||m.itemSize!==4||uv.itemSize!==2)return false;
 let at=0,count=0;
 const p0=new Vector3(),p1=new Vector3(),p2=new Vector3(),out=new Vector3(),a=new Vector3(),b=new Vector3();
 for(const r of E.faces){
  const f=r.appearance,[px,pz]=f.origin,[ax,az]=f.direction;
  for(const w0 of r.signedMouths){
   count++;
   const [l,lo,h,hi]=w0.box,d=w0.depth,num=30+w0.rails*6;
   if(d<.28||d>.42||at+num>p.count)return false;
   for(let i=0;i<num;i++){
    const q=at+i,role=i<6?2:i<24?1:i<30?3:2;
    if(m.getX(q)!==role||m.getY(q)!==f.family||m.getZ(q)!==-1||m.getW(q)!==0)return false;
    p0.fromBufferAttribute(p,q);
    const u=(p0.x-px)*ax+(p0.z-pz)*az, depth=-(p0.x-px)*az+(p0.z-pz)*ax;
    const wantU=Math.max(0,Math.min(1,(u-l)/(h-l))),wantV=Math.max(0,Math.min(1,(p0.y-lo)/(hi-lo)));
    if(!Number.isFinite(u)||!Number.isFinite(depth)||u<l-w||u>h+w||p0.y<lo-w||p0.y>hi+w||
       (i<24?!near(depth,0)&&!near(depth,d):i<30?!near(depth,d):!near(depth,d-.058))||
       Math.abs(uv.getX(q)-wantU)>.001||Math.abs(uv.getY(q)-wantV)>.001)return false;
    if(i%3===0){
     p1.fromBufferAttribute(p,q+1);p2.fromBufferAttribute(p,q+2);out.crossVectors(a.subVectors(p1,p0),b.subVectors(p2,p0));
     if(out.lengthSq()<=.002)return false;
     out.normalize();
     if(i>=24&&out.x*az-out.z*ax<.9998||i<6&&out.y<.9998||i>=12&&i<18&&out.y>-.9998)return false;
     for(let v=0;v<3;v++)if(a.fromBufferAttribute(n,q+v).dot(out)<.9998)return false;
    }
   }
   at+=num;
  }
 }
 return count===27&&at===p.count;
}

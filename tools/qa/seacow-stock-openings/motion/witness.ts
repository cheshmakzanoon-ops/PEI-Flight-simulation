import * as T from 'three';
import {originalOpeningMaterial,type Phase} from './stock-opening-fit.ts';
type F={time:number;x:number;y:number;z:number;heading:number;status:string;bank:number};
type M=T.Mesh<T.BufferGeometry,T.Material>;
const marks=[14,14.6,15.2,15.8,16.4,17.0,17.6,18.2,18.8,19.4,20,20.6,21.2,21.8,22.4,23] as const;
const frames:unknown[]=[],phases:Phase[]=['off','on','repeat','gainFull','gainHalf','keptA','keptB','roleA','roleB'];
const wanted=['722eb2c57d050bc66d7a36ae7a9973f280d450919fca0b8c2e678ebebfec9f15',
 'eb121db1ddeb6982d5df0d4ae5e0df7288d96a569d61287c8983e67d956207c3','0afab496fb026de5698b8726db8c515f2828fbbf3b3d53e7ab42e51826f4382e'];
let state:unknown, fault:string|undefined, t=0;
let owner:{mesh:M;geometry:T.BufferGeometry;attributes:T.BufferAttribute[];versions:number[];seal:Promise<boolean>}|undefined;
const keys:unknown[]=[],mats=new Map<string,T.ShaderMaterial>();
for(const [event,down] of [['keydown',true],['keyup',false]] as const)
 window.addEventListener(event,e=>{if(e.code==='ArrowRight')keys.push({t,down,trust:e.isTrusted,repeat:e.repeat});},{capture:true});
const hash=async(a:T.BufferAttribute)=>{
 const v=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength) as Uint8Array<ArrayBuffer>;
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),x=>x.toString(16).padStart(2,'0')).join('');
};
const material=(s:T.ShaderMaterial,p:Phase)=>{
 const key=s.uuid+'/'+p,a=mats.get(key);if(a)return a;
 const m=originalOpeningMaterial(s,p);mats.set(key,m);return m;
};
export const stockOpeningWitness={take(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,bld:unknown,site:string,mode:string,view:number,f:F,draw:()=>void){
 if(site!=='seacow-head-coast')return false;
 const b=bld as {meshes:Map<string,M>;seacowExteriorActive?:boolean}|undefined;
 const mesh=b?.meshes.get('q03020'),geo=mesh?.geometry;
 t=f.time;
 if(mesh&&geo?.index&&b?.seacowExteriorActive&&owner?.geometry!==geo){
  const attrs=[geo.getAttribute('position'),geo.getAttribute('uv'),geo.index];
  if(attrs.some(a=>!(a instanceof T.BufferAttribute))||attrs[0].count!==15972||geo.index.count!==15906||geo.groups.length)
   {fault='foreign stock shape';return false;}
  const attributes=attrs as T.BufferAttribute[];
  owner={mesh,geometry:geo,attributes,versions:attributes.map(a=>a.version),
   seal:Promise.all(attributes.map(hash)).then(xs=>xs.every((v,i)=>v===wanted[i]))};
 }
 state={mode,site,view,t,keys:keys.slice(),exists:!!mesh,tower:b?.seacowExteriorActive===true,ready:!!owner,frames:frames.length,error:fault};
 if(fault||mode!=='flight'||view!==0||f.status!=='flying'||frames.length>=marks.length||!owner||!mesh||!geo)return false;
 const mark=marks[frames.length];if(t<mark)return false;
 if(t>mark+.14){fault='missed predeclared native motion time '+mark;return false;}
 let rawDrawn=false;
 try{
  const seal=owner, orig=r.renderBufferDirect;
  const valid=()=>seal.geometry===geo&&seal.mesh===mesh&&geo===mesh.geometry&&geo.index===seal.attributes[2]&&
    geo.getAttribute('position')===seal.attributes[0]&&geo.getAttribute('uv')===seal.attributes[1]&&
    seal.attributes.every((a,i)=>a.version===seal.versions[i])&&geo.drawRange.start===0&&geo.drawRange.count===Infinity&&b?.seacowExteriorActive===true;
  if(!valid()||r.getRenderTarget()||r.xr.isPresenting||r.domElement.width!==1200||r.domElement.height!==760||
    r.getContext().getParameter(r.getContext().SAMPLES)!==4)throw Error('foreign stock viewport');
  const pass=(p?:Phase)=>{
   const queue:string[]=[];let n=0;
   r.renderBufferDirect=(...args)=>{
    const [cam,scene,g,m,o,group]=args;
    if(cam!==c||scene!==s||r.getRenderTarget())throw Error('foreign nested fixture pass');
    queue.push([o.id,g.id,m.uuid,group?.materialIndex??-1].join(':'));
    if(o===mesh){if(!valid()||g!==geo||!(m instanceof T.ShaderMaterial)||group!=null)throw Error('unexpected native owner');
     if(p)args[3]=material(m,p);n++;}
    return orig.apply(r,args);
   };
   try{draw();}finally{r.renderBufferDirect=orig;}
   if(n!==1||r.getContext().getError())throw Error('receiver unavailable or graphics error');
   return {png:r.domElement.toDataURL(),queue,calls:r.info.render.calls,tris:r.info.render.triangles};
  };
  const old=pass();rawDrawn=true;
  const arms=Object.fromEntries(phases.map(p=>[p,pass(p)])),rest=pass();
  frames.push({old,arms,rest,seal:seal.seal,pose:{...f},keys:keys.slice(),eye:c.position.toArray(),view:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice()});
  return true;
 }catch(e){fault=String(e);return rawDrawn;}
}};
Object.assign(window,{__stockOpeningState:()=>state,__stockOpeningFrames:frames});

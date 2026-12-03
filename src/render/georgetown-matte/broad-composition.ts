import {BufferAttribute,Float32BufferAttribute,type BufferGeometry,type ShaderMaterial} from 'three';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';
import {baseRows,makeMatteGeometry,matteRows,sha} from './geometry.ts';
import {qualifyWarmIndex} from './warm-index.ts';

const keys=['position','normal','color','uv','topFlag','facadeStyle'] as const;
const broadKeys=[...keys,'owShellLane'].sort().join(',');
const extent=baseRows+matteRows;
const cavities=[[31275,31671],[31755,32055]] as const;
const printed="\n else if(roof<.5){\n  vec2 grid=";
const carrier="flat varying vec4 w2shell;";
const preexisting='if(peiEnvelopeLook>0.&&abs(facade)<.1&&w2shell.z>.5)c=w2finish';
function finishWithExistingCarrier(vertex:string,fragment:string){
 if(!vertex.includes('w2shell=owShellLane;')||!vertex.includes(carrier)||
    !fragment.includes(carrier)||!fragment.includes(preexisting)||
    fragment.split(printed).length!==2||fragment.includes('w2shell.z==-1.'))return;
 // Reuse the original *flat* carrier. Only fully tagged, independent new
 // triangles can enter this branch. Original vertices never have a negative
 // shell role, and wall finish already refuses such a role.
 return fragment.replace(printed,()=> '\n else if(roof<.5&&w2shell.z==-1.){c=tint;}'+printed);
}

const publishedLane='3bcf37e7a1cfefb13094e9ccbecc1f5a124276c70788552aaf0dd652d6a45c26';
const eB='09f1ce2de0818a9b9bc36a037a42d8af35a591d2557841601a5eb5356e16b497';
const raw=(a:BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const words=(a:unknown)=>a instanceof BufferAttribute?{a,array:a.array,version:a.version,count:a.count,size:a.itemSize,normal:a.normalized}:undefined;
const same=(p:NonNullable<ReturnType<typeof words>>,a:unknown)=>
 a instanceof BufferAttribute&&a===p.a&&a.array===p.array&&a.version===p.version&&a.count===p.count&&a.itemSize===p.size&&a.normalized===p.normal;
function like(a:BufferAttribute,b:BufferAttribute){
 return a!==b&&a.array.buffer!==b.array.buffer&&a.array.constructor===b.array.constructor&&a.itemSize===b.itemSize&&
    a.count===b.count&&a.normalized===b.normalized&&raw(a).length===raw(b).length;
}
export function extendBroadLane(src:BufferAttribute){
 if(!(src instanceof BufferAttribute)||!(src.array instanceof Float32Array)||src.itemSize!==4||src.normalized||
      src.count!==baseRows||src.array.length!==baseRows*4||!src.array.every(Number.isFinite))return;
 const out=new Float32Array(extent*4);
 new Uint8Array(out.buffer).set(raw(src)); // retain even F32 sign-zero words unchanged
 return new Float32BufferAttribute(out,4);
}
const fills=[
 {source:29007,begin:0,end:96,tail:492},
 {source:29025,begin:492,end:576,tail:876},
] as const;
const triple=(a:BufferAttribute,i:number)=>[a.getX(i),a.getY(i),a.getZ(i)];
const minus=(a:number[],b:number[])=>a.map((x,j)=>x-b[j]);
const dot=(a:number[],b:number[])=>a.reduce((x,v,i)=>x+v*b[i],0);
/** Keep the old broad appearance on the planar filler and use new matte
 * shading only on the measured inboard index ranges of the private effect. */
export function keepBroadPlanarFills(stock:BufferGeometry,out:BufferGeometry,oldLane:BufferAttribute,newLane:Float32BufferAttribute){
 const p=stock.getAttribute('position'),uv=stock.getAttribute('uv'),n=stock.getAttribute('normal'),c=stock.getAttribute('color');
 const next=out.getAttribute('position'),u2=out.getAttribute('uv'),n2=out.getAttribute('normal'),c2=out.getAttribute('color');
 if(!(p instanceof BufferAttribute)||!(uv instanceof BufferAttribute)||!(n instanceof BufferAttribute)||!(c instanceof BufferAttribute)||
    !(next instanceof BufferAttribute)||!(u2 instanceof BufferAttribute)||!(n2 instanceof BufferAttribute)||!(c2 instanceof BufferAttribute)||
    newLane.itemSize!==4||newLane.count!==extent)return false;
 // Six old points already authenticate as two triangles of each original
 // plane. Validate one continuous UV affine chart across both old triangles.
 for(const q of fills){
  const a=triple(p,q.source),b=minus(triple(p,q.source+1),a),c0=minus(triple(p,q.source+2),a);
  const u=dot(b,b),v=dot(b,c0),w=dot(c0,c0),det=u*w-v*v;if(!(det>1))return false;
  const nn=triple(n,q.source);
  const lane=[oldLane.getX(q.source),oldLane.getY(q.source),oldLane.getZ(q.source),oldLane.getW(q.source)];
  const solve=(pt:number[])=>{
   const x=minus(pt,a),t=dot(x,b),z=dot(x,c0);
   return [(w*t-v*z)/det,(u*z-v*t)/det];
  };
  const au=[uv.getX(q.source),uv.getY(q.source)];
  const bu=minus([uv.getX(q.source+1),uv.getY(q.source+1)],au),cu=minus([uv.getX(q.source+2),uv.getY(q.source+2)],au);
  const paint=triple(c,q.source);
  function oldUV(p:number[]){
   const [x,y]=solve(p);
   return au.map((v,i)=>v+x*bu[i]+y*cu[i]);
  }
  for(let i=q.source;i<q.source+6;++i){
   const expected=oldUV(triple(p,i));
   if(Math.abs(expected[0]-uv.getX(i))>2e-6||Math.abs(expected[1]-uv.getY(i))>2e-6||
      !triple(n,i).every((x,j)=>Object.is(x,nn[j]))||!triple(c,i).every((x,j)=>Object.is(x,paint[j]))||
      ![oldLane.getX(i),oldLane.getY(i),oldLane.getZ(i),oldLane.getW(i)].every((x,j)=>Object.is(x,lane[j])))return false;
  }
  for(let i=q.begin;i<q.tail;i+=3){
   const ds=[0,1,2].map(j=>dot(minus(triple(next,baseRows+i+j),a),nn));
   if(i<q.end?!ds.every(d=>Math.abs(d)<.000075):
      !(ds.every(d=>d<=.000075&&d>=-.20)&&Math.min(...ds)<-.105))return false;
  }
  for(let i=q.begin;i<q.end;++i){
   const j=baseRows+i,[x,y]=oldUV(triple(next,j));
   u2.setXY(j,x,y);n2.setXYZ(j,nn[0],nn[1],nn[2]);c2.setXYZ(j,paint[0],paint[1],paint[2]);
   newLane.setXYZW(j,lane[0],lane[1],lane[2],lane[3]);
  }
 }
 return true;
}
type Pack=Parameters<typeof makeMatteGeometry>[1];
type Project={
 readonly originalSchool:BufferGeometry;readonly alt:BufferGeometry;readonly lane:BufferAttribute;
 readonly exactExistingBroadMaterial:ShaderMaterial;readonly existingGain:{value:number};
 readonly pack:Pack;readonly originalSeatCurrent:()=>boolean;
};
/** Detached helper only. The already-authorized broad pipeline must own and
 * admit any resulting single-slot payload; this code does not mount or
 * choose scenery, intercept rendering, or replace a publisher's old shader. */
export async function buildBroadMattePayload(p:Project){
 const {originalSchool:g,alt,lane,pack,exactExistingBroadMaterial:m,existingGain}=p;
 if(!p.originalSeatCurrent()||Object.keys(alt.attributes).sort().join(',')!==broadKeys||
    m.uniforms.peiEnvelopeLook!==existingGain||!m.vertexShader.includes('attribute vec4 owShellLane;')||
    !m.fragmentShader.includes('float peiEnvelopeLook;'))return;
 const old=g.index,els=alt.index;
 if(!(old instanceof BufferAttribute)||!(els instanceof BufferAttribute)||!like(old,els))return;
 const pinnedOld=words(old)!,pinnedE=words(els)!,w=alt.getAttribute('owShellLane'),lp=words(lane),wp=words(w);
 if(!(w instanceof BufferAttribute)||!wp||!lp||!(lane instanceof BufferAttribute)||!like(lane,w))return;
 const vt=m.vertexShader,ft=m.fragmentShader,ver=m.version,uniforms=m.uniforms;
 const pins:{k:typeof keys[number];l:BufferAttribute;r:BufferAttribute;lpin:NonNullable<ReturnType<typeof words>>;rpin:NonNullable<ReturnType<typeof words>>}[]=[];
 for(const k of keys){
  const l=g.getAttribute(k),r=alt.getAttribute(k),lpin=words(l),rpin=words(r);
  if(!(l instanceof BufferAttribute)||!(r instanceof BufferAttribute)||!lpin||!rpin||!like(l,r))return;
  pins.push({k,l,r,lpin,rpin});
 }
 const live=()=>p.originalSeatCurrent()&&same(pinnedOld,g.index??undefined)&&same(pinnedE,alt.index??undefined)&&
   same(lp,lane)&&same(wp,alt.getAttribute('owShellLane'))&&m.vertexShader===vt&&m.fragmentShader===ft&&m.version===ver&&
   m.uniforms===uniforms&&m.uniforms.peiEnvelopeLook===existingGain&&Object.keys(alt.attributes).sort().join(',')===broadKeys&&
   pins.every(({k,lpin,rpin})=>same(lpin,g.getAttribute(k))&&same(rpin,alt.getAttribute(k)));
 const source=await qualifyWarmIndex(g,live);
 if(!source)return;
 const pairMatches=async(a:BufferAttribute,b:BufferAttribute)=>(await Promise.all([sha(raw(a).slice()),sha(raw(b).slice())])).reduce((x,y)=>x===y?x:'')!=='';
 // Equality alone would approve the same bad carrier in both banks.
 const agree=await Promise.all([pairMatches(old,els),sha(raw(lane).slice()).then(h=>h===publishedLane),
   sha(raw(w).slice()).then(h=>h===publishedLane),...pins.map(({l,r})=>pairMatches(l,r))]);
 if(!agree.every(Boolean)||!live()||w.array.some((v,i)=>i%4===2&&v<0))return;
 const extended=extendBroadLane(w),fragment=finishWithExistingCarrier(vt,ft);
 if(!extended||!fragment)return;
 const composed=await makeMatteGeometry(g,pack,()=>source.current()&&live(),source.index,eB);
 if(!composed)return;
 if(!keepBroadPlanarFills(g,composed.geometry,w,extended)){composed.geometry.dispose();return;}
 for(const [from,to] of cavities){
  if(from%3||to%3||from<baseRows||to>extent){composed.geometry.dispose();return;}
  for(let i=from;i<to;++i)extended.setZ(i,-1);
 }
 composed.geometry.setAttribute('owShellLane',extended);
 const m2=forkLiveShaderUniforms(m);
 m2.fragmentShader=fragment;
 if(m2.uniforms.peiEnvelopeLook!==existingGain){
  m2.dispose();composed.geometry.dispose();return;
 }
 const out=composed.geometry,outE=words(out.index),outKeys=Object.keys(out.attributes).sort().join(',');
 const outPins=Object.entries(out.attributes).map(([key,a])=>({key,pin:words(a)}));
 const outUniforms=m2.uniforms,outVersion=m2.version;
 const current=()=>composed.current()&&!!outE&&same(outE,out.index)&&outKeys===broadKeys&&
   Object.keys(out.attributes).sort().join(',')===outKeys&&out.groups.length===0&&
   out.drawRange.start===0&&out.drawRange.count===Infinity&&outPins.every(({key,pin})=>!!pin&&same(pin,out.getAttribute(key)))&&
   m2.vertexShader===vt&&m2.fragmentShader===fragment&&m2.uniforms===outUniforms&&
   m2.uniforms.peiEnvelopeLook===existingGain&&m2.version===outVersion;
 if(!current()){m2.dispose();out.dispose();return;}
 return {geometry:out,material:m2,current};
}

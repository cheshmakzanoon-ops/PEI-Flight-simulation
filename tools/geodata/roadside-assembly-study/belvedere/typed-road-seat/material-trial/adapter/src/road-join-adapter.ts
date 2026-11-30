/** Optional detached candidate; supplying a scene or tile does not mount it. */
import {BufferAttribute,BufferGeometry,InstancedMesh,Float32BufferAttribute,Uint16BufferAttribute,type Material,type Mesh,type Scene} from 'three';
import {PINS} from './pins.ts';

type U=Float32Array|Uint16Array|Int8Array;
type TileKey='position'|'normal'|'color'|'roadSurface';
export type Owned = Readonly<{
 scene:Scene;
 road:Mesh<BufferGeometry,Material>;
 ground:Mesh<BufferGeometry,Material>;
 profile:'scenery-observer';
 virtualSourceSHA:string;
 roadTile:'1,5';
 terrainTile:'16-16';
 terrainBand:112;
 current:()=>boolean;
}>;
type Lane=Readonly<{array:U;snapshot:Uint8Array;attribute:BufferAttribute;key:string;expected:string}>;
type Held={readonly state:'stock';readonly reason:string};
export type Ready={readonly state:'ready';readonly geometry:BufferGeometry;readonly sourceGuard:()=>boolean};
const LANES=['position','normal','color','roadSurface']as const;
const SOURCE='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
const N=37260,LOW=12750,HIGH=12798,NEW=150,JOIN=3;
function ok(x:unknown,why:string):asserts x{if(!x)throw Error(why);}
const wire=(a:U)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const equals=(a:ArrayLike<number>,b:ArrayLike<number>)=>{if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;};
async function digest(data:Uint8Array){
 const stable=Uint8Array.from(data);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',stable)),x=>x.toString(16).padStart(2,'0')).join('');
}
function attr(g:BufferGeometry,key:string,expected:string,w:number,n:number,packed=false,index=false):Lane{
 const a=index?g.index:g.getAttribute(key);
 ok(a instanceof BufferAttribute&&a.itemSize===w&&a.count===n&&a.normalized===packed,
    'unexpected native '+key+' item shape');
 const u=a.array;
 ok(index?u instanceof Uint16Array:packed?u instanceof Int8Array:u instanceof Float32Array,'wrong native '+key+' scalar type');
 const s=u as U;
 return {key,array:s,attribute:a,snapshot:wire(s).slice(),expected};
}
function under(scene:Scene,owner:Mesh){for(let p=owner.parent;p;p=p.parent)if(p===scene)return true;return false;}
function visibleUnder(scene:Scene,owner:Mesh){if(!owner.visible)return false;for(let p=owner.parent;p;p=p.parent){if(!p.visible)return false;if(p===scene)return true;}return false;}
function baseGuard(input:Owned,r:BufferGeometry,g:BufferGeometry,rm:Material,gm:Material){
 const a=input.road,b=input.ground;
 return input.profile==='scenery-observer'&&input.virtualSourceSHA===SOURCE&&input.roadTile==='1,5'&&input.terrainTile==='16-16'&&input.terrainBand===112&&
  a.geometry===r&&b.geometry===g&&!input.scene.overrideMaterial&&a.material===rm&&b.material===gm&&a!==b&&!(a instanceof InstancedMesh)&&!(b instanceof InstancedMesh)&&rm.visible&&gm.visible&&
  under(input.scene,a)&&under(input.scene,b)&&visibleUnder(input.scene,a)&&visibleUnder(input.scene,b)&&
  equals(a.matrixWorld.elements,PINS.oldRoadMatrix)&&equals(b.matrixWorld.elements,PINS.terrainMatrix)&&
  !r.index&&r.groups.length===0&&r.drawRange.start===0&&r.drawRange.count===Infinity&&
  Object.keys(r.attributes).sort().join()==='color,normal,position,roadSurface'&&
  !Object.keys(r.morphAttributes).length&&input.current();
}
/** The caller supplies objects currently selected by the scene renderer, not a
 * near cache or a provisional terrain buffer. The candidate remains detached.
 * Exact profile/type/scene/ownership change always keeps the stock geometry. */
export async function prepareOptionalBelvedere(input:Owned,blob:Uint8Array):Promise<Ready|Held>{
 let candidate:BufferGeometry|undefined;
 try{
  ok(typeof crypto!=='undefined'&&crypto.subtle&&new Uint8Array(new Uint16Array([1]).buffer)[0]===1,'native SHA or little endian unavailable');
  const r=input.road.geometry,g=input.ground.geometry, rm=input.road.material,gm=input.ground.material;
  ok(baseGuard(input,r,g,rm,gm),'not the signed current stock road and N112 draw owners');
  const road=Object.fromEntries(LANES.map(k=>[k,attr(r,k,PINS.roadOld[k].sha256,k==='roadSurface'?2:3,N,k==='roadSurface')]))as Record<TileKey,Lane>;
  const floor=[attr(g,'position',PINS.ground.position.sha256,3,12769),attr(g,'uv',PINS.ground.uv.sha256,2,12769),attr(g,'index',PINS.ground.index.sha256,1,75264,false,true)];
  const payload=Uint8Array.from(blob);
  ok(payload.length===PINS.payload.length&&await digest(payload)===PINS.payload.sha256,'wrong optional payload');
  for(const l of [...Object.values(road),...floor])ok(await digest(l.snapshot)===l.expected,'signed full native owner bytes differ: '+l.key);
  const isStillCurrent=()=>{
   try{
    return baseGuard(input,r,g,rm,gm)&&Object.values(road).every(l=>r.getAttribute(l.key)===l.attribute&&l.attribute.array===l.array&&equals(wire(l.array),l.snapshot))
      &&floor.every(l=>(l.key==='index'?g.index:g.getAttribute(l.key))===l.attribute&&l.attribute.array===l.array&&equals(wire(l.array),l.snapshot));
   }catch{return false;}
  };
  ok(isStillCurrent(),'live original changed before compile');
  candidate=new BufferGeometry();
  let cursor=0;
  for(const k of LANES){
   const base=road[k].snapshot,packed=k==='roadSurface',width=packed?2:12,sp=width*(NEW+JOIN);
   const data=new Uint8Array(base.length+sp);
   data.set(base);data.set(payload.subarray(cursor,cursor+sp),base.length);cursor+=sp;
   ok(await digest(data)===PINS.candidate[k].sha256,'full combined lane does not match '+k);
   candidate.setAttribute(k,packed?new BufferAttribute(new Int8Array(data.buffer),2,true):new Float32BufferAttribute(new Float32Array(data.buffer),3));
  }
  ok(cursor===payload.length,'unconsumed optional payload bytes');
  const indices=new Uint16Array(N-(HIGH-LOW)+NEW+JOIN);
  let i=0;for(let k=0;k<LOW;k++)indices[i++]=k;
  for(let k=0;k<NEW;k++)indices[i++]=N+k;
  for(let k=HIGH;k<N;k++)indices[i++]=k;
  for(let k=0;k<JOIN;k++)indices[i++]=N+NEW+k;
  ok(i===indices.length&&await digest(wire(indices))===PINS.candidate.index.sha256,'full combined index does not match');
  candidate.setIndex(new Uint16BufferAttribute(indices,1));
  candidate.computeBoundingBox();candidate.computeBoundingSphere();
  ok(isStillCurrent(),'live original changed while building detached geometry');
  return {state:'ready',geometry:candidate,sourceGuard:isStillCurrent};
 }catch(e){candidate?.dispose();return{state:'stock',reason:e instanceof Error?e.message:String(e)};}
}

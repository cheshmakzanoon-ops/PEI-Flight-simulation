import {test} from 'node:test';
import {equal,ok} from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferAttribute,BufferGeometry,Matrix4} from 'three';
import {prepareRoadVariants} from './road-variants.ts';
const p=process.env.KENSINGTON_ROAD_FIXTURE;
const load=async(k)=>Uint8Array.from(readFileSync(new URL('./ABI/'+k,import.meta.url))).buffer;
function input(){
 const g=new BufferGeometry(),matrix=new Matrix4().makeTranslation(-32500,0,7500);
 for(const [name,w]of [['position',3],['normal',3],['color',3],['roadSurface',2]]){
  const b=Uint8Array.from(readFileSync(p+'/road-'+name+'.bin')).buffer;
  g.setAttribute(name,new BufferAttribute(name==='roadSurface'?new Int8Array(b):new Float32Array(b),w,name==='roadSurface'));
 }
 return {geometry:g,world:matrix,load};
}
test('native subset exact producer: older ABI unchanged, road floated grade gives way to same-XZ close section',{skip:!p},async()=>{
 const s=input(),out=await prepareRoadVariants(s);
 ok(out);equal(out.retained.index.count,9234);equal(out.neutral.attributes.position.count,5961);
 equal(out.physical.attributes.position.count,5961);
 equal(out.retained.attributes.roadSurface.normalized,true);
 equal(out.retained.attributes.roadSurface.array instanceof Int8Array,true);
 equal(out.physical.attributes.roadSurface.normalized,false);
 equal(out.physical.attributes.roadSurface.array instanceof Float32Array,true);
 equal(s.geometry.index,null);equal(s.geometry.attributes.position.count,9258);
 equal(out.still(),true);out.dispose();equal(out.still(),false);
 const t=input();t.geometry.attributes.roadSurface.array[0]^=1;
 equal(await prepareRoadVariants(t),undefined);
});
test('a replaced variant byte, wrong owner and canceled request all fail closed',{skip:!p},async()=>{
 const a=input();a.world.elements[12]-=.01;
 equal(await prepareRoadVariants(a),undefined);
 const b=input();b.load=async(k)=>{
  const p=await load(k);if(k==='physical-position.bin')new Uint8Array(p)[0]^=1;return p;
 };
 equal(await prepareRoadVariants(b),undefined);
 const controller=new AbortController();controller.abort();equal(await prepareRoadVariants(input(),controller.signal),undefined);
});

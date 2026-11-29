import {test,after} from 'node:test';
import A from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {checkedRatios,affineLiveCrown} from '../src/live-crown.ts';
import {makeLiveCrownStudio} from '../src/v3-model.ts';
import {interiorRange} from '../src/ground.ts';
import type {StudySource} from '../src/model.ts';
const H=(a:Uint8Array)=>createHash('sha256').update(a).digest('hex');
const read=(p:string)=>fs.readFileSync(new URL('../'+p,import.meta.url));
const source=JSON.parse(read('source.json').toString()) as StudySource,raw=read('stand-crown.json'),proof=JSON.parse(raw.toString());
const scene=makeLiveCrownStudio(source,proof);after(()=>scene.dispose());
test('exact original approved 189/191 rows, reject forged duplicate, substitute height and missing ratio',()=>{
 A.equal(H(raw),'e72778472d0a38c242f284fb3f79ce94ea5dc6d9266118ae6b4a1cb918e3bcb8');
 A.equal(checkedRatios(source.roots,proof).size,189);
 const s=structuredClone(proof);s.samples[1]=s.samples[0];A.throws(()=>checkedRatios(source.roots,s));
 s.samples[1]=structuredClone(proof.samples[1]);s.samples[3].height+=.016;A.throws(()=>checkedRatios(source.roots,s));
 s.samples[3]=structuredClone(proof.samples[3]);const p=s.samples.find((a:{ratio:number|null})=>a.ratio===null);
 p.ratio=.38;p.standBase=p.height*p.ratio;A.throws(()=>checkedRatios(source.roots,s));
 A.throws(()=>checkedRatios(source.roots,{...proof,tile:'a'.repeat(64)}));
});
test('positive physical live-crown scale preserves both anchors and exact normal derivative',()=>{
 for(const q of [[1,2,4],[9,8,16],[1.5,2.3,9]]){
  const [b,c,d]=q,f=affineLiveCrown(b,c,d);
  A.equal(f.point(b),c);A.equal(f.point(d),d);A.ok(f.slope>0);
  let p=c;
  for(let i=1;i<100;i++){const x=b+(d-b)*i/100;
   A.ok(f.point(x)>p);
   A.ok(Math.abs((f.point(x+1e-5)-f.point(x-1e-5))/(2e-5)-f.slope)<.000003);
   p=f.point(x);
  }
 }
 A.throws(()=>affineLiveCrown(0,0,0));A.throws(()=>affineLiveCrown(2,4,3));
});
test('actual tree vertices obey planted grade/top source ratio exactly to float32, indices, foliage XZ, and trunk seat unchanged',()=>{
 const X=scene.old.geometry,Y=scene.art.geometry,P=X.getAttribute('position'),Q=Y.getAttribute('position'),Z=Y.getAttribute('normal');
 A.deepEqual(X.index!.array,Y.index!.array);A.equal(X.index!.count,202386*3);
 const dict=new Map(scene.moves.map(m=>[m.key,m]));
 for(const v of scene.art.spans){
  const val=dict.get(v.key);
  if(!val)continue;
  let low=Infinity,top=-Infinity,bottom=Infinity;
  for(let j=v.from;j<v.to;j++){
   if(Y.getAttribute('foliage').getX(j)>0){A.equal(P.getX(j),Q.getX(j));A.equal(P.getZ(j),Q.getZ(j));}
   A.ok(Math.abs(Math.hypot(Z.getX(j),Z.getY(j),Z.getZ(j))-1)<1e-6);
   const y=Q.getY(j);if(Y.getAttribute('foliage').getX(j)>0)low=Math.min(low,y);top=Math.max(top,y);bottom=Math.min(bottom,y);
  }
  const count=v.root.row[5]>=2?12:24;
  for(const attr of ['position','normal']){
   const a=X.getAttribute(attr),b=Y.getAttribute(attr);
   A.deepEqual(a.array.slice(v.from*3,(v.from+count)*3),b.array.slice(v.from*3,(v.from+count)*3));
  }
  A.equal(top,val.top);A.equal(bottom,val.root);A.ok(Math.abs((low-val.grade)/(top-val.grade)-val.ratio)<.000001);
 }
 for(const n of ['paint','foliage','owner','authoredShape'])A.deepEqual(X.getAttribute(n).array,Y.getAttribute(n).array);
});
test('two unknown ratios and 1,056 context stems retain every V2 typed lane, not just positions',()=>{
 const X=scene.old.geometry,Y=scene.art.geometry;
 const dict=new Set(scene.moves.map(m=>m.key));
 for(const span of scene.art.spans){
  if(dict.has(span.key))continue;
  for(const n of ['position','normal','paint','foliage','owner','authoredShape','lightOcclusion']){
    const a=X.getAttribute(n),b=Y.getAttribute(n);
    A.deepEqual(a.array.slice(a.itemSize*span.from,a.itemSize*span.to),b.array.slice(b.itemSize*span.from,b.itemSize*span.to));
  }
 }
 A.equal(scene.art.spans.filter(q=>!dict.has(q.key)&&q.root.eligible).length,2);
});
test('original V2 lens, receiver and opaque arms remain exact; actual new solar projection alone touches old admitted floor',()=>{
 const old=scene.ground,after=scene.updatedGround;
 A.deepEqual(old.stats.shadowSharedSolarGrid,after.stats.shadowSharedSolarGrid);
 A.deepEqual(old.geometry.getAttribute('position').array,after.geometry.getAttribute('position').array);
 A.deepEqual(old.old.rgba,after.old.rgba);
 const q=old.finish,m=after.finish;
 let n=0;
 for(let i=0;i<q.rgba.length;i+=4){
  const j=i/4;A.equal(q.rgba[i+3],m.rgba[i+3]);
  if(q.rgba[i]===m.rgba[i]&&q.rgba[i+1]===m.rgba[i+1]&&q.rgba[i+2]===m.rgba[i+2])continue;
  n++;A.notEqual(old.shadowBaseline[j],after.shadowBaseline[j]);
  const x=q.box[0]+j%q.width+.5+source.origin[0],z=q.box[1]+Math.floor(j/q.width)+.5+source.origin[2];
  A.ok(interiorRange(source,x,z)>2);
 }
 A.ok(n>1000&&n<15000);
 for(const frame of ['300','650']){
  const a=scene.select(frame,'reference'),b=scene.select(frame,'crown'),c=scene.select(frame,'finish');
  A.equal(a.camera,b.camera);A.equal(b.camera,c.camera);
  A.equal(a.field,b.field);A.notEqual(b.field,c.field);A.equal(a.layer,scene.old);A.equal(b.layer,scene.art);A.equal(c.layer,scene.art);
 }
});

import {readFileSync as read}from'node:fs';import{test}from'node:test';
import{createHash}from'node:crypto';import assert from'node:assert/strict';
import {BufferAttribute,BufferGeometry,Matrix4,LinearFilter,RGBAFormat}from'three';
import {LOT_GROUND,LOT_GROUND_DECLARATIONS,LOT_GROUND_PASS,spliceLotGround,prepareLotGround,referenceMask,referenceGround}from'./lot-ground.ts';

const D=process.env.EXACT_STREET_LANES;
const chart=new Uint8Array(read('LOT-GROUND.rgba'));
const fit=JSON.parse(read('FIT.json')),p=JSON.parse(read('PRELOCK.json'));
const src=()=>({vertexShader:read(D+'/ground.vert','utf8'),fragmentShader:read(D+'/ground.frag','utf8')});
const H=b=>createHash('sha256').update(b).digest('hex');
function seat(){
 const attr=(k,num,ty)=>new BufferAttribute(new ty(Uint8Array.from(read(D+'/ground-'+k+'.bin')).buffer),num);
 const geometry=new BufferGeometry(),pp=attr('position',3,Float32Array);
 pp.needsUpdate=true;pp.needsUpdate=true;
 geometry.setAttribute('position',pp);geometry.setAttribute('uv',attr('uv',2,Float32Array));geometry.setIndex(attr('index',1,Uint16Array));
 return {id:LOT_GROUND.id,geometry,matrixWorld:new Matrix4().fromArray(LOT_GROUND.matrix)};
}
const rgbaAt=(i,j)=>Array.from(chart.slice((j*256+i)*4,(j*256+i)*4+4));
const xy=(i,j)=>{const [x,z,w,h]=LOT_GROUND.box;return [x+(i+.5)*w/256,z+(j+.5)*h/256];};
test('finite separate custom ground contours; old AEB footprint and finite dry stock floor receipt',()=>{
 assert.equal(H(chart),LOT_GROUND.chartSHA256);assert.equal(fit.prelockSHA256,H(read('PRELOCK.json')));
 const seen=[0,0];let bounds=[Infinity,Infinity,-Infinity,-Infinity];
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
  const [a,b,c]=rgbaAt(i,j);assert(!(a>0&&b>0));if(a>0)seen[0]++;if(b>0)seen[1]++;
  if(i<2||i>253||j<2||j>253)assert(a===0&&b===0&&c===0);
  if(a||b||c){bounds=[Math.min(bounds[0],i),Math.min(bounds[1],j),Math.max(bounds[2],i),Math.max(bounds[3],j)];}
 }
 assert.deepEqual(seen,[653,428]);assert(bounds[0]>2&&bounds[2]<253);
 assert.deepEqual(fit.roles.map(f=>f.shippedFloorChecks.map(r=>[r.facet,r.coverGSigned])),[[[12421,255]],[[12422,255]]]);
 assert(fit.roles.every(f=>f.footprintDistanceM>.025&&f.stockRoadDistanceM[0]>9&&f.otherBuildingDistanceM[0]>14));
 assert(p.holds.privateWalk&&p.holds.doorstep&&p.holds.formalGardenOrParcel&&p.holds.individualPlants);
});
test('reference four-tap orientation, finite exact no-op, contrast and derivative falloff',()=>{
 const old=Object.freeze([.083,.074,.062]);
 let rock,leaf;const materialCellCounts=[0,0];
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
  const [a,b,c,d]=rgbaAt(i,j);
  if(a>=234&&rock===undefined)rock=[i,j,a,b,c,d];
  if(b>=226&&leaf===undefined)leaf=[i,j,a,b,c,d];
  if(a||b){
   const q=referenceGround(old,[a/255,b/255,c/255,d/255],90,.20,254,1);
   if(Math.max(...q.map((f,k)=>Math.abs(f-old[k])))>.012)materialCellCounts[a>0?0:1]++;
  }
 }
 assert(rock&&leaf);
 // Entire rendered chart, not cherry picked very bright inputs, retains
 // a material contribution in many source cells beyond the AO contact.
 // This is not the prospective 1x display-pixel gate.
 assert.deepEqual(materialCellCounts,[134,244]);
 for(const [i,j,...expected]of [rock,leaf]){
  const x=referenceMask(chart,...xy(i,j));assert.deepEqual(x,expected.map(v=>v/255));
  const peak=referenceGround(old,x,90,.2,254,1);
  assert.notDeepEqual(peak,old);
  // A green sample may dip below .04 in its blue albedo by design;
  // conservative stress bound from the literal palette worst-case plus AO.
  assert(peak.every(d=>d>=.032&&d<=.134));
  const Y=r=>.2126*r[0]+.7152*r[1]+.0722*r[2];
  assert(Y(peak)<=1.27*Y(old));
  const dark=[.001,.0009,.00084];
  assert(Y(referenceGround(dark,x,90,.2,254,1))<=1.27*Y(dark));
  for(const q of [[90,.2,254,0],[90,.2,252,1],[151,.2,254,1],[90,.93,254,1]])assert.strictEqual(referenceGround(old,x,...q),old);
  const near=referenceGround(old,x,100,.92,254,1);
  assert(Math.max(...near.map((d,k)=>Math.abs(d-old[k])))<.0001);
 }
 for(const p of [[-33814,6530],[-33809,6514],[-33760,6519]])assert.deepEqual(referenceMask(chart,...p),[0,0,0,0]);
});
test('exact source removes to original and only reuses precomputed derivatives, with authored gain default off',async()=>{
 const old=src(),r=seat(),ref=await prepareLotGround({receiver:r,actualLinked:old,chart});assert(ref);
 const {fragmentShader:f,vertexShader:v}=ref.linkedReference;
 assert.equal(v,old.vertexShader);
 assert.equal(f.replace(LOT_GROUND_DECLARATIONS+'\n','').replace(LOT_GROUND_PASS,''),old.fragmentShader);
 assert(!/(dFdx|dFdy|fwidth|discard|gl_FragColor)/.test(LOT_GROUND_PASS));assert(LOT_GROUND_PASS.includes('textureLod'));
 const {kgLotMask:m,kgLotGain:g}=ref.uniforms;
 assert.equal(g.value,0);assert(m.value.isDataTexture&&m.value.format===RGBAFormat);
 assert.equal(m.value.minFilter,LinearFilter);assert.equal(m.value.magFilter,LinearFilter);assert.equal(m.value.generateMipmaps,false);
 assert.equal(m.value.flipY,false);assert.notEqual(m.value.image.data.buffer,chart.buffer);
 assert(ref.sameReceiver(r));
 let deaths=0;m.value.addEventListener('dispose',()=>deaths++);
 g.value=1;ref.dispose();ref.dispose();assert.equal(g.value,0);assert.equal(deaths,1);
 assert(!ref.sameReceiver(r));
});
test('refuse special source, arbitrary geometry/index/texture changes, survey normal and stale live attr',async()=>{
 const receiver=seat(),actualLinked=src();
 assert(spliceLotGround(actualLinked));
 const corrupted={...actualLinked,fragmentShader:actualLinked.fragmentShader+'\n// untouched? no'};
 assert(await prepareLotGround({receiver,actualLinked:corrupted,chart})===undefined);
 const mismatch=seat();mismatch.matrixWorld.elements[12]+=Number.EPSILON*32768;
 assert.equal(await prepareLotGround({receiver:mismatch,actualLinked,chart}),undefined);
 const role=seat();role.geometry.setAttribute('normal',new BufferAttribute(new Float32Array(12769*3),3));
 assert.equal(await prepareLotGround({receiver:role,actualLinked,chart}),undefined);
 const e=seat();e.geometry.getIndex().array[0]^=1;
 assert.equal(await prepareLotGround({receiver:e,actualLinked,chart}),undefined);
 const bad=chart.slice();bad[40]=12;assert.equal(await prepareLotGround({receiver,actualLinked,chart:bad}),undefined);
 const good=await prepareLotGround({receiver,actualLinked,chart});assert(good);
 receiver.geometry.getAttribute('position').needsUpdate=true;
 assert(!good.sameReceiver(receiver));good.dispose();
 assert(!spliceLotGround({...actualLinked,fragmentShader:'#define SURVEY_LIGHT\n'+actualLinked.fragmentShader}));
 assert(!spliceLotGround({...actualLinked,fragmentShader:actualLinked.fragmentShader+'\n col=stationGround(col,p.xz,coast);'}));
});

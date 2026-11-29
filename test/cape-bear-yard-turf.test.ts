import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const url=new URL('../tools/qa/cape-bear-yard/turf/',import.meta.url);
const read=(name:string)=>readFileSync(new URL(name,url));
const json=(name:string)=>JSON.parse(read(name).toString('utf8'));
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');

test('Cape Bear grass coverage remains the exact approved source derivative',()=>{
 const r=json('coverage-receipt.json'),m=r.mask,w=read('coverage.u8');
 assert.equal(r.prelockSHA256,sha(read('coverage-prelock.json')));
 assert.equal(r.largestSourceComponentsM2[0],2237);
 assert.equal(m.sha256,sha(w));
 assert.deepEqual(m.size,[94,74]);assert.equal(w.length,94*74);
 assert.equal(w.filter(x=>x>0).length,1050);
 assert.ok(m.minExactContinuousDistanceToOriginalSourceEdge>1.54);
 for(let c=0;c<94;c++){assert.equal(w[c],0);assert.equal(w[73*94+c],0)}
 for(let r=0;r<74;r++){assert.equal(w[r*94],0);assert.equal(w[r*94+93],0)}
});

test('Cape Bear close grass treatments preserve the actual receiver, wet support and fallback',()=>{
 for(const [name,rgb,strong]of [['recorded-colour-only.json',39714,32599],['recorded-material-compare.json',40014,32871]] as const){
  const r=json(name),f=r.captures[0],s=f.score;
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.outsideRequests,[]);assert.equal(r.captures.length,1);
  assert.equal(f.glError,0);assert.ok(f.pinExact&&s.alphaIdentical&&s.exactRestore&&s.turfSameDraws);
  assert.equal(f.pins.length,28);
  assert.deepEqual([s.turfRGB,s.turfStrongRGB],[rgb,strong]);
  assert.equal(s.turfExteriorRGB,0);assert.equal(s.turfWetRGB,0);assert.ok(s.turfWaterScope>20000);
  if(name.includes('material')){
   assert.deepEqual([s.naturalRGB,s.naturalOver2,s.naturalWetPixels],[39704,31828,20407]);
   assert.equal(s.naturalExteriorRGB,0);assert.equal(s.naturalChangedWet,0);assert.ok(s.naturalSameDraws);
  }
 }
});

import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {inside,edgeDist,localGroundContact} from './shade.ts';
const h=b=>createHash('sha256').update(b).digest('hex');
const asset=read(new URL('./GROUND-SEED.json.gz',import.meta.url));
const {width,height,dx,bounds,rigs,ownedGround}=JSON.parse(gunzipSync(asset));
assert.deepEqual([width,height,dx],[230,262,.5]);
assert.deepEqual(bounds,[72503,15708,72618,15839]);
assert.deepEqual(rigs.map(r=>r.id),[1,75,169,180,183]);
const field=Buffer.alloc(width*height*2);
let previous=-1;
for(const [i,id,y,coast] of ownedGround){
 assert.ok(Number.isSafeInteger(i)&&i>previous&&i>=width&&i<width*(height-1)&&i%width>0&&i%width<width-1);previous=i;
 assert.ok(Number.isFinite(y)&&coast>=38);
 const rig=rigs.find(r=>r.id===id),x=bounds[0]+(i%width+.5)*dx,z=bounds[1]+(Math.floor(i/width)+.5)*dx;
 assert.ok(rig&&!inside([x,z],rig.ring)&&edgeDist([x,z],rig.ring)<rig.reach-dx*Math.SQRT2);
 const r=localGroundContact([x,z],y,[rig],coast);
 field[i*2]=Math.round(r.shade*255);
 field[i*2+1]=Math.round(r.mix*255);
}
const packed=gzipSync(field,{level:9});
assert.equal(h(field),'d076c88406aa496c0366d183fe9ce34ec098e296e44c3ada165b50ccb1ac1705');
assert.equal(h(packed),'d12dc6c75e548f1326b7a0be5950aa5f5786f5f887a71dddd4b420ec84a950c4');
write('harbour-contact.rg.gz',packed);
console.log('Exact 4822 B contact atlas reproduced from five source rings and finite original ground samples.');

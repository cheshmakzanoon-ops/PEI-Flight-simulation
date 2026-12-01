import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BufferAttribute,BufferGeometry} from 'three';
import {SpinnakersStreet} from '../src/render/summerside-street-grade/session.ts';
const get=()=> {
 const s=new SpinnakersStreet<object>() as unknown as {
  peerProof(q?:{ground:{seam:string;geometry:BufferGeometry};walk:{geometry:BufferGeometry}}):string
 };
 return s.peerProof.bind(s);
};
const attr=(n:number,size:number)=>new BufferAttribute(new Float32Array(n*size),size);
const ground=()=>new BufferGeometry().setAttribute('position',attr(12769,3)).setAttribute('uv',attr(12769,2))
 .setIndex(new BufferAttribute(new Uint16Array(75264),1));
const walk=()=>new BufferGeometry().setAttribute('position',attr(6492,3)).setAttribute('normal',attr(6492,3))
 .setAttribute('uv',attr(6492,2)).setAttribute('walkStyle',attr(6492,3));
test('only recognized, present typed original peer fields can expose a pending digest, never a wrong digest',async()=>{
 const peer=get();
 const g=ground(),w=walk(),q={ground:{seam:'112:8,8,8,8',geometry:g},walk:{geometry:w}};
 assert.equal(peer(), 'lost');
 assert.equal(peer({...q,ground:{...q.ground,seam:'056:no'}}), 'lost');
 assert.equal(peer({...q,walk:{geometry:walk().setAttribute('walkStyle',attr(100,2))}}),'lost');
 assert.equal(peer(q),'waiting');
 for(let i=0;i<125&&peer(q)==='waiting';i++)await new Promise<void>(done=>setTimeout(done,2));
 assert.equal(peer(q),'lost'); // all test buffers are zero, not signed model data.
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {Raycaster,Vector3,Mesh,FrontSide,BufferGeometry,BufferAttribute} from 'three';
import {PARTS,designFor,geometryOf,glazingRect} from '../src/joinery.ts';
import {prepareTignishDepth,exactComplement,SOURCE_DIGESTS,COUNT,TARGETS,sha256} from '../src/source.ts';
import {makeTignishDepthMaterial}from'../src/material.ts';
const raw=k=>read(new URL('../input/'+k,import.meta.url));
const inputs=()=>Object.fromEntries(Object.keys(SOURCE_DIGESTS).map(k=>[k,raw(k)]));
const o=await prepareTignishDepth(inputs());
test('only the three signed owner wall sides are admitted, with exact old corners and positive interior clearance',()=>{
 assert.deepEqual(o.ownerProof.map(o=>[o.owner,...o.stockSpan]),[[237,14490,14496],[262,16119,16125],[354,21222,21228]]);
 assert.deepEqual(o.ownerProof.map(q=>q.physical.sourceEdge),[4,5,3]);
 assert.deepEqual(o.parts.map(p=>p.design.openings.length),[3,2,2]);
 assert.equal(new Set(o.parts.map(p=>p.design.style)).size,3);
 for(const [i,p]of o.parts.entries()){
  const typed=[...p.P];const vertices=p.P.length/3;
  assert(vertices>0&&vertices%3===0);
  assert.equal(p.P.length,p.N.length);assert.equal(p.P.length,p.C.length);assert.equal(p.UV.length,vertices*2);
  assert.equal(p.role.length,vertices);
  for(const a of [p.wall.a,p.wall.A,p.wall.B,p.wall.b])assert(
   Array.from({length:vertices},(_,k)=>typed.slice(3*k,3*k+3)).some(t=>t.every((x,j)=>Object.is(x,a[j]))));
  assert(o.ownerProof[i].physical.reserves.every(x=>x.nonOwnerPerimeterClearM>.35));
  assert(o.ownerProof[i].physical.f32RoundErrorM<.00018);
 }
});
test('Seven openings are true opaque geometry with rays terminating 24 cm inside instead of on the original wall plane',()=>{
 const g=makeTignishDepthMaterial();
 assert.equal(g.side,FrontSide);assert(!g.transparent&&g.depthWrite&&g.depthTest);
 for(const s of o.parts){
  const m=new Mesh(geometryOf([s]),g);m.updateMatrixWorld(true);
  const dir=new Vector3(...s.axes.normal).negate();
  const cast=(u,y)=>{
   const p=new Vector3(...s.map([u,y,0])).addScaledVector(dir,-3);
   return new Raycaster(p,dir,1,4).intersectObject(m,false)[0];
  };
  for(const aperture of s.design.openings){
   const [l,b,r,t]=glazingRect(aperture);
   for(const u of [.419,.573])for(const y of [.383,.614]){
    const h=cast(l+(r-l)*u,b+(t-b)*y);assert(h, 'unclosed aperture after real ray');
    assert.equal(s.role[h.face.a],PARTS.indexOf('glass'));
    assert(Math.abs(h.distance-3.242)<.00025);
   }
   const [a,c,d,e]=aperture.rect;
   for(const h0 of [.053,.187,.312,.447,.551,.731,.877,.967]){
    const h=cast(a+(d-a)*h0,c+(e-c)*.429);assert(h,'gap or inward-facing jamb masks a physical plane');
    assert(h.distance>2.9998&&h.distance<3.2422);
   }
  }
  const opaque=cast(.17,(s.design.band+s.design.fascia)/2);
  assert(opaque&&Math.abs(opaque.distance-3)<.00017);
  m.geometry.dispose();
 }
 g.dispose();
});
test('all 33,258 untouched old index words stay in sequence; only the exact 18 selected words are removed',()=>{
 const kept=exactComplement(),drop=new Set(TARGETS.flatMap(([,lo])=>Array.from({length:6},(_,i)=>lo+i)));
 assert(kept instanceof Uint16Array&&kept.length===COUNT-18&&Array.from(kept).every((x,i)=>!drop.has(x)&&(!i||x>kept[i-1])));
 assert.deepEqual([...drop],[14490,14491,14492,14493,14494,14495,16119,16120,16121,16122,16123,16124,21222,21223,21224,21225,21226,21227]);
 for(const h of [3030,3066,21918,21959,32064,32106])assert(kept.includes(h)); // other /48, /371, /573 always remain
});
test('one bounded batch keeps packed colours, normals, opaque material roles and deterministic detached buffers',async()=>{
 const a=o.makeGeometry(),b=o.makeGeometry();
 const words=q=>new Uint8Array(q.array.buffer);
 assert.equal(a.groups.length,0);assert.equal(a.index,null);assert(a.getAttribute('position').count<1024);
 assert.deepEqual(Object.keys(a.attributes).sort(),['color','joineryRole','normal','position','uv']);
 assert(a.getAttribute('joineryRole').array instanceof Uint8Array&&!a.getAttribute('joineryRole').normalized);
 for(const k of Object.keys(a.attributes))assert.equal(await sha256(words(a.getAttribute(k))),await sha256(words(b.getAttribute(k))));
 assert(b.getAttribute('position').getY(0)>0);a.getAttribute('position').setY(0,0);
 assert.notEqual(a.getAttribute('position').getY(0),b.getAttribute('position').getY(0));a.dispose();b.dispose();
});
test('unknown owner/span/corner/browser profile and truncated original attribute never grant a geometry copy',async()=>{
 for(const k of Object.keys(SOURCE_DIGESTS)){
  const p=inputs();p[k][2]^=1;await assert.rejects(prepareTignishDepth(p),/wrong resolved/);
 }
 await assert.rejects(prepareTignishDepth({...inputs(),survey:new Uint8Array(5)}),/missing original signed/);
 assert.throws(()=>designFor(4,1,6),/unsupported ordinary/);
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(12),3));
 await assert.rejects(o.complementFor(g,'foreign'),/wrong finite/);
 await assert.rejects(o.complementFor(g,'node-only'),/foreign original/);
});

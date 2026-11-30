import assert from 'node:assert/strict';
import {test} from 'node:test';
import {estimateFrontage as E} from './frontage-wide.ts';
const p=(x,z)=>({x,z});
const ring=[p(0,0),p(11,0),p(11,9),p(0,9)];
const home={id:'q/test',ring};
const street={a:p(-25,-12),b:p(31,-12),ordinal:19,paved:true,deck:false};
test('road-side estimate honors footprint winding and gives a geometric projection only',()=>{
 const q=E(home,[street],[]);assert.deepEqual(q,{edge:0,ordinal:19,nearM:12,farM:12,aligned:1,modeled:true});
 const rev=[...ring].reverse();const p=E({id:home.id,ring:rev},[street],[]);
 assert.equal(p.edge,2); assert.equal(p.nearM,q.nearM);
});
test('a nearer blocked road never creates a specified opening',()=>{
 const obstruct={id:'q/block',ring:[p(1,-7),p(10,-7),p(10,-3),p(1,-3)]};
 assert.equal(E(home,[street],[obstruct]),undefined);
});
test('an equally plausible corner is unclassified, regardless of segment traversal order',()=>{
 const east={...street,a:p(23,-40),b:p(23,38),ordinal:21};
 assert.equal(E(home,[street,east],[]),undefined);
 assert.equal(E(home,[east,street],[]),undefined);
});
test('misaligned, close end touches, decks and dirt never create a front assignment',()=>{
 for(const s of [{...street,a:p(17,-11),b:p(17,5)},{...street,a:p(5,-18),b:p(5,-12)},
 { ...street,deck:true},{...street,paved:false},{...street,a:p(-50,-49),b:p(50,-49)}])assert.equal(E(home,[s],[]),undefined);
});
test('a single ordinal still requires consecutive physical chords',()=>{
 const short={...street,a:p(2,-12),b:p(4,-12)},other={...street,a:p(7,-12),b:p(14,-12),ordinal:24};
 assert.equal(E(home,[short,other],[]),undefined);
 const z=E(home,[short,{...other,ordinal:short.ordinal}],[]);
 assert.equal(z,undefined);
 const a={...short,a:p(0,-12),b:p(5,-12)}, b={...short,a:p(5,-12),b:p(12,-12)};
 assert.equal(E(home,[a,b],[])?.edge,0);
});
test('overlapping and malformed footprints fail closed',()=>{
 assert.equal(E({id:home.id,ring:[p(0,0),p(0,0),p(1,1),p(0,1)]},[street],[]),undefined);
 const all={id:'q/frame',ring:[p(-10,-13),p(13,-13),p(13,4),p(-10,4)]};
 assert.equal(E(home,[street],[all]),undefined);
});
test('small occluder between the two rays and exact tangent are vetoes',()=>{
 const block={id:'center',ring:[p(5,-8),p(6,-8),p(6,-4),p(5,-4)]};
 const tangent={id:'touch',ring:[p(5,-13),p(6,-13),p(6,-12),p(5,-12)]};
 assert.equal(E(home,[street],[block]),undefined);
 assert.equal(E(home,[street],[tangent]),undefined);
});
test('two comparably close names along the same face are ambiguous',()=>{
 const other={...street,a:p(-25,-13),b:p(31,-13),ordinal:32};
 assert.equal(E(home,[street,other],[]),undefined);
});

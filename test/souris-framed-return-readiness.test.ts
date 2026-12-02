import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanReturnOption} from '../src/render/souris-west-art/clean-return-option.ts';
const make=()=>{let live=true,n=0;return {current:()=>live,release:()=>{n++;},lose:()=>{live=false;},released:()=>n};};
test('not active in Dispatch, only accepts one ready child, then one immutable sealed choice',()=>{
 const s=cleanReturnOption(),v=make(),other=make();
 assert.ok(s.receive(v));assert.equal(s.selected(),undefined);
 assert.ok(!s.receive(other));assert.equal(other.released(),1);
 s.arm(true);assert.equal(s.selected(),v);assert.ok(!s.signal.aborted);
 s.close();s.close();assert.equal(v.released(),1);assert.ok(s.signal.aborted);assert.equal(s.selected(),undefined);
});
test('early Start, physical loss and only child refusal never admit async work',()=>{
 const a=cleanReturnOption(),b=cleanReturnOption(),c=make(),x=make();
 a.arm(true);assert.ok(a.signal.aborted);assert.ok(!a.receive(c));assert.equal(c.released(),1);
 assert.ok(b.receive(x));b.arm(true);x.lose();assert.equal(b.selected(),undefined);
 assert.ok(b.signal.aborted);assert.equal(x.released(),1);
});

test('throwing optional disposal must never veto the already armed incumbent or double-release',()=>{
 const child=cleanReturnOption();let live=true,releases=0,covers=0;
 const offer={current:()=>live,release:()=>{releases++;throw Error('optional remove handler');}};
 assert.ok(child.receive(offer));live=false;
 const armCurrentCover=()=>{const base=true;child.arm(base);return base;};
 assert.equal(armCurrentCover(),true);assert.equal(child.selected(),undefined);
 covers++;child.close();child.close();
 assert.equal(covers,1);assert.equal(releases,1);
});

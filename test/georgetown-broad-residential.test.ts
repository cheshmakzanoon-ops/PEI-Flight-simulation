import {strict as assert} from 'node:assert';
import test from 'node:test';
import {BufferAttribute,BufferGeometry} from 'three';
import {broadMatteDraw,broadMatteSlot} from '../src/render/georgetown-matte/broad-slot.ts';
import {exactBroadUploads,type BroadNative,type BroadUpload} from '../src/render/georgetown-matte/broad-native.ts';

const settle=()=>new Promise<void>(resolve=>setImmediate(resolve));
test('Georgetown cannot install residential work that completes after a normal early Begin',async()=>{
 const owner={};
 let dispose=0,resolve:((look:{current:()=>boolean;dispose:()=>void})=>void)|undefined;
 const hung=broadMatteSlot(()=>owner);
 hung.prepare(true,()=>new Promise(r=>{resolve=r;}));
 await settle();
 assert.equal(hung.begin(true),false);
 assert.ok(resolve);
 resolve({current:()=>true,dispose:()=>{dispose++;}});
 await settle();
 assert.equal(hung.phase(),'closed');
 assert.equal(hung.active(),undefined);
 hung.close();
 assert.equal(dispose,1);
});
test('Georgetown accepts a residential option only with a proved offer and the original accepted seat',async()=>{
 let actor:object={};
 const original=actor,look={current:()=>true,dispose:()=>{}};
 const yes=broadMatteSlot(()=>actor);
 yes.prepare(true,async()=>look);
 await settle();
 assert.equal(yes.witness(a=>a===look),true);
 assert.equal(yes.begin(true),true);
 assert.equal(yes.active(),look);
 actor={};
 assert.equal(yes.active(),undefined);
 assert.equal(yes.phase(),'closed');

 const no=broadMatteSlot(()=>original);
 no.prepare(true,async()=>look);
 await settle();
 assert.equal(no.witness(()=>true),true);
 assert.equal(no.begin(false),false);
 assert.equal(no.active(),undefined);
});
test('Georgetown declines to draw the incumbent over a forwarded optional write',()=>{
 let old=0,retired=0;
 const fallback=()=>{old++;},retire=()=>{retired++;};
 assert.equal(broadMatteDraw(()=>false,()=>true,fallback,retire),'incumbent');
 assert.equal(old,1);
 assert.equal(broadMatteDraw(({check,wrote})=>{
  assert.ok(check());wrote();assert.ok(!check());
  throw Error('driver raised after the forwarding boundary');
 },()=>true,fallback,retire),'retired');
 assert.equal(old,1);
 assert.equal(broadMatteDraw(()=>false,()=>false,fallback,retire),'unavailable');
 assert.equal(old,1);
 assert.equal(retired,3);
});
test('Georgetown requires the same uploaded allocations and buffers used by the proposed real draw',()=>{
 const geometry=new BufferGeometry();
 const attribute=new BufferAttribute(new Float32Array(9),3);
 const indexed=new BufferAttribute(new Uint16Array([0,1,2]),1);
 const buffer={} as WebGLBuffer,ebo={} as WebGLBuffer;
 const native:BroadNative={program:{} as WebGLProgram,vao:{} as WebGLVertexArrayObject,ebo,
  gain:{} as WebGLUniformLocation,geometry,indexed,lanes:[{slot:0,buffer,source:attribute,bytes:attribute.array.byteLength}]};
 const gl={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963} as const;
 const b:BroadUpload={array:attribute.array,buffer,target:gl.ARRAY_BUFFER,version:attribute.version};
 const e:BroadUpload={array:indexed.array,buffer:ebo,target:gl.ELEMENT_ARRAY_BUFFER,version:indexed.version};
 assert.ok(exactBroadUploads(gl,native,[b,e]));
 assert.ok(!exactBroadUploads(gl,native,[b]));
 assert.ok(!exactBroadUploads(gl,native,[{...b,array:b.array.slice()},e]));
 assert.ok(!exactBroadUploads(gl,native,[{...b,buffer:ebo},e]));
 assert.ok(!exactBroadUploads(gl,native,[b,{...e,target:gl.ARRAY_BUFFER}]));
 attribute.needsUpdate=true;
 assert.ok(!exactBroadUploads(gl,native,[b,e]));
});

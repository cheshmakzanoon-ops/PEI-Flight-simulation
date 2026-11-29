import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Color,Vector4,WebGLRenderTarget} from 'three';
import {AtlasPublish, type AtlasStamp} from './atlas-publish.ts';
import {makePrivateAttachment,privateAtlasPort} from './three-atlas-port.ts';

function fixture(){
 const state={lost:false,target:null as WebGLRenderTarget|null,level:0,face:0,
   viewport:new Vector4(5,8,960,608),scissor:new Vector4(12,14,920,560),
   scissorTest:true,colour:new Color(0x26425b),alpha:.73,clears:0,
   xr:{enabled:false,isPresenting:false},shadowMap:{enabled:false},autoClear:true,aspect:1.5};
 const scal=(v:Vector4)=>v.clone().multiplyScalar(state.aspect);
 const physical={viewport:scal(state.viewport).round(),scissor:scal(state.scissor).round(),enabled:state.scissorTest};
 const ctx={VIEWPORT:1,SCISSOR_BOX:2,SCISSOR_TEST:3,isContextLost:()=>state.lost,
  isEnabled:()=>physical.enabled,getParameter:(k:number)=>(k===1?physical.viewport:physical.scissor).toArray()};
 const R={autoClear:true,xr:state.xr,shadowMap:state.shadowMap,
    localClippingEnabled:false,clippingPlanes:[],
    getContext:()=>ctx,getPixelRatio:()=>state.aspect,
    getRenderTarget:()=>state.target,getActiveCubeFace:()=>state.face,getActiveMipmapLevel:()=>state.level,
    setRenderTarget:(t:WebGLRenderTarget|null,f=0,l=0)=>{
     state.target=t;state.face=f;state.level=l;
     physical.viewport.copy(t?.viewport??scal(state.viewport).floor());
     physical.scissor.copy(t?.scissor??scal(state.scissor).floor());
     physical.enabled=t?.scissorTest??state.scissorTest;
    },
    getViewport:(v:Vector4)=>v.copy(state.viewport),
    getCurrentViewport:(v:Vector4)=>v.copy(physical.viewport),
    setViewport:(v:Vector4)=>{state.viewport.copy(v);physical.viewport.copy(state.target?v:scal(v).round());},
    getScissor:(v:Vector4)=>v.copy(state.scissor),
    setScissor:(v:Vector4)=>{state.scissor.copy(v);physical.scissor.copy(state.target?v:scal(v).round());},
    getScissorTest:()=>state.scissorTest,setScissorTest:(b:boolean)=>{state.scissorTest=physical.enabled=b;},
    getClearColor:(v:Color)=>v.copy(state.colour),getClearAlpha:()=>state.alpha,
    setClearColor:(v:number|Color,a=1)=>{state.colour.set(v);state.alpha=a;},
    clear:(c?:boolean,d?:boolean,s?:boolean)=>{
     assert.deepEqual([c,d,s],[true,true,false]);assert.ok(state.target);state.clears++;
    },
    render:()=>{},
 };
 const port=privateAtlasPort(R as unknown as Parameters<typeof privateAtlasPort>[0]);
 const target=makePrivateAttachment(64);
 const atlas=new AtlasPublish(port,()=>target);
 let disposed=0;target.addEventListener('dispose',()=>{disposed++;});
 const steady=()=>[state.target,state.face,state.level,...state.viewport.toArray(),...state.scissor.toArray(),
   state.scissorTest,...physical.viewport.toArray(),...physical.scissor.toArray(),physical.enabled,...state.colour.toArray(),state.alpha,R.autoClear];
 return {atlas,state,target,R,physical,steady,disposed:()=>disposed};
}
const F=(frame:number,source=6,camera='camera/normal/1'):AtlasStamp=>({frame,source,camera});

test('private linear attachment, physical depth, no transparent target alias',()=>{
 const a=makePrivateAttachment(256);
 assert.equal(a.depthBuffer,true);assert.ok(a.depthTexture);
 assert.equal(a.texture.generateMipmaps,false);assert.equal(a.samples,0);assert.equal(a.stencilBuffer,false);
 assert.throws(()=>makePrivateAttachment(4096));assert.throws(()=>makePrivateAttachment(64.1));
 a.dispose();
});
test('successful donor write is invisible while in progress, and only exact consumer stamp reads it',()=>{
 const q=fixture(),before=q.steady();
 assert.equal(q.atlas.write(F(8),()=>{
  assert.equal(q.atlas.read(F(8)),undefined);
  assert.equal(q.atlas.write(F(9),()=>assert.fail('no nested writer')),'already-seen');
  assert.equal(q.state.target,q.target); assert.equal(q.R.autoClear,false);
  assert.equal(q.state.colour.getHex(),0); assert.equal(q.state.alpha,0);
 }),'rendered');
 assert.deepEqual(q.steady(),before);assert.equal(q.state.clears,1);
 assert.equal(q.atlas.read(F(8)),q.target);
 for(const s of [F(7),F(9),F(8,7),F(8,6,'other-camera')])assert.equal(q.atlas.read(s),undefined);
 assert.equal(q.atlas.write(F(7),()=>assert.fail('late writer')),'already-seen');
 assert.equal(q.atlas.read(F(8)),q.target);
});
test('downstream draw exception and default scissor contamination are held and restored',()=>{
 const q=fixture(),before=q.steady();
 assert.equal(q.atlas.write(F(7),()=>{}),'rendered');
 assert.equal(q.atlas.write(F(8),()=>{throw Error('failed auxiliary drawing');}),'failed');
 assert.equal(q.atlas.read(F(7)),undefined);assert.equal(q.atlas.read(F(8)),undefined);
 assert.deepEqual(q.steady(),before);
 assert.equal(q.atlas.write(F(9),()=>{q.R.setScissorTest(false);q.R.setViewport(new Vector4(0,0,128,128));}),'failed');
 assert.deepEqual(q.steady(),before);assert.equal(q.atlas.read(F(9)),undefined);
});
test('loss after private draw does not publish or silently rearm on restoration',()=>{
 const q=fixture(),before=q.steady();
 assert.equal(q.atlas.write(F(3),()=>{q.state.lost=true;}),'failed');
 assert.deepEqual(q.steady(),before);
 q.state.lost=false;
 assert.equal(q.atlas.write(F(3),()=>assert.fail('reusing canceled frame')),'already-seen');
 assert.equal(q.atlas.read(F(3)),undefined);
 assert.equal(q.atlas.write(F(4),()=>{}),'rendered');
 q.state.lost=true;assert.equal(q.atlas.read(F(4)),undefined);
 q.state.lost=false;assert.equal(q.atlas.read(F(4)),undefined);
});
test('no write or clear to a nondefault target, active XR, or old global shadow map',()=>{
 const q=fixture();q.state.target=makePrivateAttachment(8);
 assert.equal(q.atlas.write(F(1),()=>assert.fail('foreign target')),'unsupported');
 assert.equal(q.state.clears,0);
 q.state.target=null;q.state.xr.enabled=true;
 assert.equal(q.atlas.write(F(2),()=>assert.fail('XR is active')),'unsupported');
 q.state.xr.enabled=false;q.state.shadowMap.enabled=true;
 assert.equal(q.atlas.write(F(3),()=>assert.fail('unowned shadows')),'unsupported');
 assert.equal(q.state.clears,0);
});
test('a disposed or mutated producer stamp cannot publish and attachment disposal is once',()=>{
 const q=fixture(),before=q.steady();
 const stamp={...F(10)};
 assert.equal(q.atlas.write(stamp,()=>{stamp.source++;}),'failed');
 assert.equal(q.atlas.read(F(10)),undefined);
 assert.equal(q.atlas.write(F(11),()=>{q.atlas.stop();assert.equal(q.disposed(),0); }),'retired');
 assert.equal(q.disposed(),1);assert.deepEqual(q.steady(),before);
 q.atlas.stop();assert.equal(q.disposed(),1);
 assert.equal(q.atlas.read(F(11)),undefined);
});

test('preserves Three round/floor modes independently and refuses raw divergence',()=>{
 const q=fixture();q.R.setRenderTarget(null);
 q.R.setViewport(new Vector4(3,5,225,151));
 const before=q.steady();
 assert.equal(q.atlas.write(F(0),()=>{}),'rendered');
 assert.deepEqual(q.steady(),before);
 const control=q.physical.scissor.x;q.physical.scissor.x=99;
 assert.equal(q.atlas.write(F(1),()=>assert.fail('unknown raw scissor')),'failed');
 assert.equal(q.physical.scissor.x,99);
 q.physical.scissor.x=control;
 assert.equal(q.atlas.read(F(0)),undefined);
});

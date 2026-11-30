import assert from 'node:assert/strict';
import test from 'node:test';
import {canProvePreviewWarm,isBoundPreviewDispatch,mayAcceptPreviewStart} from '../src/ordinary-flight/dispatch-ready.ts';
const central={site:'georgetown-low',mode:'dispatch',view:0,agl:59,dispatchBound:true,dispatchSettle:true,
 peers:true,time:0,travel:0,sim:'flying'};
test('Full original scene settle is still required to establish the first cold native proof',()=>{
 assert(canProvePreviewWarm(central));
 assert(!canProvePreviewWarm({...central,dispatchSettle:false}));
 assert(!mayAcceptPreviewStart(central,true,false));
});
test('A pending unrelated imagery request does not disarm a continuously proven local old owner',()=>{
 const countryImageStillLoading={...central,dispatchSettle:false};
 assert(isBoundPreviewDispatch(countryImageStillLoading));
 assert(mayAcceptPreviewStart(countryImageStillLoading,true,true));
 assert(!mayAcceptPreviewStart(countryImageStillLoading,true,false));
});
test('Early, stale, foreign, moved, non-Chase, untrusted and mismatched owner gates fail closed',()=>{
 for(const v of [{site:'stratford'},{mode:'flight'},{view:1},{agl:NaN},{agl:34.99},{agl:165.01},
  {dispatchBound:false},{peers:false},{time:.011},{travel:1e-10},{sim:'crashed'}]){
   assert(!isBoundPreviewDispatch({...central,...v}),JSON.stringify(v));
   assert(!mayAcceptPreviewStart({...central,...v},true,true),JSON.stringify(v));
 }
 assert(!mayAcceptPreviewStart(central,false,true));
});

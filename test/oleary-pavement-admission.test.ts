import {test} from 'node:test';
import {equal} from 'node:assert/strict';
import {optionalRoadAdmission} from '../src/render/oleary-pavement/road-admission.ts';

const dispatch={
 scene:'dispatch' as const,route:'oleary-railway-low',selected:true,view:0,edition:'standard' as const,
 cssWidth:1200,cssHeight:760,drawingWidth:1200,drawingHeight:760,dpr:1,samples:4,agreedOwner:true,path:'http://localhost/'
};
const flying={...dispatch,scene:'flight' as const};
function fixture(){
 const controller=optionalRoadAdmission<object>();
 let retires=0,live=true;
 const offer={current:()=>live,retire:()=>{retires++;}};
 return {controller,offer,count:()=>retires,lose:()=>{live=false;}};
}
test('ordinary pavement only admits the exact receptive route and canvas',()=>{
 for(const bad of [
  {route:'souris'}, {selected:false}, {view:1}, {edition:'other' as const}, {cssWidth:1199}, {cssHeight:759},
  {drawingWidth:1199},{drawingHeight:759},{dpr:2},{samples:0},{agreedOwner:false},{scene:'flight' as const}
 ]){
  const {controller}=fixture();
  equal(controller.want({...dispatch,...bad}),undefined);
  equal(controller.phase(),'idle');
 }
});
test('trusted ready Begin binds to this exact flight, and later flight cannot re-arm it',()=>{
 const {controller,offer,count}=fixture(),flight={};
 const gate=controller.want(dispatch)!;
 equal(controller.prepared(gate,dispatch,offer),true);
 equal(controller.begin(dispatch,flight,true),true);
 equal(controller.active(flying,flight),true);
 equal(controller.active(flying,{}),false);
 equal(controller.active(flying,flight),false);
 equal(controller.want(dispatch),undefined);
 equal(count(),1);
});
test('an early or synthetic Begin always preserves original, including after late completion',()=>{
 for(const ready of [true,false]){
  const {controller,offer,count}=fixture();
  const gate=controller.want(dispatch)!;
  if(ready)equal(controller.prepared(gate,dispatch,offer),true);
  equal(controller.begin(dispatch,{},!ready),false);
  if(!ready)equal(controller.prepared(gate,dispatch,offer),false);
  equal(controller.phase(),'old');
  equal(count(),1);
 }
});
test('changed view, route, size, address or original owner retires once and stays retired',()=>{
 for(const after of [
  {...flying,view:1},{...flying,cssWidth:1201},{...flying,path:'http://localhost/?x'},
  {...flying,agreedOwner:false},{...flying,route:'souris'}, null
 ]){
  const {controller,offer,count,lose}=fixture(),flight={};
  equal(controller.prepared(controller.want(dispatch)!,dispatch,offer),true);
  equal(controller.begin(dispatch,flight,true),true);
  if(!after)lose();
  equal(controller.active(after??flying,flight),false);
  equal(controller.active(flying,flight),false);
  controller.retire();
  equal(count(),1);
 }
});

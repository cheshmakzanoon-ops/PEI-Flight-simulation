import { equal } from 'node:assert/strict';
import { test } from 'node:test';
import { allowsStandardSide4,Side4Session,SOURIS_SIDE4_ROUTE } from '../src/render/souris-side4/side4-policy.ts';
import type {DispatchFrame} from '../src/render/souris-side4/side4-policy.ts';

const dispatch:DispatchFrame={route:SOURIS_SIDE4_ROUTE,search:'',mode:'dispatch',view:'Chase',exactSource:true,selected:true};
const pilot={};
const flight={...dispatch,mode:'flight' as const,flight:pilot,contextGood:true};
const setup=()=>{
 const session=new Side4Session<object>();
 let discarded=0,live=true;
 const candidate={present:()=>live,dispose:()=>{discarded++;}};
 return {session,candidate,discarded:()=>discarded,lose:()=>{live=false;}};
};

test('ordinary Souris review queries do not authorize this finish',()=>{
 for(const s of ['', '?departure=souris-waterfront-pass','?diagnostics','?diagnostics=1&departure=souris-waterfront-pass'])
  equal(allowsStandardSide4(s),true,s);
 for(const s of ['?townWallOptics','?buildingShadows','?sourisCivicFront','?departure=kings-fields','?diagnostics&diagnostics=1','?diagnostics=1&diagnostics=1','?x=1'])
  equal(allowsStandardSide4(s),false,s);
});

test('only active selected Chase matching owner can prepare',()=>{
 for(const fork of [{route:'other'},{mode:'closed' as const},{view:'other' as const},{selected:false},{exactSource:false},{search:'?shadow=1'}]){
  const {session}=setup(); equal(session.observeDispatch({...dispatch,...fork}),undefined);
  equal(session.phase,'cold');
 }
});

test('finishing import after trusted normal Begin cannot change the flight',()=>{
 const {session,candidate,discarded}=setup(),token=session.observeDispatch(dispatch)!;
 equal(session.begin(dispatch,true,pilot),false);
 equal(session.accept(token,dispatch,candidate),false);
 equal(discarded(),1);equal(session.inFlight(flight),false);
 equal(session.phase,'stock');
});

test('wrong approval route, untrusted Begin, or different URL invalidates ownership',()=>{
 for(const [trusted,fork] of [[false,{}],[true,{route:'other'}],[true,{search:'?diagnostics'}]] as const){
  const {session,candidate,discarded}=setup();
  equal(session.accept(session.observeDispatch(dispatch)!,dispatch,candidate),true);
  equal(session.begin({...dispatch,...fork},trusted,pilot),false);
  equal(discarded(),1);
 }
});

test('one trusted ready flight stays consistent until a real context or ownership change',()=>{
 const faults=[{contextGood:false},{mode:'closed' as const},{flight:{}},{view:'other' as const},{selected:false},{exactSource:false},{search:'?diagnostics'}];
 for(const fault of faults){
  const {session,candidate,discarded}=setup();
  equal(session.accept(session.observeDispatch(dispatch)!,dispatch,candidate),true);
  equal(session.begin(dispatch,true,pilot),true);
  equal(session.inFlight(flight),true);
  equal(session.inFlight({...flight,...fault}),false);
  equal(session.inFlight(flight),false);
  session.retire();equal(discarded(),1);
 }
});

test('losing the actual actor retires the seat, not the underlying flight',()=>{
 const {session,candidate,discarded,lose}=setup();
 equal(session.accept(session.observeDispatch(dispatch)!,dispatch,candidate),true);
 equal(session.begin(dispatch,true,pilot),true);lose();
 equal(session.inFlight(flight),false);equal(discarded(),1);
});

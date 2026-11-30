import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sourisCivicFrontOption,SOURIS_CIVIC_ROUTE,SOURIS_CIVIC_TOKEN} from '../src/render/souris-civic-route-preview.ts';
const d='departure='+SOURIS_CIVIC_ROUTE,c=SOURIS_CIVIC_TOKEN,debug='diagnostics';
test('scope is a literal one-route option and projection retains exact ordinary token order',()=>{
 const cases=[[d,c],[c,d],[d,debug,c],[debug,c,d]];
 for(const p of cases)assert.deepEqual(sourisCivicFrontOption('?'+p.join('&')),{asked:true,
  stockSearch:'?'+p.filter(t=>t!==c).join('&')});
});
test('invalid, foreign, redundant or encoded options are not silently broadened or rewritten',()=>{
 for(const p of [[],[d],[d,c,c],[d,debug,debug,c],[d,debug+'=',c],[d,c+'='],[d,c+'=1'],
  [d,'sourisCivicFrontPre%76iew'],[d.replace('departure','depart%75re'),c],['departure=cavendish',c],
  [d,c,'scenery=detail'],[d,c,'buildingShadows'],[d,c,''],[d,c,'bad=1']]){
  const old=p.length?'?'+p.join('&'):'';
  assert.deepEqual(sourisCivicFrontOption(old),{asked:false,stockSearch:old},old);
 }
});
import {landmarkPreviewCard} from '../src/app/landmark-preview-dispatch.ts';
test('only the Souris route displays its explicit reversible preview card, serialized without an invented value',()=>{
 const base='https://example.test/pei/?diagnostics';
 const card=landmarkPreviewCard(base,SOURIS_CIVIC_ROUTE);
 assert.equal(card?.status,'available');assert.equal(card?.action,'Try lower Main Street frontage');
 assert.equal(card?.url,base+'&departure=souris-waterfront-pass&sourisCivicFrontPreview');
 assert(card?.url);
 const live=landmarkPreviewCard(card.url,SOURIS_CIVIC_ROUTE);
 assert.equal(live?.status,'selected');assert.equal(live?.action,'Use original frontage');
 assert.equal(live?.url,base+'&departure=souris-waterfront-pass');
 assert.equal(landmarkPreviewCard(base,'cavendish'),undefined);
});
test('card blocks invalid aliases, detail, another preview and unrecognized duplicates without navigation',()=>{
 for(const raw of ['?scenery=detail','?sourisCivicFrontPreview=','?sourisCivicFrontPre%76iew','?departure=x&departure=y','?railShinglePreview=1']){
  const card=landmarkPreviewCard('https://example.test/pei/'+raw,SOURIS_CIVIC_ROUTE);
  assert.equal(card?.status,'blocked',raw);assert(!card?.url,raw);
 }
});

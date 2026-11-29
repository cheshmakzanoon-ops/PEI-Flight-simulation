import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MeshBasicMaterial, AdditiveBlending, AlwaysDepth } from 'three';
import { capeTryonSkySeatRequested, capeTryonSkySeatStandardQuery as standard, capeTryonSkySeatStandardDraw as scoped, withoutCapeTryonSkySeatStock as peerSearch, standardKingsFieldShoulder, switchCapeTryonRockURL, switchBasinHeadDispatchURL } from '../src/app/scenery-profile.ts';
import { CAPE_TRYON_SKY_SEAT, ordinarySkySeatOwner } from '../src/render/cape-tryon-sky-seat.ts';
import { opaqueCoverageBlend } from '../src/render/opaque-coverage-alpha.ts';
import { createHash } from 'node:crypto';
import { eastRoofChoice } from '../src/app/east-roof-rim-option.ts';
import { mappedCrossingsRequested } from '../src/render/mapped-crossings.ts';
import { elmiraRequested } from '../src/render/elmira-station/site.ts';

const flag='capeTryonSkySeatReview';
test('the isolated early layer is explicit and refuses incompatible scenery',()=>{
 const yes=[flag,`${flag}&scenery=standard&stockCapeTryonRock`,`${flag}&diagnostics&departure=cape-tryon-coast`];
 const no=['',`${flag}&${flag}`,`${flag}&scenery=detail`,`${flag}&scenery=standard&scenery=standard`,
   `${flag}&stockOpenCoast`,`${flag}&legacyShoreArcs`,`${flag}&capeTryonWaterReview`,`${flag}&unrecognizedProfile`,`${flag}&stockCapeTryonSkySeat`];
 for(const s of yes)assert(capeTryonSkySeatRequested(new URLSearchParams(s)),s);
 for(const s of no)assert(!capeTryonSkySeatRequested(new URLSearchParams(s)),s);
});

test('foreground custody cannot assume hidden or exceptional draws are ordinary',()=>{
 const good=new MeshBasicMaterial();
 assert(ordinarySkySeatOwner(good));
 const other=new MeshBasicMaterial({colorWrite:false,visible:false});
 assert(!ordinarySkySeatOwner(other));
 const accepted=new MeshBasicMaterial(opaqueCoverageBlend);
 assert(ordinarySkySeatOwner(accepted));
 accepted.blending=AdditiveBlending;assert(!ordinarySkySeatOwner(accepted));
 good.depthFunc=AlwaysDepth;assert(!ordinarySkySeatOwner(good));
 good.dispose();other.dispose();accepted.dispose();
});

test('the render shape is the exact separately measured three-triangle packet',()=>{
 const bytes=Buffer.alloc(CAPE_TRYON_SKY_SEAT.length*4);
 for(const [i,v] of CAPE_TRYON_SKY_SEAT.entries())bytes.writeFloatLE(v,i*4);
 assert.equal(bytes.length,108);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),
  'b9133ef0eab928fac3f7c2c12cc6d8935e9cd3e64bf46bdeaea68054c72cb855');
});

test('the Standard slot cannot render until the ordinary Cape Tryon Chase view is active',()=>{
 for(const q of ['', 'departure=cape-tryon-coast&diagnostics','departure=harbour-low&scenery=standard','stockCapeTryonRock','capeTryonRockReview='])
  assert(standard(new URLSearchParams(q)),q);
 for(const q of ['scenery=detail','scenery=standard&scenery=standard','departure=a&departure=b','legacyShoreArcs','stockOpenCoast',
   'stockCapeTryonSkySeat','capeTryonRockReview&stockCapeTryonRock','capeTryonRockReview&capeTryonRockReview','capeTryonSkySeatReview','qa','capeTryonWaterReview','unknown'])
  assert(!standard(new URLSearchParams(q)),q);
 assert(scoped('cape-tryon-coast',0,'flight'));
 assert(scoped('cape-tryon-coast',0,'paused'));
 assert(!scoped('cape-tryon-coast',0,'dispatch'));
 assert(!scoped('cape-tryon-coast',1,'flight'));
 assert(!scoped('harbour-low',0,'flight'));
});

test('the stock comparison removes only its own token before peer layer selection',()=>{
 for(const original of ['?diagnostics&departure=cape-tryon-coast','?departure=kings-field-shoulder&scenery=standard',
   '?departure=east-light','?departure=harbour-low','?keep=stockCapeTryonSkySeat&&exact=%20&exact=+']){
  const withVeto=original+'&stockCapeTryonSkySeat&%73tockCapeTryonSkySeat=';
  const peer=peerSearch(withVeto);
  assert.equal(peer,original);
  assert(!standard(new URLSearchParams(withVeto)));
  assert.equal(eastRoofChoice(peer),eastRoofChoice(original));
  for(const fn of [mappedCrossingsRequested,elmiraRequested,standardKingsFieldShoulder])
   assert.deepEqual(fn(new URLSearchParams(peer)),fn(new URLSearchParams(original)));
 }
 for(const option of ['woodIslandsSkyReview','northCapeLightReview','elmiraRoofReview','eastRimReview'])
  assert(!standard(new URLSearchParams('departure=cape-tryon-coast&'+option)),option);
});

test('Cape sandstone and separate Basin Head controls still work with the saved Cape comparison',()=>{
 const start='https://pei.example/flight/?departure=cape-tryon-coast&diagnostics&stockCapeTryonSkySeat';
 const off=switchCapeTryonRockURL(start,false,'cape-tryon-coast'),on=switchCapeTryonRockURL(off,true,'cape-tryon-coast');
 assert(new URL(off).searchParams.has('stockCapeTryonRock'));
 const q=new URL(on).searchParams;
 assert(!q.has('stockCapeTryonRock')&&q.has('capeTryonRockReview')&&q.has('stockCapeTryonSkySeat'));
 const basin=new URL(switchBasinHeadDispatchURL(start,true,'basin-head-low')).searchParams;
 assert(basin.get('departure')==='basin-head-low'&&basin.has('basinChannel')&&basin.has('stockCapeTryonSkySeat'));
});

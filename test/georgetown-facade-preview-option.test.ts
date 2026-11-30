import assert from 'node:assert/strict';
import test from 'node:test';
import { observeEnvelopeOption } from '../src/ordinary-flight/product-option.ts';

test('Georgetown façade preview strips only the qualified literal flag from the legacy scenery profile', () => {
 for (const diagnostics of ['', '&diagnostics', '&diagnostics=1']) {
  const chosen = observeEnvelopeOption('?neighborhoodFacadeStudy=1&departure=georgetown-low' + diagnostics);
  assert.equal(chosen.chosen, true);
  assert.equal(chosen.internalStockSearch, '?departure=georgetown-low' + diagnostics);
  const stock = observeEnvelopeOption(chosen.revert + diagnostics);
  assert.equal(stock.chosen, false);
  assert.equal(stock.supportedRequest, true);
  assert.equal(stock.internalStockSearch, chosen.revert + diagnostics);
 }
});

test('Georgetown façade preview never rewrites unrelated, malformed or ambiguous scenery selections', () => {
 for (const query of [
  '', '?departure=kensington-low&neighborhoodFacadeStudy=1',
  '?departure=georgetown-low&neighborhoodFacadeStudy=0',
  '?departure=georgetown-low&neighborhoodFacadeStudy=1&departure=georgetown-low',
  '?departure=georgetown-low&neighborhoodFacadeStudy=1&neighborhoodFacadeStudy=1',
  '?departure=georgetown-low&neighborhoodFacadeStudy=1&diagnostics&diagnostics=1',
  '?departure=georgetown-low&neighborhoodFacadeStudy=1&sceneryObserver',
  '?departure=georgetown-low&neighborhoodFacadeStudy=%31',
  '?departure=georgetown%2Dlow&neighborhoodFacadeStudy=1',
  '?departure=georgetown-low&neighborhoodFacadeStudy=1&',
 ]) {
  const stock = observeEnvelopeOption(query);
  assert.equal(stock.chosen, false, query);
  assert.equal(stock.supportedRequest, false, query);
  assert.equal(stock.internalStockSearch, query);
 }
});

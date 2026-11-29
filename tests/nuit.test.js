import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estModeNuit, afficherPriere } from '../src/core/nuit.js';

test('estModeNuit en automatique : de 21 h à 7 h', () => {
  assert.equal(estModeNuit(new Date(2026, 10, 29, 21, 0), 'auto'), true);
  assert.equal(estModeNuit(new Date(2026, 10, 29, 20, 59), 'auto'), false);
  assert.equal(estModeNuit(new Date(2026, 10, 29, 6, 59), 'auto'), true);
  assert.equal(estModeNuit(new Date(2026, 10, 29, 7, 0), 'auto'), false);
});
test('estModeNuit forcé', () => {
  assert.equal(estModeNuit(new Date(2026, 10, 29, 12, 0), 'nuit'), true);
  assert.equal(estModeNuit(new Date(2026, 10, 29, 23, 0), 'jour'), false);
});
test('afficherPriere : de 19 h à 22 h si activée', () => {
  assert.equal(afficherPriere(new Date(2026, 10, 29, 19, 0), true), true);
  assert.equal(afficherPriere(new Date(2026, 10, 29, 21, 59), true), true);
  assert.equal(afficherPriere(new Date(2026, 10, 29, 22, 0), true), false);
  assert.equal(afficherPriere(new Date(2026, 10, 29, 18, 59), true), false);
  assert.equal(afficherPriere(new Date(2026, 10, 29, 20, 0), false), false);
});

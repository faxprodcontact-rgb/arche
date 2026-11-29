import { test } from 'node:test';
import assert from 'node:assert/strict';
import { echelle, bornesAgreables } from '../src/core/graphe.js';

test('echelle transforme une valeur en position', () => {
  assert.equal(echelle([0, 10], [0, 100])(5), 50);
  assert.equal(echelle([0, 10], [100, 0])(10), 0);
});

test('echelle d\'un domaine plat ne divise pas par zéro', () => {
  assert.equal(echelle([7, 7], [0, 100])(7), 50);
});

test('bornesAgreables arrondit au pas, et élargit une valeur seule', () => {
  assert.deepEqual(bornesAgreables([6.2, 7.9], 0.5), [6, 8]);
  assert.deepEqual(bornesAgreables([7, 7], 0.5), [6.5, 7.5]);
  assert.deepEqual(bornesAgreables([68], 1), [67, 69]);
});

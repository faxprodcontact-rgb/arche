import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pronom, accord } from '../src/core/textes.js';

test('pronom et accord selon le sexe du bébé', () => {
  assert.equal(pronom({ sexe: 'M' }), 'il');
  assert.equal(pronom({ sexe: 'F' }), 'elle');
  assert.equal(accord({ sexe: 'F' }, 'endormi', 'endormie'), 'endormie');
  assert.equal(accord({ sexe: 'M' }, 'endormi', 'endormie'), 'endormi');
  assert.equal(pronom(null), 'il');
});

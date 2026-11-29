import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireNombre, formatNombre } from '../src/core/nombres.js';

test('lireNombre accepte la virgule et le point', () => {
  assert.equal(lireNombre('7,5'), 7.5);
  assert.equal(lireNombre(' 38.2 '), 38.2);
  assert.equal(lireNombre('210'), 210);
  assert.equal(lireNombre(12), 12);
});
test('lireNombre refuse ce qui n\'est pas un nombre', () => {
  assert.equal(lireNombre(''), null);
  assert.equal(lireNombre('abc'), null);
  assert.equal(lireNombre('7,5,1'), null);
  assert.equal(lireNombre(null), null);
  assert.equal(lireNombre('-'), null);
});
test('formatNombre écrit à la française', () => {
  assert.equal(formatNombre(7.5), '7,5');
  assert.equal(formatNombre(38), '38');
  assert.equal(formatNombre(7.25, 2), '7,25');
  assert.equal(formatNombre(7.25), '7,3');
});

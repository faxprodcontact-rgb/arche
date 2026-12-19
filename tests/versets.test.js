import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSETS, versetDuJour, PRIERES, prierePourLeSoir } from '../src/core/versets.js';

test('environ 120 versets, chacun avec sa référence, son texte et sa source', () => {
  assert.ok(VERSETS.length >= 90, `${VERSETS.length} versets`);
  for (const v of VERSETS) {
    assert.match(v.ref, /^(\d )?[A-Z][a-z]* \d+, \d+(-\d+)?$/, v.ref);
    assert.ok(v.texte.trim().length > 10, v.ref);
    assert.match(v.source, /^https:\/\/fr\.wikisource\.org\//, v.ref);
  }
});

test('versetDuJour : le même toute la journée, un autre le lendemain, tous en un cycle', () => {
  const liste = ['a', 'b', 'c', 'd'].map((ref) => ({ ref }));
  assert.equal(versetDuJour(new Date(2026, 10, 29, 6), liste), versetDuJour(new Date(2026, 10, 29, 23), liste));
  assert.notEqual(versetDuJour(new Date(2026, 10, 29, 12), liste), versetDuJour(new Date(2026, 10, 30, 12), liste));
  const vus = new Set();
  for (let i = 0; i < liste.length; i++) vus.add(versetDuJour(new Date(2026, 10, 29 + i, 12), liste).ref);
  assert.equal(vus.size, liste.length);
});

test('trois prières du soir, avec leur source', () => {
  assert.equal(PRIERES.length, 3);
  for (const p of PRIERES) { assert.ok(p.titre && p.texte.length > 40); assert.match(p.source, /^https:\/\//); }
  assert.ok(PRIERES.some((p) => p.texte.includes('entrer en tentation')));
  assert.ok(PRIERES.includes(prierePourLeSoir(new Date(2026, 10, 29, 20))));
});

test('le nom divin est rendu par « le Seigneur », comme dans les Bibles catholiques', () => {
  for (const v of VERSETS) assert.doesNotMatch(v.texte, /Yahweh|Jéhovah/, v.ref);
});

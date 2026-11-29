import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALIMENTS, FAMILLES, REACTIONS, alimentsDecouverts } from '../src/core/aliments.js';

const iso = (...a) => new Date(...a).toISOString();
const repas = (debut, aliments, appreciation, reactions = [], supprime_le = null) =>
  ({ type: 'repas', debut, supprime_le, donnees: { aliments, appreciation, reactions, quantite: 'moitie' } });

test('la liste d\'aliments est rangée par familles connues', () => {
  assert.ok(ALIMENTS.length >= 50);
  for (const a of ALIMENTS) assert.ok(FAMILLES.some((f) => f.cle === a.famille), a.nom);
  assert.equal(new Set(ALIMENTS.map((a) => a.nom)).size, ALIMENTS.length);
  assert.deepEqual(REACTIONS.map((r) => r.cle), ['rougeurs', 'boutons', 'ventre', 'vomissement', 'autre']);
});

test('alimentsDecouverts : première fois, dernière appréciation, réactions', () => {
  const r = alimentsDecouverts([
    repas(iso(2026, 10, 5), [' Carotte', 'pomme'], 'bof', ['rougeurs']),
    repas(iso(2026, 10, 1), ['carotte'], 'aime'),
    repas(iso(2026, 10, 3), ['poulet'], 'aime', [], iso(2026, 10, 3, 1)),
    { type: 'biberon', debut: iso(2026, 10, 2), donnees: {} },
  ]);
  assert.equal(r.length, 2);
  assert.equal(r[0].nom, 'carotte');
  assert.equal(r[0].premiereFois.getTime(), new Date(2026, 10, 1).getTime());
  assert.equal(r[0].derniereAppreciation, 'bof');
  assert.deepEqual(r[0].reactions, ['rougeurs']);
  assert.equal(r[1].nom, 'pomme');
});

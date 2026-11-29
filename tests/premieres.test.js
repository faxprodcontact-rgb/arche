import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOMENTS_CLASSIQUES, DENTS, etatPremieres, etatDents, libelleDent } from '../src/core/premieres.js';

const iso = (...a) => new Date(...a).toISOString();

test('20 dents de lait, clés uniques au format machoire-cote-n', () => {
  assert.equal(DENTS.length, 20);
  assert.equal(new Set(DENTS.map((d) => d.cle)).size, 20);
  for (const d of DENTS) assert.match(d.cle, /^(haut|bas)-(droite|gauche)-[1-5]$/);
  assert.equal(libelleDent('bas-gauche-1'), 'Incisive centrale du bas, à gauche');
  assert.equal(libelleDent('haut-droite-5'), 'Deuxième molaire du haut, à droite');
});

test('les premières fois classiques ont des clés uniques et incluent le baptême', () => {
  assert.equal(new Set(MOMENTS_CLASSIQUES.map((m) => m.cle)).size, MOMENTS_CLASSIQUES.length);
  assert.ok(MOMENTS_CLASSIQUES.some((m) => m.cle === 'bapteme'));
  assert.ok(MOMENTS_CLASSIQUES.length >= 15);
});

test('etatPremieres garde la note non supprimée la plus récente par clé', () => {
  const a = { type: 'premiere_fois', debut: iso(2026, 6, 1), modifie_le: iso(2026, 6, 1), supprime_le: null, donnees: { cle: 'sourire', libelle: 'Premier sourire' } };
  const b = { ...a, debut: iso(2026, 6, 3), modifie_le: iso(2026, 6, 4) };
  const c = { ...a, debut: iso(2026, 6, 9), modifie_le: iso(2026, 6, 9), supprime_le: iso(2026, 6, 10) };
  const libre = { ...a, donnees: { cle: null, libelle: 'Premier câlin au chat' } };
  const etat = etatPremieres([a, b, c, libre]);
  assert.equal(etat.get('sourire'), b);
  assert.equal(etat.size, 1);
});

test('etatDents : la date de chaque dent notée', () => {
  const d = { type: 'dent', debut: iso(2026, 10, 2), modifie_le: iso(2026, 10, 2), supprime_le: null, donnees: { dent: 'bas-gauche-1' } };
  const etat = etatDents([d]);
  assert.equal(etat.get('bas-gauche-1'), d);
  assert.equal(etat.size, 1);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stadeBebe, mesuresRecentes, dentsVisibles, APPARENCE_PAR_DEFAUT } from '../src/core/bebe.js';

test('le stade du dessin suit l\'âge', () => {
  assert.equal(stadeBebe(0), 'nouveau-ne');
  assert.equal(stadeBebe(2), 'nouveau-ne');
  assert.equal(stadeBebe(3), 'petit');
  assert.equal(stadeBebe(5), 'petit');
  assert.equal(stadeBebe(6), 'assis');
  assert.equal(stadeBebe(11), 'assis');
  assert.equal(stadeBebe(12), 'debout');
  assert.equal(stadeBebe(30), 'debout');
});

test('mesuresRecentes prend la dernière valeur connue de chaque mesure', () => {
  const ev = (j, d) => ({ type: 'mesure', debut: new Date(2026, 10, j).toISOString(), supprime_le: null, donnees: d });
  const r = mesuresRecentes([ev(1, { poids_kg: 7.5, taille_cm: 66 }), ev(20, { poids_kg: 7.9, taille_cm: null }), { ...ev(25, { poids_kg: 9 }), supprime_le: 'x' }]);
  assert.deepEqual(r, { poids_kg: 7.9, taille_cm: 66, tete_cm: null });
});

test('dentsVisibles compte les dents du haut et du bas (4 au plus de chaque côté du sourire)', () => {
  assert.deepEqual(dentsVisibles(new Set(['bas-gauche-1', 'bas-droite-1'])), { haut: 0, bas: 2 });
  assert.deepEqual(dentsVisibles(new Set(['haut-gauche-1', 'haut-gauche-2', 'haut-droite-1', 'haut-droite-2', 'haut-gauche-3'])), { haut: 4, bas: 0 });
});

test('une apparence par défaut complète', () => {
  assert.deepEqual(Object.keys(APPARENCE_PAR_DEFAUT).sort(), ['cheveux', 'peau', 'tenue', 'yeux']);
});

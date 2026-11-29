import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estFievre, dernierMedicament, rendezVousAAfficher, nomsMedicaments } from '../src/core/sante.js';

const iso = (...a) => new Date(...a).toISOString();
const ev = (type, debut, donnees = {}) => ({ type, debut, donnees, supprime_le: null });
const m = new Date(2026, 10, 29, 12, 0);

test('estFievre à partir de 38 °C', () => {
  assert.equal(estFievre(38), true);
  assert.equal(estFievre(37.9), false);
});

test('dernierMedicament : pris dans les dernières 24 h', () => {
  const recent = ev('medicament', iso(2026, 10, 28, 12, 1), { nom: 'Doliprane' });
  const vieux = ev('medicament', iso(2026, 10, 28, 11, 59), { nom: 'Doliprane' });
  assert.equal(dernierMedicament([recent], m), recent);
  assert.equal(dernierMedicament([vieux], m), null);
  assert.equal(dernierMedicament([vieux, recent], m), recent);
});

test('rendezVousAAfficher : aujourd\'hui (même passé de peu) ou demain', () => {
  const demain = ev('rendez_vous', iso(2026, 10, 30, 9), { motif: 'Vaccins' });
  const apresDemain = ev('rendez_vous', iso(2026, 11, 1, 9));
  const ceMatin = ev('rendez_vous', iso(2026, 10, 29, 10));
  const hier = ev('rendez_vous', iso(2026, 10, 28, 10));
  assert.deepEqual(rendezVousAAfficher([demain, apresDemain, ceMatin, hier], m), [ceMatin, demain]);
});

test('nomsMedicaments propose les noms déjà saisis, sans doublon', () => {
  assert.deepEqual(nomsMedicaments([ev('medicament', iso(2026, 10, 1), { nom: 'Doliprane' }), ev('medicament', iso(2026, 10, 2), { nom: ' doliprane ' }), ev('medicament', iso(2026, 10, 3), { nom: 'Sérum phy' })]), ['Doliprane', 'Sérum phy']);
});

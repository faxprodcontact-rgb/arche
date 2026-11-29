import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estNuit, soireeDe, minutesSommeil, sommeilEnCours, chronoSuspect } from '../src/core/sommeil.js';

const iso = (...a) => new Date(...a).toISOString();

test('estNuit : de 19 h à 6 h', () => {
  assert.equal(estNuit(new Date(2026, 10, 29, 19, 0)), true);
  assert.equal(estNuit(new Date(2026, 10, 29, 18, 59)), false);
  assert.equal(estNuit(new Date(2026, 10, 30, 5, 59)), true);
  assert.equal(estNuit(new Date(2026, 10, 30, 6, 0)), false);
});

test('soireeDe : une nuit appartient au soir où elle a commencé', () => {
  assert.equal(soireeDe(new Date(2026, 10, 30, 3, 10)), '2026-11-29');
  assert.equal(soireeDe(new Date(2026, 10, 29, 20, 0)), '2026-11-29');
  assert.equal(soireeDe(new Date(2026, 11, 1, 0, 30)), '2026-11-30');
});

test('minutesSommeil traverse le changement d\'heure', () => {
  assert.equal(minutesSommeil({ type: 'sommeil', debut: iso(2027, 2, 27, 23), fin: iso(2027, 2, 28, 7) }), 420);
});

test('minutesSommeil d\'un dodo en cours compte jusqu\'à maintenant', () => {
  const encours = { type: 'sommeil', debut: iso(2026, 10, 29, 10), fin: null };
  assert.equal(minutesSommeil(encours, new Date(2026, 10, 29, 10, 45)), 45);
});

test('sommeilEnCours renvoie le dodo sans fin, le plus récent', () => {
  const fini = { id: 'a', type: 'sommeil', debut: iso(2026, 10, 29, 8), fin: iso(2026, 10, 29, 9) };
  const encours = { id: 'b', type: 'sommeil', debut: iso(2026, 10, 29, 10), fin: null };
  const supprime = { id: 'c', type: 'sommeil', debut: iso(2026, 10, 29, 11), fin: null, supprime_le: iso(2026, 10, 29, 11, 1) };
  assert.equal(sommeilEnCours([fini, encours, supprime]), encours);
  assert.equal(sommeilEnCours([fini]), null);
});

test('chronoSuspect au-delà de 14 h', () => {
  const encours = { type: 'sommeil', debut: iso(2026, 10, 29, 10), fin: null };
  assert.equal(chronoSuspect(encours, new Date(2026, 10, 30, 0, 1)), true);
  assert.equal(chronoSuspect(encours, new Date(2026, 10, 29, 23, 59)), false);
  assert.equal(chronoSuspect({ ...encours, fin: iso(2026, 10, 29, 11) }, new Date(2026, 10, 30, 3)), false);
});

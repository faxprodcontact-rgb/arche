import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DUREES_OFFICIELLES, dateLimite, etatPot, potsEnReserve, ordreUtilisation, potConseille, totauxReserve } from '../src/core/lait.js';

const iso = (...a) => new Date(...a).toISOString();
const durees = { frigoHeures: 48, congelateurMois: 4, decongeleHeures: 24 };
const pot = (id, debut, statut, extra = {}) => ({ id, type: 'pot_lait', debut, supprime_le: null, donnees: { ml: 100, statut, decongele_le: null, biberon_id: null, ...extra } });

const frigo = pot('f', iso(2026, 10, 29, 8), 'frigo');
const congele = pot('c', iso(2026, 10, 29, 8), 'congelateur');
const decongele = pot('d', iso(2026, 9, 1, 8), 'decongele', { decongele_le: iso(2026, 10, 30, 9) });

test('les durées officielles sont renseignées avec leur source', () => {
  assert.deepEqual({ ...DUREES_OFFICIELLES, source: undefined }, { frigoHeures: 48, congelateurMois: 4, decongeleHeures: 24, source: undefined });
  assert.match(DUREES_OFFICIELLES.source.url, /^https:\/\/1000-premiers-jours\.fr\//);
});

test('dateLimite selon l\'endroit', () => {
  assert.equal(dateLimite(frigo, durees).getTime(), new Date(2026, 11, 1, 8).getTime());
  assert.equal(dateLimite(congele, durees).getTime(), new Date(2027, 2, 29, 8).getTime());
  assert.equal(dateLimite(decongele, durees).getTime(), new Date(2026, 11, 1, 9).getTime());
  assert.equal(dateLimite(frigo, null), null);
});

test('etatPot : ok, bientôt, périmé, inconnu', () => {
  assert.equal(etatPot(frigo, new Date(2026, 10, 29, 20), durees), 'ok');
  assert.equal(etatPot(frigo, new Date(2026, 10, 30, 21), durees), 'bientot');
  assert.equal(etatPot(frigo, new Date(2026, 11, 1, 8, 1), durees), 'perime');
  assert.equal(etatPot(congele, new Date(2027, 2, 25), durees), 'bientot');
  assert.equal(etatPot(congele, new Date(2027, 1, 1), durees), 'ok');
  assert.equal(etatPot(frigo, new Date(2026, 10, 29, 20), null), 'inconnu');
});

test('potsEnReserve garde frigo, congélateur et décongelés', () => {
  const utilise = pot('u', iso(2026, 10, 29, 7), 'utilise');
  const jete = pot('j', iso(2026, 10, 29, 7), 'jete');
  const supprime = { ...pot('s', iso(2026, 10, 29, 7), 'frigo'), supprime_le: iso(2026, 10, 29, 9) };
  assert.deepEqual(potsEnReserve([frigo, congele, decongele, utilise, jete, supprime, { type: 'biberon', donnees: {} }]).map((p) => p.id), ['f', 'c', 'd']);
});

test('ordreUtilisation : décongelés, puis frigo, puis congélateur ; périmés à la fin', () => {
  const vieuxFrigo = pot('v', iso(2026, 10, 28, 20), 'frigo');
  const perime = pot('p', iso(2026, 10, 20, 8), 'frigo');
  const m = new Date(2026, 10, 30, 10);
  assert.deepEqual(ordreUtilisation([congele, frigo, perime, vieuxFrigo, decongele], m, durees).map((p) => p.id), ['d', 'v', 'f', 'c', 'p']);
});

test('potConseille ignore le congélateur et les périmés', () => {
  const m = new Date(2026, 10, 30, 10);
  assert.equal(potConseille([congele, frigo], m, durees).id, 'f');
  assert.equal(potConseille([congele], m, durees), null);
  assert.equal(potConseille([pot('p', iso(2026, 10, 20, 8), 'frigo')], m, durees), null);
  assert.equal(potConseille([frigo], m, null).id, 'f');
});

test('totauxReserve additionne par endroit', () => {
  const r = totauxReserve([frigo, congele, decongele, pot('u', iso(2026, 10, 29), 'utilise')]);
  assert.deepEqual(r, { frigoMl: 200, congelateurMl: 100 });
});

import { libelleLimite, dureesEnVigueur } from '../src/core/lait.js';
test('libelleLimite parle simplement', () => {
  const m = new Date(2026, 10, 29, 10);
  assert.equal(libelleLimite(new Date(2026, 10, 29, 20, 0), m), 'avant 20 h');
  assert.equal(libelleLimite(new Date(2026, 10, 29, 20, 30), m), 'avant 20 h 30');
  assert.equal(libelleLimite(new Date(2026, 10, 30, 8, 0), m), 'avant demain 8 h');
  assert.equal(libelleLimite(new Date(2027, 2, 29, 8, 0), m), 'avant le 29/03');
});
test('dureesEnVigueur : celles des parents, sinon les officielles', () => {
  assert.equal(dureesEnVigueur({ durees_lait: null }), DUREES_OFFICIELLES);
  assert.deepEqual(dureesEnVigueur({ durees_lait: { frigoHeures: 24, congelateurMois: 4, decongeleHeures: 24 } }).frigoHeures, 24);
});

test('C2 : un pot périmé au congélateur reste périmé une fois décongelé', () => {
  const vieux = pot('v', iso(2026, 5, 1, 8), 'decongele', { decongele_le: iso(2026, 10, 29, 9) });
  assert.equal(etatPot(vieux, new Date(2026, 10, 29, 10), durees), 'perime');
  assert.equal(potConseille([vieux], new Date(2026, 10, 29, 10), durees), null);
});
test('I4 : 4 mois après le 31 octobre, c\'est le 28 février (pas le 3 mars)', () => {
  const p = pot('c', iso(2026, 9, 31, 8), 'congelateur');
  assert.equal(dateLimite(p, durees).getTime(), new Date(2027, 1, 28, 8).getTime());
});

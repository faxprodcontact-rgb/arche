import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageDe, formatAge, formatDuree, cleJour, debutDuJour, verifierPlage } from '../src/core/temps.js';

test('ageDe compte les mois puis les jours', () => {
  assert.deepEqual(ageDe('2026-03-07', new Date(2026, 10, 29, 10)), { mois: 8, jours: 22, totalJours: 267 });
});
test('ageDe gère la fin de mois (31 janvier → 1er mars)', () => {
  assert.deepEqual(ageDe('2026-01-31', new Date(2026, 2, 1)), { mois: 1, jours: 1, totalJours: 29 });
});
test('ageDe le jour même de la naissance', () => {
  assert.deepEqual(ageDe('2026-03-07', new Date(2026, 2, 7, 8)), { mois: 0, jours: 0, totalJours: 0 });
});
test('formatAge', () => {
  assert.equal(formatAge({ mois: 6, jours: 15 }), '6 mois et 15 jours');
  assert.equal(formatAge({ mois: 7, jours: 0 }), '7 mois');
  assert.equal(formatAge({ mois: 0, jours: 12 }), '12 jours');
  assert.equal(formatAge({ mois: 0, jours: 1 }), '1 jour');
  assert.equal(formatAge({ mois: 1, jours: 1 }), '1 mois et 1 jour');
  assert.equal(formatAge({ mois: 14, jours: 3 }), '1 an, 2 mois et 3 jours');
  assert.equal(formatAge({ mois: 24, jours: 0 }), '2 ans');
  assert.equal(formatAge({ mois: 12, jours: 5 }), '1 an et 5 jours');
});
test('formatDuree', () => {
  assert.equal(formatDuree(new Date(2026, 10, 29, 10, 0), new Date(2026, 10, 29, 10, 45)), '45 min');
  assert.equal(formatDuree(new Date(2026, 10, 29, 8, 0), new Date(2026, 10, 29, 10, 40)), '2 h 40');
  assert.equal(formatDuree(new Date(2026, 10, 29, 8, 0), new Date(2026, 10, 29, 9, 5)), '1 h 05');
  assert.equal(formatDuree(new Date(2026, 10, 28, 7, 0), new Date(2026, 10, 29, 10, 0)), '1 j 3 h');
  assert.equal(formatDuree(new Date(2026, 10, 29, 10, 0), new Date(2026, 10, 29, 10, 0, 30)), "à l'instant");
});
test('formatDuree traverse le changement d\'heure (27→28 mars 2027)', () => {
  assert.equal(formatDuree(new Date(2027, 2, 27, 23, 0), new Date(2027, 2, 28, 7, 0)), '7 h');
});
test('cleJour et debutDuJour', () => {
  assert.equal(cleJour(new Date(2026, 10, 29, 23, 59)), '2026-11-29');
  assert.equal(cleJour(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
  assert.equal(debutDuJour('2026-11-29').getTime(), new Date(2026, 10, 29, 0, 0).getTime());
});
test('verifierPlage', () => {
  const midi = new Date(2026, 10, 29, 12);
  assert.equal(verifierPlage(new Date(2026, 10, 29, 10), new Date(2026, 10, 29, 9), midi), 'La fin est avant le début.');
  assert.equal(verifierPlage(new Date(2026, 10, 29, 13), null, midi), 'Cette heure est dans le futur.');
  assert.equal(verifierPlage(new Date(2026, 10, 29, 10), new Date(2026, 10, 29, 13), midi), 'Cette heure est dans le futur.');
  assert.equal(verifierPlage(new Date(2026, 10, 29, 12, 4), null, midi), null);
  assert.equal(verifierPlage(new Date(2026, 10, 29, 10), new Date(2026, 10, 29, 11), midi), null);
  assert.equal(verifierPlage(new Date('pas une date'), null, midi), 'Cette heure n\'est pas valide.');
});

import { versSaisieLocale, depuisSaisieLocale } from '../src/core/temps.js';
test('champ date-heure local : aller-retour', () => {
  assert.equal(versSaisieLocale(new Date(2026, 10, 29, 9, 5)), '2026-11-29T09:05');
  assert.equal(depuisSaisieLocale('2026-11-29T09:05').getTime(), new Date(2026, 10, 29, 9, 5).getTime());
  assert.equal(depuisSaisieLocale(''), null);
  assert.equal(depuisSaisieLocale('2026-11-29').getTime(), new Date(2026, 10, 29).getTime());
});

import { formatIlYa } from '../src/core/temps.js';
test('formatIlYa évite « il y a à l\'instant »', () => {
  assert.equal(formatIlYa(new Date(2026, 10, 29, 10, 0), new Date(2026, 10, 29, 10, 0, 20)), "à l'instant");
  assert.equal(formatIlYa(new Date(2026, 10, 29, 8, 0), new Date(2026, 10, 29, 10, 40)), 'il y a 2 h 40');
});

import { ajouterMoisDate, dateDuJourChoisi } from '../src/core/temps.js';
test('ajouterMoisDate garde l\'heure et reste dans le mois d\'arrivée', () => {
  assert.equal(ajouterMoisDate(new Date(2026, 9, 31, 8, 15), 4).getTime(), new Date(2027, 1, 28, 8, 15).getTime());
  assert.equal(ajouterMoisDate(new Date(2026, 10, 29, 8), 4).getTime(), new Date(2027, 2, 29, 8).getTime());
});
test('dateDuJourChoisi : midi, maintenant si c\'est aujourd\'hui avant midi, null si futur', () => {
  const m = new Date(2026, 10, 29, 10);
  assert.equal(dateDuJourChoisi('2026-11-20', m).getTime(), new Date(2026, 10, 20, 12).getTime());
  assert.equal(dateDuJourChoisi('2026-11-29', m).getTime(), m.getTime());
  assert.equal(dateDuJourChoisi('2026-11-30', m), null);
  assert.equal(dateDuJourChoisi('', m), null);
});

test('jourDecale avance ou recule d\'un nombre de jours, même en changeant de mois', async () => {
  const { jourDecale } = await import('../src/core/temps.js');
  assert.equal(jourDecale('2026-12-01', -1), '2026-11-30');
  assert.equal(jourDecale('2026-12-31', 1), '2027-01-01');
  assert.equal(jourDecale('2026-03-29', 1), '2026-03-30'); // passage à l'heure d'été
});

test('libelleJour : aujourd\'hui, hier, puis le jour en toutes lettres', async () => {
  const { libelleJour } = await import('../src/core/temps.js');
  const m = new Date(2026, 11, 2, 15);
  assert.equal(libelleJour('2026-12-02', m), "Aujourd'hui");
  assert.equal(libelleJour('2026-12-01', m), 'Hier');
  assert.equal(libelleJour('2026-11-30', m), 'Lundi 30 novembre');
  assert.equal(libelleJour('2025-12-25', m), 'Jeudi 25 décembre 2025');
});

test('libelleSemaine : du lundi au dimanche, le mois une seule fois s\'il ne change pas', async () => {
  const { libelleSemaine } = await import('../src/core/temps.js');
  const m = new Date(2026, 11, 2, 15);
  assert.equal(libelleSemaine('2026-11-23', m), 'Semaine du 23 au 29 novembre');
  assert.equal(libelleSemaine('2026-11-30', m), 'Semaine du 30 novembre au 6 décembre');
  assert.equal(libelleSemaine('2025-12-29', m), 'Semaine du 29 décembre 2025 au 4 janvier 2026');
});

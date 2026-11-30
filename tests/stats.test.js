import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resume24h, dernierRepas, derniereCouche } from '../src/core/stats.js';

const iso = (...a) => new Date(...a).toISOString();
const maintenant = new Date(2026, 10, 29, 12, 0);
const ev = (type, debut, donnees = {}, fin = null) => ({ type, debut, fin, donnees, supprime_le: null });

const journee = [
  ev('biberon', iso(2026, 10, 28, 23, 59), { ml: 150 }),
  ev('biberon', iso(2026, 10, 29, 3, 0), { ml: 180 }),
  ev('biberon', iso(2026, 10, 29, 7, 0), { ml: 210 }),
  ev('biberon', iso(2026, 10, 29, 11, 0), { ml: 240 }),
  ev('biberon', iso(2026, 10, 28, 11, 0), { ml: 999 }), // il y a 25 h : exclu
  ev('tetee', iso(2026, 10, 29, 5, 0), { segments: [{ cote: 'gauche', minutes: 10 }] }, iso(2026, 10, 29, 5, 10)),
  ev('tetee', iso(2026, 10, 29, 9, 0), { segments: [{ cote: 'droit', minutes: 12 }] }, iso(2026, 10, 29, 9, 12)),
  ev('sommeil', iso(2026, 10, 28, 14, 0), { nuit: false }, iso(2026, 10, 28, 15, 20)),
  ev('sommeil', iso(2026, 10, 29, 9, 30), { nuit: false }, iso(2026, 10, 29, 10, 45)),
  ev('sommeil', iso(2026, 10, 28, 20, 0), { nuit: true }, iso(2026, 10, 29, 6, 30)),
  ...[7, 8, 9, 10, 11].map((h) => ev('couche', iso(2026, 10, 29, h, 30), { contenu: 'pipi' })),
];

test('resume24h compte ce qui s\'est passé dans les dernières 24 heures', () => {
  const r = resume24h(journee, maintenant);
  assert.equal(r.mlBiberon, 780);
  assert.equal(r.repas, 6);
  assert.equal(r.tetees, 2);
  assert.equal(r.siestes.nombre, 2);
  assert.equal(r.siestes.minutes, 155);
  assert.equal(r.nuitMinutes, 630);
  assert.equal(r.couches, 5);
});

test('resume24h : la sieste d\'hier à 14 h compte (moins de 24 h), un dodo en cours compte jusqu\'à maintenant', () => {
  const r = resume24h([
    ev('sommeil', iso(2026, 10, 28, 14, 0), { nuit: false }, iso(2026, 10, 28, 15, 20)),
    ev('sommeil', iso(2026, 10, 29, 11, 15), { nuit: false }),
  ], maintenant);
  assert.equal(r.siestes.nombre, 2);
  assert.equal(r.siestes.minutes, 80 + 45);
});

test('resume24h ignore les notes supprimées', () => {
  const r = resume24h([{ ...ev('biberon', iso(2026, 10, 29, 11), { ml: 100 }), supprime_le: iso(2026, 10, 29, 11, 1) }], maintenant);
  assert.equal(r.mlBiberon, 0);
  assert.equal(r.repas, 0);
});

test('dernierRepas : biberon ou tétée, le plus récent', () => {
  assert.equal(dernierRepas(journee).donnees.ml, 240);
  const t = ev('tetee', iso(2026, 10, 29, 11, 30), { segments: [] });
  assert.equal(dernierRepas([...journee, t]), t);
});

test('derniereCouche', () => {
  assert.equal(new Date(derniereCouche(journee).debut).getHours(), 11);
  assert.equal(derniereCouche([]), null);
});

import { statsJour, statsSemaine, statsMois, filtrerJournal } from '../src/core/stats.js';

test('statsJour : une nuit compte pour le soir où elle commence, réveils compris', () => {
  const evts = [
    ev('sommeil', iso(2026, 10, 29, 20, 0), { nuit: true }, iso(2026, 10, 30, 3, 0)),
    ev('sommeil', iso(2026, 10, 30, 3, 20), { nuit: true }, iso(2026, 10, 30, 6, 30)),
    ev('sommeil', iso(2026, 10, 29, 13, 0), { nuit: false }, iso(2026, 10, 29, 14, 30)),
  ];
  assert.equal(statsJour(evts, '2026-11-29').sommeil.nuitMin, 420 + 190);
  assert.equal(statsJour(evts, '2026-11-29').sommeil.siestesMin, 90);
  assert.equal(statsJour(evts, '2026-11-30').sommeil.nuitMin, 0);
});

test('statsJour : biberons, tétées, intervalle entre repas, couches, lait tiré', () => {
  const evts = [
    ev('biberon', iso(2026, 10, 29, 8), { ml: 150 }),
    ev('tetee', iso(2026, 10, 29, 11), { segments: [{ cote: 'gauche', minutes: 10 }] }, iso(2026, 10, 29, 11, 10)),
    ev('biberon', iso(2026, 10, 29, 14), { ml: 210 }),
    ev('couche', iso(2026, 10, 29, 9), { contenu: 'pipi' }),
    ev('pot_lait', iso(2026, 10, 29, 10), { ml: 120, statut: 'frigo' }),
  ];
  const s = statsJour(evts, '2026-11-29');
  assert.deepEqual(s.biberons, { nombre: 2, totalMl: 360, moyenneMl: 180 });
  assert.deepEqual(s.tetees, { nombre: 1, minutes: 10 });
  assert.equal(s.intervalleMoyenMin, 180);
  assert.equal(s.couches, 1);
  assert.equal(s.laitTireMl, 120);
});

test('statsJour : un jour vide donne des zéros, pas NaN', () => {
  const s = statsJour([], '2026-11-29');
  assert.deepEqual(s.biberons, { nombre: 0, totalMl: 0, moyenneMl: null });
  assert.equal(s.intervalleMoyenMin, null);
  assert.equal(s.sommeil.nuitMin, 0);
});

test('statsSemaine renvoie toujours 7 jours, statsMois des semaines', () => {
  const s = statsSemaine([ev('biberon', iso(2026, 10, 29, 8), { ml: 140 })], '2026-11-29');
  assert.equal(s.jours.length, 7);
  assert.equal(s.jours[6].cle, '2026-11-29');
  assert.equal(s.jours[0].cle, '2026-11-23');
  assert.equal(s.moyennes.mlParJour, 20);
  const m = statsMois([], '2026-11-29');
  assert.equal(m.semaines.length, 4);
});

test('filtrerJournal combine partie et personne', () => {
  const evts = [
    { ...ev('biberon', iso(2026, 10, 29, 8), { ml: 1 }), auteur_id: 'papy' },
    { ...ev('couche', iso(2026, 10, 29, 9), {}), auteur_id: 'papy' },
    { ...ev('biberon', iso(2026, 10, 29, 10), { ml: 2 }), auteur_id: 'maman' },
  ];
  assert.equal(filtrerJournal(evts, { section: 'repas', auteurId: 'papy' }).length, 1);
  assert.equal(filtrerJournal(evts, { section: null, auteurId: 'papy' }).length, 2);
  assert.equal(filtrerJournal(evts, {}).length, 3);
});

test('statsJour compte les repas solides et leur poids total', () => {
  const evts = [
    ev('repas', iso(2026, 10, 29, 12), { aliments: ['carotte', 'pomme'], grammes: { carotte: 60, pomme: 40 } }),
    ev('repas', iso(2026, 10, 29, 19), { aliments: ['riz'], grammes: {} }),
  ];
  assert.deepEqual(statsJour(evts, '2026-11-29').solides, { nombre: 2, grammes: 100 });
  assert.deepEqual(statsJour([], '2026-11-29').solides, { nombre: 0, grammes: 0 });
});

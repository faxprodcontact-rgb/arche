import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lundiDe, moyennesSemaine, courbesJour, familleDuRepas } from '../src/core/journee.js';

const iso = (j, h, m = 0) => new Date(2026, 11, j, h, m).toISOString(); // décembre 2026 : lundi 30/11, mardi 1/12, mercredi 2/12
const ev = (type, debut, donnees = {}, fin = null) => ({ type, debut, fin, donnees, supprime_le: null });

test('lundiDe donne le lundi de la semaine', () => {
  assert.equal(lundiDe(new Date(2026, 11, 2, 15)), '2026-11-30');
  assert.equal(lundiDe(new Date(2026, 10, 30, 8)), '2026-11-30');
  assert.equal(lundiDe(new Date(2026, 11, 6, 23)), '2026-11-30');
});

test('moyennesSemaine : sur les jours terminés depuis lundi', () => {
  const evts = [
    ev('biberon', iso(-1 + 31 - 30, 8), { ml: 0 }), // (ignoré : 0 ml)
    ev('biberon', new Date(2026, 10, 30, 8).toISOString(), { ml: 600 }),
    ev('biberon', iso(1, 8), { ml: 800 }),
    ev('repas', iso(1, 12), { aliments: ['carotte'], grammes: { carotte: 100 } }),
    ev('biberon', iso(2, 8), { ml: 999 }), // aujourd'hui : pas compté
    ev('sommeil', new Date(2026, 10, 30, 13).toISOString(), { nuit: false }, new Date(2026, 10, 30, 15).toISOString()),
    ev('sommeil', iso(1, 20), { nuit: true }, iso(2, 6)),
  ];
  const m = moyennesSemaine(evts, new Date(2026, 11, 2, 15));
  assert.equal(m.jours, 2);
  assert.equal(m.semaineDerniere, false);
  assert.equal(m.mlJour, 700);
  assert.equal(m.gJour, 50);
  assert.equal(m.sommeilMinJour, (120 + 600) / 2);
});

test('moyennesSemaine : le lundi, la semaine précédente', () => {
  const evts = [ev('biberon', new Date(2026, 10, 25, 8).toISOString(), { ml: 700 })];
  const m = moyennesSemaine(evts, new Date(2026, 10, 30, 10));
  assert.equal(m.semaineDerniere, true);
  assert.equal(m.jours, 7);
  assert.equal(m.mlJour, 100);
});

test('courbesJour : lait et solides cumulés, siestes, sur la journée', () => {
  const evts = [
    ev('biberon', iso(2, 7, 30), { ml: 180 }),
    ev('biberon', iso(2, 11), { ml: 210 }),
    ev('biberon', iso(1, 23), { ml: 150 }), // hier : exclu
    ev('repas', iso(2, 12), { aliments: ['carotte', 'pomme'], grammes: { carotte: 60, pomme: 90 } }),
    ev('sommeil', iso(2, 9, 30), { nuit: false }, iso(2, 10, 45)),
    ev('sommeil', iso(1, 20), { nuit: true }, iso(2, 6)),
    ev('tetee', iso(2, 5), { segments: [{ cote: 'gauche', minutes: 10 }] }, iso(2, 5, 10)),
  ];
  const c = courbesJour(evts, '2026-12-02', new Date(2026, 11, 2, 16));
  assert.deepEqual(c.lait.map((p) => [p.minute, p.cumul]), [[450, 180], [660, 390]]);
  assert.deepEqual(c.solides.map((p) => [p.minute, p.cumul, p.famille]), [[720, 150, 'fruits']]);
  assert.deepEqual(c.siestes, [{ minute: 570, duree: 75 }]);
  assert.deepEqual(c.tetees.map((p) => p.minute), [300]);
});

test('familleDuRepas : l\'aliment le plus lourd, sinon le premier', () => {
  assert.equal(familleDuRepas({ aliments: ['carotte', 'pomme'], grammes: { carotte: 60, pomme: 90 } }), 'fruits');
  assert.equal(familleDuRepas({ aliments: ['riz', 'carotte'], grammes: {} }), 'feculents');
  assert.equal(familleDuRepas({ aliments: ['gâteau maison'], grammes: {} }), 'autre');
});

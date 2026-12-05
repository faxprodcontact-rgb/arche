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
  // Lundi : sieste de 2 h, pas de nuit la veille. Mardi : rien. La nuit de mardi soir compte pour mercredi (aujourd'hui).
  assert.equal(m.sommeilMinJour, 60);
  assert.equal(m.siestesMinJour, 60);
  assert.equal(m.nuitMinJour, 0);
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

import { listeJour, tableauSemaine } from '../src/core/journee.js';

test('courbesJour : le lait tiré en courbe cumulative', () => {
  const evts = [
    ev('pot_lait', iso(2, 8), { ml: 120, statut: 'frigo' }),
    ev('pot_lait', iso(2, 14), { ml: 90, statut: 'congelateur' }),
    ev('pot_lait', iso(1, 22), { ml: 999, statut: 'frigo' }),
  ];
  assert.deepEqual(courbesJour(evts, '2026-12-02').tire.map((p) => [p.minute, p.cumul]), [[480, 120], [840, 210]]);
});

test('listeJour : les biberons, repas ou tirages du jour, dans l\'ordre', () => {
  const evts = [
    ev('biberon', iso(2, 11), { ml: 210 }),
    ev('biberon', iso(2, 7, 30), { ml: 180 }),
    ev('biberon', iso(1, 23), { ml: 150 }),
    ev('repas', iso(2, 12), { aliments: ['carotte', 'pomme'], grammes: { carotte: 60, pomme: 90 } }),
  ];
  assert.deepEqual(listeJour(evts, 'biberon', '2026-12-02').map((l) => [l.heure, l.quantite]), [['07:30', 180], ['11:00', 210]]);
  assert.deepEqual(listeJour(evts, 'repas', '2026-12-02').map((l) => [l.heure, l.quantite, l.detail]), [['12:00', 150, 'carotte 60 g, pomme 90 g']]);
});

test('tableauSemaine : un jour par ligne depuis lundi, la journée en cours à part, la moyenne sur les jours terminés', () => {
  const evts = [
    ev('biberon', new Date(2026, 10, 30, 8).toISOString(), { ml: 600 }),
    ev('pot_lait', new Date(2026, 10, 30, 9).toISOString(), { ml: 200 }),
    ev('biberon', iso(1, 8), { ml: 800 }),
    ev('repas', iso(1, 12), { aliments: ['riz'], grammes: { riz: 100 } }),
    ev('biberon', iso(2, 8), { ml: 300 }),
    ev('sommeil', iso(1, 20), { nuit: true }, iso(2, 6)),
    ev('sommeil', iso(1, 13), { nuit: false }, iso(1, 14, 30)),
  ];
  const t = tableauSemaine(evts, new Date(2026, 11, 2, 15));
  assert.deepEqual(t.lignes.map((l) => [l.cle, l.ml, l.g, l.tire, l.enCours]), [
    ['2026-11-30', 600, 0, 200, false], ['2026-12-01', 800, 100, 0, false], ['2026-12-02', 300, 0, 0, true]]);
  assert.deepEqual(t.lignes[1].sommeil, { nuit: 0, siestes: 90 });
  assert.deepEqual(t.lignes[2].sommeil, { nuit: 600, siestes: 0 }); // la nuit de mardi soir compte pour mercredi
  assert.deepEqual(t.moyenne, { ml: 700, g: 50, tire: 100, nuit: 0, siestes: 45 });
  assert.equal(t.semaineDerniere, false);
});

test('moyennesSemaine donne aussi le lait tiré par jour', () => {
  const evts = [ev('pot_lait', new Date(2026, 10, 30, 9).toISOString(), { ml: 200 })];
  assert.equal(moyennesSemaine(evts, new Date(2026, 11, 2, 15)).tireJour, 100);
});

test('sommeilDuJour : la nuit précédente et les siestes du jour, pas la nuit de ce soir', async () => {
  const { sommeilDuJour } = await import('../src/core/journee.js');
  const evts = [
    ev('sommeil', iso(1, 20, 30), { nuit: true }, iso(2, 2)), // nuit précédente, en deux morceaux
    ev('sommeil', iso(2, 2, 20), { nuit: true }, iso(2, 6, 50)),
    ev('sommeil', iso(2, 9, 30), { nuit: false }, iso(2, 10, 45)),
    ev('sommeil', iso(2, 14), { nuit: false }, null), // sieste en cours
    ev('sommeil', iso(30 - 30, 20), { nuit: true }, iso(1, 6)), // l'avant-veille : pas comptée
    { ...ev('sommeil', iso(2, 11), { nuit: false }, iso(2, 12)), supprime_le: iso(2, 12) },
  ];
  const s = sommeilDuJour(evts, '2026-12-02', new Date(2026, 11, 2, 14, 40));
  assert.equal(s.nuitMin, 330 + 270);
  assert.equal(s.siestesMin, 75 + 40);
  assert.equal(s.totalMin, 600 + 115);
  assert.deepEqual(s.lignes.map((l) => [l.type, l.debut, l.fin, l.minutes, l.enCours]), [
    ['nuit', '20:30', '02:00', 330, false],
    ['nuit', '02:20', '06:50', 270, false],
    ['sieste', '09:30', '10:45', 75, false],
    ['sieste', '14:00', null, 40, true],
  ]);
});

test('sommeilDuJour : la nuit de ce soir ne compte pas pour aujourd\'hui', async () => {
  const { sommeilDuJour } = await import('../src/core/journee.js');
  const s = sommeilDuJour([ev('sommeil', iso(2, 20), { nuit: true }, null)], '2026-12-02', new Date(2026, 11, 2, 22));
  assert.equal(s.totalMin, 0);
  assert.deepEqual(s.lignes, []);
});

test('tableauSemaine : on recule d\'une semaine entière, sans jour en cours', async () => {
  const { tableauSemaine } = await import('../src/core/journee.js');
  const evts = [
    ev('biberon', new Date(2026, 10, 23, 8).toISOString(), { ml: 700 }), // lundi 23/11
    ev('biberon', new Date(2026, 10, 29, 8).toISOString(), { ml: 0 }),
    ev('biberon', iso(2, 8), { ml: 300 }),
  ];
  const t = tableauSemaine(evts, new Date(2026, 11, 2, 15), { recul: 1 });
  assert.equal(t.lignes.length, 7);
  assert.equal(t.lignes[0].cle, '2026-11-23');
  assert.equal(t.lignes[6].cle, '2026-11-29');
  assert.ok(t.lignes.every((l) => !l.enCours));
  assert.equal(t.moyenne.ml, 100);
  assert.equal(t.lundi, '2026-11-23');
  assert.equal(t.dimanche, '2026-11-29');
});

test('tableauSemaine : le lundi, la semaine affichée est la précédente, et reculer va encore une semaine avant', async () => {
  const { tableauSemaine } = await import('../src/core/journee.js');
  const lundi = new Date(2026, 10, 30, 10);
  assert.equal(tableauSemaine([], lundi).lundi, '2026-11-23');
  assert.equal(tableauSemaine([], lundi, { recul: 1 }).lundi, '2026-11-16');
});

test('tableauSemaine : pas de jours avant la naissance, et on ne recule pas plus loin', async () => {
  const { tableauSemaine } = await import('../src/core/journee.js');
  const t = tableauSemaine([ev('biberon', new Date(2026, 4, 21, 8).toISOString(), { ml: 400 })], new Date(2026, 11, 2, 15), { recul: 28, naissance: '2026-05-20' });
  assert.equal(t.lundi, '2026-05-18');
  assert.deepEqual(t.lignes.map((l) => l.cle), ['2026-05-20', '2026-05-21', '2026-05-22', '2026-05-23', '2026-05-24']);
  assert.equal(t.moyenne.ml, 80);
  assert.equal(t.peutReculer, false);
  assert.equal(tableauSemaine([], new Date(2026, 11, 2, 15), { recul: 27, naissance: '2026-05-20' }).peutReculer, true);
});

test('nuitsJour : les morceaux de nuit vus sur la journée de 0 h à 24 h', async () => {
  const { nuitsJour } = await import('../src/core/journee.js');
  const evts = [
    ev('sommeil', iso(1, 20, 30), { nuit: true }, iso(2, 6, 45)), // la nuit qui finit ce matin
    ev('sommeil', iso(2, 13), { nuit: false }, iso(2, 15)), // une sieste : pas une nuit
    ev('sommeil', iso(2, 20), { nuit: true }, null), // ce soir, en cours
  ];
  const n = nuitsJour(evts, '2026-12-02', new Date(2026, 11, 2, 22, 30));
  assert.deepEqual(n.map((x) => [x.de, x.a, x.debut, x.fin, x.enCours]), [
    [0, 405, '20:30', '06:45', false],
    [1200, 1350, '20:00', null, true],
  ]);
});

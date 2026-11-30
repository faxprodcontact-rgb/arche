import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decrire } from '../src/core/descriptions.js';

const iso = (...a) => new Date(...a).toISOString();
const ev = (type, donnees, debut = iso(2026, 10, 29, 10), fin = null) => ({ type, debut, fin, donnees });

test('decrire donne un titre et un détail lisibles', () => {
  assert.deepEqual(decrire(ev('biberon', { ml: 180, prepare_ml: 210, lait: 'maternel' })), { titre: 'Biberon de 180 ml', detail: 'Lait maternel · 30 ml laissés' });
  assert.deepEqual(decrire(ev('biberon', { ml: 210, prepare_ml: 210, lait: 'infantile', note: 'a régurgité' })), { titre: 'Biberon de 210 ml', detail: 'Lait infantile · a régurgité' });
  assert.equal(decrire(ev('tetee', { segments: [{ cote: 'gauche', minutes: 8 }, { cote: 'droit', minutes: 5 }] }, iso(2026, 10, 29, 10), iso(2026, 10, 29, 10, 13))).titre, 'Tétée de 13 min');
  assert.equal(decrire(ev('tetee', { segments: [{ cote: 'gauche', minutes: 8 }, { cote: 'droit', minutes: 5 }] }, iso(2026, 10, 29, 10), iso(2026, 10, 29, 10, 13))).detail, 'Gauche puis droit');
  assert.equal(decrire(ev('sommeil', { nuit: false }, iso(2026, 10, 29, 10), iso(2026, 10, 29, 11, 20))).titre, 'Sieste de 1 h 20');
  assert.equal(decrire(ev('sommeil', { nuit: true }, iso(2026, 10, 28, 20), iso(2026, 10, 29, 6, 30))).titre, 'Nuit de 10 h 30');
  assert.equal(decrire(ev('sommeil', { nuit: false })).titre, 'Dodo en cours');
  assert.deepEqual(decrire(ev('couche', { contenu: 'les_deux', aspect: 'liquide' })), { titre: 'Couche : pipi et caca', detail: 'Liquide' });
  assert.equal(decrire(ev('temperature', { celsius: 38.2 })).titre, 'Température : 38,2 °C');
  assert.equal(decrire(ev('mesure', { poids_kg: 7.9, taille_cm: 68, tete_cm: null })).detail, '7,9 kg · 68 cm');
});

test('un repas solide affiche le poids de chaque aliment quand il est noté', () => {
  assert.equal(decrire(ev('repas', { aliments: ['carotte', 'pomme'], grammes: { carotte: 60, pomme: 42.5 }, appreciation: 'aime', reactions: [] })).titre, 'Repas : carotte (60 g), pomme (42,5 g)');
  assert.equal(decrire(ev('repas', { aliments: ['carotte', 'riz'], grammes: { carotte: 60 }, appreciation: 'aime', reactions: [] })).titre, 'Repas : carotte (60 g), riz');
});

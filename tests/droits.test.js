import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SECTIONS, sectionDuType, PRESETS, peutVoir, peutVoirType, peutNoter, peutModifier,
  peutTerminerDodo, peutPrendrePot, peutGerer, evenementsVisibles, appliquerPreset, avecPeutNoter,
} from '../src/core/droits.js';

const parent = { id: 'p', role: 'parent', parties_visibles: [], peut_noter: false };
const papy = { id: 'f', role: 'famille', ...PRESETS.garde };
const tata = { id: 't', role: 'famille', ...PRESETS.nouvelles };

test('chaque type appartient à une section', () => {
  assert.equal(sectionDuType('pot_lait'), 'repas');
  assert.equal(sectionDuType('tetee'), 'repas');
  assert.equal(sectionDuType('couche'), 'couches');
  assert.equal(sectionDuType('rendez_vous'), 'sante');
  assert.equal(sectionDuType('mesure'), 'croissance');
  assert.equal(sectionDuType('dent'), 'premieres_fois');
  assert.deepEqual(SECTIONS, ['repas', 'sommeil', 'couches', 'sante', 'croissance', 'premieres_fois']);
});

test('un parent peut tout', () => {
  assert.equal(peutNoter(parent, 'tetee'), true);
  assert.equal(peutVoir(parent, 'sante'), true);
  assert.equal(peutGerer(parent), true);
  assert.equal(peutModifier(parent, { type: 'biberon', auteur_id: 'f' }), true);
});

test('la famille qui garde le bébé : biberon et médicament oui, tétée et vaccin non', () => {
  assert.equal(peutNoter(papy, 'biberon'), true);
  assert.equal(peutNoter(papy, 'medicament'), true);
  assert.equal(peutNoter(papy, 'temperature'), true);
  assert.equal(peutNoter(papy, 'tetee'), false);
  assert.equal(peutNoter(papy, 'vaccin'), false);
  assert.equal(peutNoter(papy, 'pot_lait'), false);
  assert.equal(peutGerer(papy), false);
});

test('« prendre des nouvelles » : voir certaines parties, ne rien noter', () => {
  assert.equal(peutNoter(tata, 'biberon'), false);
  assert.equal(peutVoirType(tata, 'couche'), false);
  assert.equal(peutVoirType(tata, 'temperature'), false);
  assert.equal(peutVoirType(tata, 'pot_lait'), true);
  assert.equal(peutVoir(tata, 'sommeil'), true);
});

test('la famille ne modifie que ses propres notes', () => {
  assert.equal(peutModifier(papy, { type: 'biberon', auteur_id: 'p' }), false);
  assert.equal(peutModifier(papy, { type: 'biberon', auteur_id: 'f' }), true);
  assert.equal(peutModifier(tata, { type: 'biberon', auteur_id: 't' }), false);
});

test('exceptions : terminer un dodo, prendre un pot', () => {
  assert.equal(peutTerminerDodo(papy, { type: 'sommeil', auteur_id: 'p', fin: null }), true);
  assert.equal(peutTerminerDodo(papy, { type: 'sommeil', auteur_id: 'p', fin: '2026-11-29T10:00:00.000Z' }), false);
  assert.equal(peutTerminerDodo(tata, { type: 'sommeil', auteur_id: 'p', fin: null }), false);
  assert.equal(peutPrendrePot(papy), true);
  assert.equal(peutPrendrePot(tata), false);
  assert.equal(peutPrendrePot(parent), true);
});

test('evenementsVisibles filtre selon les parties visibles', () => {
  assert.deepEqual(evenementsVisibles(tata, [{ type: 'couche' }, { type: 'biberon' }]).map((e) => e.type), ['biberon']);
  assert.equal(evenementsVisibles(parent, [{ type: 'couche' }, { type: 'biberon' }]).length, 2);
});

test('préréglages et interrupteur « peut noter »', () => {
  const m = appliquerPreset({ id: 'x', role: 'famille', parties_visibles: [], peut_noter: false }, 'garde');
  assert.deepEqual(m.parties_visibles, SECTIONS);
  assert.equal(m.peut_noter, true);
  assert.deepEqual(avecPeutNoter({ ...tata }, true).parties_visibles.slice().sort(),
    ['couches', 'croissance', 'premieres_fois', 'repas', 'sante', 'sommeil']);
  const sans = avecPeutNoter({ ...papy }, false);
  assert.equal(sans.peut_noter, false);
  assert.deepEqual(sans.parties_visibles, papy.parties_visibles);
});

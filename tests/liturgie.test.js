import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paques, tempsLiturgique } from '../src/core/liturgie.js';

const j = (a, m, d) => new Date(a, m - 1, d, 12);
const cle = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

test('date de Pâques 2026 à 2030', () => {
  assert.equal(cle(paques(2026)), '2026-4-5');
  assert.equal(cle(paques(2027)), '2027-3-28');
  assert.equal(cle(paques(2028)), '2028-4-16');
  assert.equal(cle(paques(2029)), '2029-4-1');
  assert.equal(cle(paques(2030)), '2030-4-21');
});

test('fêtes', () => {
  const fete = (a, m, d) => tempsLiturgique(j(a, m, d)).fete;
  assert.equal(fete(2026, 11, 29), "1er dimanche de l'Avent");
  assert.equal(fete(2026, 12, 25), 'Noël');
  assert.equal(fete(2027, 1, 3), 'Épiphanie');
  assert.equal(fete(2029, 1, 7), 'Épiphanie');
  assert.equal(fete(2027, 1, 10), 'Baptême du Seigneur');
  assert.equal(fete(2029, 1, 8), 'Baptême du Seigneur');
  assert.equal(fete(2027, 2, 10), 'Mercredi des Cendres');
  assert.equal(fete(2027, 3, 21), 'Rameaux');
  assert.equal(fete(2027, 3, 28), 'Pâques');
  assert.equal(fete(2027, 5, 6), 'Ascension');
  assert.equal(fete(2027, 5, 16), 'Pentecôte');
  assert.equal(fete(2027, 8, 15), 'Assomption');
  assert.equal(fete(2027, 10, 28), 'Saint Simon et saint Jude');
  assert.equal(fete(2027, 11, 1), 'Toussaint');
  assert.equal(fete(2027, 11, 28), "1er dimanche de l'Avent");
  assert.equal(fete(2026, 12, 6), "2e dimanche de l'Avent");
  assert.equal(fete(2027, 7, 14), null);
});

test('temps de l\'année', () => {
  const temps = (a, m, d) => tempsLiturgique(j(a, m, d)).temps;
  assert.equal(temps(2026, 11, 29), 'avent');
  assert.equal(temps(2026, 12, 24), 'avent');
  assert.equal(temps(2026, 12, 25), 'noel');
  assert.equal(temps(2027, 1, 10), 'noel');
  assert.equal(temps(2027, 1, 11), 'ordinaire');
  assert.equal(temps(2027, 2, 9), 'ordinaire');
  assert.equal(temps(2027, 2, 11), 'careme');
  assert.equal(temps(2027, 3, 21), 'semaine_sainte');
  assert.equal(temps(2027, 3, 27), 'semaine_sainte');
  assert.equal(temps(2027, 3, 29), 'paques');
  assert.equal(temps(2027, 5, 16), 'paques');
  assert.equal(temps(2027, 5, 17), 'ordinaire');
  assert.equal(tempsLiturgique(j(2026, 11, 29)).libelle, "Temps de l'Avent");
});

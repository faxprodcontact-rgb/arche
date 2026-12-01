import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placerEtiquettes, boiteTexte } from '../src/core/etiquettes.js';

const cadre = { g: 0, d: 340, h: 0, b: 200 };

test('une étiquette seule se met juste au-dessus de son point', () => {
  const [e] = placerEtiquettes([{ x: 100, y: 100, texte: '180' }], { cadre });
  assert.deepEqual([e.x, e.y], [100, 91]);
  assert.equal(e.texte, '180');
});

test('deux étiquettes au même endroit ne se chevauchent pas', () => {
  const [a, b] = placerEtiquettes([{ x: 100, y: 100, texte: '180' }, { x: 102, y: 100, texte: '120' }], { cadre });
  assert.deepEqual([a.x, a.y], [100, 91]);
  const ba = boiteTexte(a.x, a.y, a.texte);
  const bb = boiteTexte(b.x, b.y, b.texte);
  const croise = ba.g < bb.d && bb.g < ba.d && ba.h < bb.b && bb.h < ba.b;
  assert.equal(croise, false);
});

test('un obstacle au-dessus pousse l\'étiquette ailleurs', () => {
  const obstacle = { g: 90, d: 110, h: 80, b: 95 };
  const [e] = placerEtiquettes([{ x: 100, y: 100, texte: '180' }], { cadre, obstacles: [obstacle] });
  const b = boiteTexte(e.x, e.y, e.texte);
  assert.equal(b.g < obstacle.d && obstacle.g < b.d && b.h < obstacle.b && obstacle.h < b.b, false);
});

test('près du haut du graphique, l\'étiquette passe en dessous du point', () => {
  const [e] = placerEtiquettes([{ x: 100, y: 8, texte: '810' }], { cadre });
  assert.ok(e.y > 8);
});

test('on peut donner ses propres positions à essayer', () => {
  const [e] = placerEtiquettes([{ x: 50, y: 60, texte: '1 h', essais: [[0, -5]] }], { cadre });
  assert.deepEqual([e.x, e.y], [50, 55]);
});

test('si rien ne convient, on garde la première position', () => {
  const mur = { g: 0, d: 340, h: 0, b: 200 };
  const [e] = placerEtiquettes([{ x: 100, y: 100, texte: '180' }], { cadre, obstacles: [mur] });
  assert.deepEqual([e.x, e.y], [100, 91]);
});

test('sans place libre, on prend celle qui chevauche le moins, et jamais une autre étiquette si on peut', () => {
  // Au-dessus : un trait fin. En dessous : un gros bloc. À droite et à gauche : murs.
  const trait = { g: 0, d: 340, h: 88, b: 89 };
  const bloc = { g: 0, d: 340, h: 105, b: 130 };
  const murs = [{ g: 106, d: 340, h: 0, b: 200 }, { g: 0, d: 94, h: 0, b: 200 }];
  const [e] = placerEtiquettes([{ x: 100, y: 100, texte: '1', essais: [[0, 17], [0, -9]] }], { cadre, obstacles: [trait, bloc, ...murs] });
  assert.deepEqual([e.x, e.y], [100, 91]);
});

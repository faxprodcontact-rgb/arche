import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moisIversaire, jourRond, comptesARebours } from '../src/core/fetes.js';

test('mois-iversaire le jour du mois de la naissance', () => {
  assert.equal(moisIversaire('2026-03-07', new Date(2026, 11, 7, 9)), 9);
  assert.equal(moisIversaire('2026-03-07', new Date(2026, 11, 8, 9)), null);
  assert.equal(moisIversaire('2026-03-07', new Date(2027, 2, 7, 9)), 12);
  assert.equal(moisIversaire('2026-01-31', new Date(2026, 1, 28, 9)), 1); // fin de mois
});

test('jours ronds', () => {
  assert.equal(jourRond('2026-03-07', new Date(2026, 8, 23, 9)), 200);
  assert.equal(jourRond('2026-03-07', new Date(2026, 8, 22, 9)), null);
});

test('comptes à rebours triés par date', () => {
  const c = comptesARebours({ date_naissance: '2026-03-07', prenom: 'Bébé' }, new Date(2026, 10, 29, 9));
  assert.equal(c[0].libelle, 'Premier Noël');
  assert.equal(c[0].jours, 26);
  assert.ok(c.some((x) => x.libelle === 'Premier anniversaire' && x.jours === 98));
  for (let i = 1; i < c.length; i++) assert.ok(c[i - 1].jours <= c[i].jours);
});

test('la fête du saint du prénom est trouvée dans le calendrier', () => {
  const c = comptesARebours({ date_naissance: '2026-03-07', prenom: 'Joseph' }, new Date(2026, 10, 29, 9));
  const f = c.find((x) => x.libelle.startsWith('Fête de saint'));
  assert.equal(f.libelle, 'Fête de saint Joseph');
  assert.equal(f.date.getMonth(), 2);
  assert.equal(f.date.getDate(), 19);
});

test('un prénom avec des caractères spéciaux ne fait pas planter les comptes à rebours', () => {
  assert.doesNotThrow(() => comptesARebours({ date_naissance: '2026-03-01', prenom: 'Lou ([' }, new Date(2026, 10, 29, 9)));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minutesTetee, dernierCote, teteeEnCours, dernierBiberon, segmentsApresChangement, terminerTetee } from '../src/core/repas.js';

const iso = (...a) => new Date(...a).toISOString();
const tetee = {
  id: 't1', type: 'tetee', debut: iso(2026, 10, 29, 9, 52), fin: null,
  donnees: { segments: [{ cote: 'gauche', minutes: 8 }], en_cours: { cote: 'droit', depuis: iso(2026, 10, 29, 10, 0) } },
};

test('minutesTetee additionne les côtés terminés et le côté en cours', () => {
  assert.equal(minutesTetee(tetee, new Date(2026, 10, 29, 10, 5)), 13);
  assert.equal(minutesTetee({ ...tetee, donnees: { segments: [{ cote: 'gauche', minutes: 10 }, { cote: 'droit', minutes: 5 }], en_cours: null } }), 15);
});

test('dernierCote : le côté en cours, sinon le dernier segment', () => {
  assert.equal(dernierCote([tetee]), 'droit');
  const finie = { ...tetee, fin: iso(2026, 10, 29, 10, 20), donnees: { segments: [{ cote: 'droit', minutes: 6 }, { cote: 'gauche', minutes: 4 }], en_cours: null } };
  assert.equal(dernierCote([finie]), 'gauche');
  assert.equal(dernierCote([]), null);
});

test('teteeEnCours', () => {
  assert.equal(teteeEnCours([tetee]), tetee);
  assert.equal(teteeEnCours([{ ...tetee, fin: iso(2026, 10, 29, 10, 20) }]), null);
});

test('dernierBiberon : le plus récent, non supprimé', () => {
  const b1 = { type: 'biberon', debut: iso(2026, 10, 29, 8), donnees: { ml: 150 } };
  const b2 = { type: 'biberon', debut: iso(2026, 10, 29, 11), donnees: { ml: 210 } };
  const b3 = { type: 'biberon', debut: iso(2026, 10, 29, 12), donnees: { ml: 90 }, supprime_le: iso(2026, 10, 29, 12, 1) };
  assert.equal(dernierBiberon([b1, b3, b2]), b2);
});

test('changer de côté ferme le segment en cours', () => {
  const d = segmentsApresChangement(tetee.donnees, new Date(2026, 10, 29, 10, 6, 40));
  assert.deepEqual(d.segments, [{ cote: 'gauche', minutes: 8 }, { cote: 'droit', minutes: 6 }]);
  assert.equal(d.en_cours.cote, 'gauche');
  assert.equal(d.en_cours.depuis, new Date(2026, 10, 29, 10, 6, 40).toISOString());
});

test('terminer une tétée ferme le segment et donne la fin', () => {
  const r = terminerTetee(tetee, new Date(2026, 10, 29, 10, 4));
  assert.deepEqual(r.donnees.segments, [{ cote: 'gauche', minutes: 8 }, { cote: 'droit', minutes: 4 }]);
  assert.equal(r.donnees.en_cours, null);
  assert.equal(r.fin, new Date(2026, 10, 29, 10, 4).toISOString());
});

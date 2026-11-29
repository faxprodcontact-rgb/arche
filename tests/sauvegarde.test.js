import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSauvegarde, lireSauvegarde, fusionner, rappelSauvegarde, ErreurSauvegarde } from '../src/core/sauvegarde.js';

const t = (j, h = 10) => new Date(2026, 10, j, h).toISOString();
const ev = (id, modifie_le, extra = {}) => ({ id, type: 'couche', debut: t(1), modifie_le, supprime_le: null, donnees: {}, ...extra });
const donnees = (evenements, membres = [], enfant = null, reglages = null) => ({ enfant, membres, evenements, reglages });

test('creer puis lire une sauvegarde', () => {
  const d = donnees([ev('a', t(1))]);
  const texte = JSON.stringify(creerSauvegarde(d, new Date(2026, 10, 29)));
  assert.deepEqual(lireSauvegarde(texte), { donnees: d, ignorees: 0 });
});

test('un fichier abîmé ou étranger est refusé avec un message clair', () => {
  for (const mauvais of ['pas du json', '{"format":"autre"}', '{}', 'null']) {
    assert.throws(() => lireSauvegarde(mauvais), (e) => e instanceof ErreurSauvegarde && e.message === "Ce fichier n'est pas une sauvegarde de L'Arche.");
  }
});

test('une sauvegarde d\'une version plus récente est refusée', () => {
  const texte = JSON.stringify({ format: 'arche', version: 2, cree_le: t(1), donnees: donnees([]) });
  assert.throws(() => lireSauvegarde(texte), /version plus récente de l'appli/);
});

test('fusionner : le plus récent gagne, rien n\'est effacé, pas de doublon', () => {
  const locales = donnees([ev('a', t(5), { donnees: { note: 'local récent' } }), ev('b', t(5), { supprime_le: t(5) }), ev('seul-local', t(1))],
    [{ id: 'm1', nom_affiche: 'Papy', modifie_le: t(3) }], { id: 'e', prenom: 'A', modifie_le: t(2) }, { mode_nuit: 'auto', modifie_le: t(9) });
  const importees = donnees([ev('a', t(3), { donnees: { note: 'vieux' } }), ev('b', t(4)), ev('seul-importe', t(2))],
    [{ id: 'm1', nom_affiche: 'Papi', modifie_le: t(4) }, { id: 'm2', nom_affiche: 'Mamie', modifie_le: t(1) }], { id: 'e', prenom: 'B', modifie_le: t(3) }, { mode_nuit: 'nuit', modifie_le: t(1) });
  const f = fusionner(locales, importees);
  const parId = Object.fromEntries(f.evenements.map((e) => [e.id, e]));
  assert.equal(parId.a.donnees.note, 'local récent');
  assert.ok(parId.b.supprime_le, 'une suppression plus récente reste une suppression');
  assert.ok(parId['seul-local']);
  assert.ok(parId['seul-importe']);
  assert.equal(f.evenements.length, 4);
  assert.deepEqual(f.membres.map((m) => m.nom_affiche).sort(), ['Mamie', 'Papi']);
  assert.equal(f.enfant.prenom, 'B');
  assert.equal(f.reglages.mode_nuit, 'auto');
  assert.deepEqual(fusionner(f, importees), f, 'importer deux fois le même fichier ne change rien');
});

test('rappelSauvegarde au-delà de 14 jours ou si jamais faite', () => {
  const m = new Date(2026, 10, 29);
  assert.equal(rappelSauvegarde({ derniere_sauvegarde: null }, m), true);
  assert.equal(rappelSauvegarde({ derniere_sauvegarde: new Date(2026, 10, 14).toISOString() }, m), true);
  assert.equal(rappelSauvegarde({ derniere_sauvegarde: new Date(2026, 10, 16).toISOString() }, m), false);
});

test('I2 : les réglages propres au téléphone ne sont jamais importés, les autres clé par clé', () => {
  const locales = donnees([], [], null, { telephone_de: 'p1', mode_nuit: 'auto', consignes_garde: 'A', horodatages: { consignes_garde: t(5), telephone_de: t(1) } });
  const importees = donnees([], [], null, { telephone_de: 'p2', mode_nuit: 'nuit', consignes_garde: 'B', derniere_sauvegarde: t(9), horodatages: { consignes_garde: t(3), telephone_de: t(8), derniere_sauvegarde: t(9) } });
  const f = fusionner(locales, importees);
  assert.equal(f.reglages.telephone_de, 'p1');
  assert.equal(f.reglages.mode_nuit, 'auto');
  assert.equal(f.reglages.consignes_garde, 'A', 'une consigne plus récente sur ce téléphone est gardée');
  const plusRecente = fusionner(locales, { ...importees, reglages: { ...importees.reglages, consignes_garde: 'C', horodatages: { consignes_garde: t(7) } } });
  assert.equal(plusRecente.reglages.consignes_garde, 'C');
});

test('I2 : deux téléphones lancés chacun de leur côté se rejoignent sans doublon', () => {
  const locales = donnees([], [{ id: 'p1', nom_affiche: 'Maman', role: 'parent', modifie_le: t(1) }, { id: 'p2', nom_affiche: 'Papa', role: 'parent', modifie_le: t(1) }],
    { id: 'e1', prenom: 'Bébé', modifie_le: t(1) }, { telephone_de: 'p1' });
  const importees = donnees([ev('x', t(4), { enfant_id: 'e2', auteur_id: 'q2' })],
    [{ id: 'q1', nom_affiche: 'maman ', role: 'parent', modifie_le: t(2) }, { id: 'q2', nom_affiche: 'Papa', role: 'parent', modifie_le: t(2) }, { id: 'f1', nom_affiche: 'Papy', role: 'famille', modifie_le: t(2) }],
    { id: 'e2', prenom: 'Bébé', modifie_le: t(3) }, { telephone_de: 'q2' });
  const f = fusionner(locales, importees);
  assert.equal(f.enfant.id, 'e1');
  assert.deepEqual(f.membres.map((m) => m.id).sort(), ['f1', 'p1', 'p2']);
  assert.equal(f.evenements[0].enfant_id, 'e1');
  assert.equal(f.evenements[0].auteur_id, 'p2');
  assert.equal(f.reglages.telephone_de, 'p1');
});

test('I3 : les notes abîmées sont écartées et comptées', () => {
  const bonnes = ev('a', t(1));
  const texte = JSON.stringify(creerSauvegarde(donnees([
    bonnes,
    { ...ev('', t(1)), id: undefined },
    ev('b', 'zzz'),
    { ...ev('c', t(1)), donnees: null },
    { ...ev('d', t(1)), type: 'inconnu' },
    { ...ev('e', t(1)), debut: 'pas une date' },
  ], [{ id: 'm', nom_affiche: 'Papy', modifie_le: t(1) }, { nom_affiche: 'Sans id' }])));
  const { donnees: d, ignorees } = lireSauvegarde(texte);
  assert.deepEqual(d.evenements.map((e) => e.id), ['a']);
  assert.deepEqual(d.membres.map((m) => m.id), ['m']);
  assert.equal(ignorees, 6);
});

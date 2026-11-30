import { test } from 'node:test';
import assert from 'node:assert/strict';
import { versLigne, appliquerDistant, CLES_PARTAGEES } from '../src/core/synchro.js';

const t = (h) => new Date(2026, 10, 29, h).toISOString();
const ev = (id, modifie_le, extra = {}) => ({ id, type: 'couche', debut: t(8), fin: null, fuseau: 'Europe/Paris', donnees: {}, enfant_id: 'e', auteur_id: 'p', cree_le: t(8), modifie_le, supprime_le: null, ...extra });

test('versLigne ne garde que les colonnes de la base', () => {
  assert.deepEqual(Object.keys(versLigne('evenements', { ...ev('a', t(9)), bidon: 1 })).sort(),
    ['auteur_id', 'cree_le', 'debut', 'donnees', 'enfant_id', 'fin', 'fuseau', 'id', 'modifie_le', 'supprime_le', 'type']);
  assert.deepEqual(versLigne('membres', { id: 'm', nom_affiche: 'Papy', role: 'famille', parties_visibles: ['repas'], peut_noter: true, lien: 'Papy', animal: 'lion', retire_le: null, modifie_le: t(9) }),
    { id: 'm', nom_affiche: 'Papy', lien: 'Papy', animal: 'lion', role: 'famille', parties_visibles: ['repas'], peut_noter: true, retire_le: null, modifie_le: t(9) });
  const r = versLigne('reglages', { consignes_garde: 'x', telephone_de: 'p', mode_nuit: 'nuit', horodatages: { consignes_garde: t(9), telephone_de: t(9) } });
  assert.deepEqual(r, { id: 1, valeurs: { consignes_garde: 'x' }, horodatages: { consignes_garde: t(9) } });
  assert.deepEqual(CLES_PARTAGEES, ['consignes_garde', 'durees_lait', 'priere_du_soir']);
});

test('appliquerDistant : la version la plus récente gagne, une note en attente d\'envoi reste celle du téléphone', () => {
  const locales = { enfant: { id: 'e', prenom: 'A', modifie_le: t(8) }, membres: [], reglages: { telephone_de: 'p', consignes_garde: 'local', horodatages: { consignes_garde: t(10) } },
    evenements: [ev('a', t(9), { donnees: { n: 'local' } }), ev('b', t(9), { donnees: { n: 'local' } }), ev('c', t(9), { donnees: { n: 'en attente' } })] };
  const distant = {
    enfants: [{ id: 'e', prenom: 'B', modifie_le: t(9) }],
    membres: [{ id: 'm', nom_affiche: 'Papy', role: 'famille', modifie_le: t(9) }],
    reglages: [{ id: 1, valeurs: { consignes_garde: 'distant', priere_du_soir: false }, horodatages: { consignes_garde: t(9), priere_du_soir: t(9) } }],
    evenements: [ev('a', t(10), { donnees: { n: 'distant' }, recu_le: t(10) }), ev('b', t(8), { donnees: { n: 'vieux' } }), ev('c', t(11), { donnees: { n: 'distant' } }), ev('d', t(9))],
  };
  const r = appliquerDistant(locales, distant, new Set(['evenements:c']));
  const parId = Object.fromEntries(r.evenements.map((e) => [e.id, e]));
  assert.equal(parId.a.donnees.n, 'distant');
  assert.equal(parId.a.recu_le, undefined, 'la colonne serveur ne reste pas dans le téléphone');
  assert.equal(parId.b.donnees.n, 'local');
  assert.equal(parId.c.donnees.n, 'en attente');
  assert.ok(parId.d);
  assert.equal(r.enfant.prenom, 'B');
  assert.equal(r.membres[0].nom_affiche, 'Papy');
  assert.equal(r.reglages.consignes_garde, 'local', 'consigne locale plus récente');
  assert.equal(r.reglages.priere_du_soir, false);
  assert.equal(r.reglages.telephone_de, 'p', 'les réglages du téléphone ne bougent pas');
});

test('l\'apparence choisie pour le bébé part avec la fiche du bébé', () => {
  const ligne = versLigne('enfants', { id: 'e', prenom: 'B', date_naissance: '2026-03-07', sexe: 'M', apparence: { peau: '#f3d2bd' }, modifie_le: t(9) });
  assert.deepEqual(ligne.apparence, { peau: '#f3d2bd' });
});

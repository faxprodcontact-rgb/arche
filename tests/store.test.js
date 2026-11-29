import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalAdapter, ErreurStockage } from '../src/data/local.js';
import { createStore } from '../src/data/store.js';

function fauxStockage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
}
let horloge = new Date(2026, 10, 29, 10, 0).getTime();
const maintenant = () => new Date(horloge);
const avance = (min) => { horloge += min * 60000; };

async function nouveauStore(stockage = fauxStockage()) {
  const store = createStore(createLocalAdapter(stockage), { maintenant, fuseau: () => 'Europe/Paris' });
  await store.charger();
  return { store, stockage };
}

test('ajouterEvenement crée un événement complet', async () => {
  const { store } = await nouveauStore();
  const e = await store.ajouterEvenement('biberon', { debut: maintenant(), donnees: { ml: 210 } }, 'p1');
  assert.ok(e.id);
  assert.equal(e.type, 'biberon');
  assert.equal(e.cree_le, e.modifie_le);
  assert.equal(e.supprime_le, null);
  assert.equal(e.fin, null);
  assert.equal(e.fuseau, 'Europe/Paris');
  assert.equal(e.auteur_id, 'p1');
  assert.equal(e.debut, maintenant().toISOString());
  assert.deepEqual(e.donnees, { ml: 210 });
});

test('un second store retrouve les données enregistrées', async () => {
  const { store, stockage } = await nouveauStore();
  const e = await store.ajouterEvenement('couche', { debut: maintenant(), donnees: { contenu: 'pipi' } }, 'p1');
  const { store: autre } = await nouveauStore(stockage);
  assert.equal(autre.evenements()[0].id, e.id);
});

test('modifierEvenement fusionne les données et avance modifie_le', async () => {
  const { store } = await nouveauStore();
  const e = await store.ajouterEvenement('biberon', { debut: maintenant(), donnees: { ml: 210, lait: 'infantile' } }, 'p1');
  avance(1);
  const m = await store.modifierEvenement(e.id, { donnees: { note: 'x' } });
  assert.deepEqual(m.donnees, { ml: 210, lait: 'infantile', note: 'x' });
  assert.ok(m.modifie_le > e.modifie_le);
  assert.equal(m.cree_le, e.cree_le);
});

test('supprimer puis restaurer un événement', async () => {
  const { store } = await nouveauStore();
  const e = await store.ajouterEvenement('couche', { debut: maintenant() }, 'p1');
  await store.supprimerEvenement(e.id);
  assert.equal(store.evenements().length, 0);
  assert.equal(store.etat().evenements.length, 1);
  assert.ok(store.etat().evenements[0].supprime_le);
  await store.restaurerEvenement(e.id);
  assert.equal(store.evenements().length, 1);
});

test('evenements() est trié du plus récent au plus ancien', async () => {
  const { store } = await nouveauStore();
  await store.ajouterEvenement('couche', { debut: new Date(2026, 10, 29, 8) }, 'p1');
  await store.ajouterEvenement('couche', { debut: new Date(2026, 10, 29, 9) }, 'p1');
  await store.ajouterEvenement('couche', { debut: new Date(2026, 10, 29, 7) }, 'p1');
  assert.deepEqual(store.evenements().map((e) => new Date(e.debut).getHours()), [9, 8, 7]);
});

test('stockage plein : ErreurStockage avec un message clair', async () => {
  const plein = { getItem: () => null, setItem: () => { const err = new Error('plein'); err.name = 'QuotaExceededError'; throw err; } };
  const { store } = await nouveauStore(plein);
  await assert.rejects(store.ajouterEvenement('couche', { debut: maintenant() }, 'p1'), (err) => {
    assert.ok(err instanceof ErreurStockage);
    assert.match(err.message, /Le carnet est plein sur ce téléphone/);
    return true;
  });
});

test('ecouter est appelé à chaque écriture et se désabonne', async () => {
  const { store } = await nouveauStore();
  let n = 0;
  const stop = store.ecouter(() => n++);
  await store.ajouterEvenement('couche', { debut: maintenant() }, 'p1');
  await store.enregistrerReglages({ priere_du_soir: false });
  assert.equal(n, 2);
  stop();
  await store.ajouterEvenement('couche', { debut: maintenant() }, 'p1');
  assert.equal(n, 2);
});

test('enfant, membres et réglages', async () => {
  const { store } = await nouveauStore();
  await store.enregistrerEnfant({ id: 'e1', prenom: 'Bébé', date_naissance: '2026-03-07', sexe: 'M' });
  await store.enregistrerMembre({ id: 'p1', nom_affiche: 'Parent', role: 'parent' });
  await store.enregistrerMembre({ id: 'p1', nom_affiche: 'Parent 1', role: 'parent' });
  await store.enregistrerReglages({ mode_nuit: 'auto' });
  await store.enregistrerReglages({ priere_du_soir: true });
  const d = store.etat();
  assert.equal(d.enfant.prenom, 'Bébé');
  assert.ok(d.enfant.modifie_le);
  assert.equal(d.membres.length, 1);
  assert.equal(d.membres[0].nom_affiche, 'Parent 1');
  assert.deepEqual({ mode_nuit: d.reglages.mode_nuit, priere_du_soir: d.reglages.priere_du_soir }, { mode_nuit: 'auto', priere_du_soir: true });
  await store.supprimerMembre('p1');
  assert.equal(store.membresActifs().length, 0);
  assert.ok(store.etat().membres[0].retire_le, 'le membre retiré reste marqué, pour la fusion des sauvegardes');
});

test('remplacerTout remplace et enregistre', async () => {
  const { store, stockage } = await nouveauStore();
  await store.remplacerTout({ enfant: null, membres: [], evenements: [{ id: 'x', type: 'couche', debut: maintenant().toISOString(), supprime_le: null }], reglages: null });
  const { store: autre } = await nouveauStore(stockage);
  assert.equal(autre.evenements()[0].id, 'x');
});

test('stockage indisponible (navigation privée) : message adapté', async () => {
  const bloque = { getItem: () => null, setItem: () => { throw new Error('SecurityError'); } };
  const { store } = await nouveauStore(bloque);
  await assert.rejects(store.ajouterEvenement('couche', { debut: maintenant() }, 'p1'), /navigation privée/);
});

test('surEcriture signale chaque enregistrement modifié, avec sa table', async () => {
  const { store } = await nouveauStore();
  const vus = [];
  store.surEcriture((table, x) => vus.push(`${table}:${x.id ?? 'reglages'}`));
  const e = await store.ajouterEvenement('couche', { debut: maintenant() }, 'p1');
  await store.modifierEvenement(e.id, { donnees: { note: 'x' } });
  await store.supprimerEvenement(e.id);
  await store.enregistrerMembre({ id: 'm1', nom_affiche: 'Papy', role: 'famille' });
  await store.enregistrerEnfant({ id: 'e1', prenom: 'Bébé', date_naissance: '2026-03-07' });
  await store.enregistrerReglages({ consignes_garde: 'x' });
  await store.remplacerTout(store.etat());
  assert.deepEqual(vus, [`evenements:${e.id}`, `evenements:${e.id}`, `evenements:${e.id}`, 'membres:m1', 'enfants:e1', 'reglages:reglages']);
});

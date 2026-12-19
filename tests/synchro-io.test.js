import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/data/store.js';
import { createLocalAdapter } from '../src/data/local.js';
import { createSynchro } from '../src/data/synchro.js';
import { ErreurReseau, ErreurServeur } from '../src/data/supabase.js';

function fauxStockage() { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
function fauxClient(serveur = { evenements: [], membres: [], enfants: [], reglages: [] }) {
  const ecrits = [];
  let panne = null;
  return {
    serveur, ecrits,
    panne: (p) => { panne = p; },
    async ecrire(table, lignes) {
      if (panne) throw panne;
      ecrits.push([table, lignes.map((l) => l.id)]);
      for (const l of lignes) {
        const liste = serveur[table];
        const i = liste.findIndex((x) => x.id === l.id);
        const ligne = { ...l, recu_le: new Date(Date.now() + liste.length).toISOString() };
        if (i >= 0) liste[i] = ligne; else liste.push(ligne);
      }
    },
    // Comme la vraie base : « ajouter » une note signée par un autre est refusé, même si elle existe.
    async modifier(table, id, ligne, filtre = '') {
      if (panne) throw panne;
      ecrits.push([`${table}:modifier`, [id]]);
      const x = serveur[table].find((l) => l.id === id);
      const avant = /modifie_le=lt\.(.+)$/.exec(filtre)?.[1];
      if (!x || (avant && !(Date.parse(x.modifie_le) < Date.parse(decodeURIComponent(avant))))) return;
      Object.assign(x, ligne, { recu_le: new Date().toISOString() });
    },
    async lire(table, requete) {
      if (panne) throw panne;
      const limite = Number(/limit=(\d+)/.exec(requete)?.[1] ?? 1e9);
      const decalage = Number(/offset=(\d+)/.exec(requete)?.[1] ?? 0);
      return serveur[table].slice(decalage, decalage + limite);
    },
  };
}

async function monter(client) {
  const stockage = fauxStockage();
  const store = createStore(createLocalAdapter(stockage), { fuseau: () => 'Europe/Paris' });
  await store.charger();
  const synchro = createSynchro({ store, client, stockage, taillePage: 2, delaiEnvoi: 0 });
  return { store, synchro, stockage };
}

test('une note est mise en file puis envoyée ; la file est vide ensuite', async () => {
  const client = fauxClient();
  const { store, synchro } = await monter(client);
  await store.ajouterEvenement('couche', { debut: new Date() }, 'p');
  assert.equal(synchro.enAttente(), 1);
  await synchro.synchroniser();
  assert.equal(synchro.enAttente(), 0);
  assert.equal(client.serveur.evenements.length, 1);
  assert.equal(synchro.etat(), 'ok');
});

test('sans réseau, la note reste en file et part au retour du réseau', async () => {
  const client = fauxClient();
  const { store, synchro } = await monter(client);
  client.panne(new ErreurReseau());
  await store.ajouterEvenement('couche', { debut: new Date() }, 'p');
  await synchro.synchroniser();
  assert.equal(synchro.etat(), 'hors-ligne');
  assert.equal(synchro.enAttente(), 1);
  client.panne(null);
  await synchro.synchroniser();
  assert.equal(synchro.enAttente(), 0);
});

test('une écriture refusée par les règles est retirée de la file (pas de boucle infinie)', async () => {
  const client = fauxClient();
  const { store, synchro } = await monter(client);
  client.panne(new ErreurServeur('new row violates row-level security policy', 403));
  await store.enregistrerReglages({ consignes_garde: 'x' });
  await synchro.synchroniser();
  assert.equal(synchro.enAttente(), 0);
});

test('la réception lit toutes les pages et retient où elle s\'est arrêtée', async () => {
  const iso = (m) => new Date(2026, 10, 29, 10, m).toISOString();
  const serveur = { enfants: [], membres: [], reglages: [], evenements: [1, 2, 3, 4, 5].map((i) => ({ id: `e${i}`, type: 'couche', debut: iso(i), donnees: {}, modifie_le: iso(i), recu_le: iso(i) })) };
  const client = fauxClient(serveur);
  const { store, synchro, stockage } = await monter(client);
  await synchro.synchroniser();
  assert.equal(store.evenements().length, 5);
  assert.equal(stockage.getItem('arche:dernier-recu'), iso(5));
});

test('une note part toute seule peu après sa saisie', async () => {
  const client = fauxClient();
  const stockage = fauxStockage();
  const store = createStore(createLocalAdapter(stockage), { fuseau: () => 'Europe/Paris' });
  await store.charger();
  createSynchro({ store, client, stockage, delaiEnvoi: 20 });
  await store.ajouterEvenement('couche', { debut: new Date() }, 'p');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(client.serveur.evenements.length, 1);
});

function clientAvecRegles(serveur, moi) {
  const c = fauxClient(serveur);
  const ecrire = c.ecrire;
  c.ecrire = async (table, lignes) => {
    if (table === 'evenements' && lignes.some((l) => l.auteur_id !== moi)) throw new ErreurServeur('new row violates row-level security policy for table "evenements"', 403);
    return ecrire(table, lignes);
  };
  return c;
}
const biberonDe = (id, auteur, ml, quand) => ({ id, enfant_id: null, type: 'biberon', debut: quand, fin: null, fuseau: 'Europe/Paris', donnees: { ml }, auteur_id: auteur, cree_le: quand, modifie_le: quand, supprime_le: null, recu_le: quand });

test('la maman corrige le biberon noté par le papa : la correction arrive dans la base', async () => {
  const quand = new Date(Date.now() - 3600000).toISOString();
  const client = clientAvecRegles({ enfants: [], membres: [], reglages: [], evenements: [biberonDe('b1', 'papa', 150, quand)] }, 'maman');
  const { store, synchro, stockage } = await monter(client);
  stockage.setItem('arche:membre', 'maman');
  await synchro.synchroniser();
  await store.modifierEvenement('b1', { donnees: { ml: 210 } });
  await store.ajouterEvenement('couche', { debut: new Date() }, 'maman');
  await synchro.synchroniser();
  assert.equal(synchro.enAttente(), 0);
  assert.equal(client.serveur.evenements.find((e) => e.id === 'b1').donnees.ml, 210);
  assert.equal(client.serveur.evenements.find((e) => e.id === 'b1').auteur_id, 'papa');
  assert.equal(client.serveur.evenements.length, 2, 'la couche de la maman est partie aussi');
});

test('une correction ne remplace jamais une version plus récente venue d\'un autre téléphone', async () => {
  const quand = new Date(Date.now() - 3600000).toISOString();
  const client = clientAvecRegles({ enfants: [], membres: [], reglages: [], evenements: [biberonDe('b1', 'papa', 150, quand)] }, 'maman');
  const { store, synchro, stockage } = await monter(client);
  stockage.setItem('arche:membre', 'maman');
  await synchro.synchroniser();
  await store.modifierEvenement('b1', { donnees: { ml: 210 } });
  Object.assign(client.serveur.evenements[0], { donnees: { ml: 180 }, modifie_le: new Date(Date.now() + 60000).toISOString() });
  await synchro.pousser();
  assert.equal(client.serveur.evenements[0].donnees.ml, 180);
});

test('réparation : une ancienne correction restée sur le téléphone repart une fois', async () => {
  const vieux = new Date(Date.now() - 7200000).toISOString();
  const recent = new Date(Date.now() - 3600000).toISOString();
  const client = clientAvecRegles({ enfants: [], membres: [], reglages: [], evenements: [biberonDe('b1', 'papa', 150, vieux)] }, 'maman');
  const { store, synchro, stockage } = await monter(client);
  stockage.setItem('arche:membre', 'maman');
  stockage.setItem('arche:dernier-recu', new Date().toISOString());
  await store.remplacerTout({ evenements: [{ ...biberonDe('b1', 'papa', 210, vieux), modifie_le: recent }] });
  await synchro.synchroniser();
  assert.equal(client.serveur.evenements[0].donnees.ml, 210);
  assert.ok(stockage.getItem('arche:reparation-1'));
});

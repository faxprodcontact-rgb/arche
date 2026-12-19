// La synchro : chaque modification part dans une file d'attente gardée sur le téléphone, envoyée dès que possible ;
// les nouveautés des autres téléphones arrivent par pages, à partir de la dernière heure de réception connue.
import { versLigne, appliquerDistant } from '../core/synchro.js';
import { ErreurReseau } from './supabase.js';

const ORDRE = ['enfants', 'membres', 'reglages', 'evenements'];

export function createSynchro({ store, client, stockage = globalThis.localStorage, taillePage = 1000, delaiEnvoi = 1500 }) {
  const lireFile = () => { try { return new Set(JSON.parse(stockage.getItem('arche:attente') ?? '[]')); } catch { return new Set(); } };
  const file = lireFile();
  const garderFile = () => stockage.setItem('arche:attente', JSON.stringify([...file]));
  let etat = 'ok';
  let derniereSynchro = null;
  let enCours = null;
  const ecouteurs = new Set();
  const prevenir = () => { for (const fn of ecouteurs) fn({ etat, enAttente: file.size, derniereSynchro }); };

  // Une modification part peu après (le temps de regrouper plusieurs changements faits d'un coup).
  let envoiPrevu = null;
  store.surEcriture((table, x) => {
    file.add(`${table}:${table === 'reglages' ? 'reglages' : x.id}`);
    garderFile();
    prevenir();
    if (delaiEnvoi) {
      clearTimeout(envoiPrevu);
      envoiPrevu = setTimeout(() => synchroniser(), delaiEnvoi);
      envoiPrevu.unref?.();
    }
  });

  function enregistrementsDe(table) {
    const d = store.etat();
    const ids = [...file].filter((c) => c.startsWith(`${table}:`)).map((c) => c.slice(table.length + 1));
    if (!ids.length) return [];
    if (table === 'reglages') return d.reglages ? [d.reglages] : [];
    if (table === 'enfants') return d.enfant && ids.includes(d.enfant.id) ? [d.enfant] : [];
    return d[table].filter((x) => ids.includes(x.id));
  }

  const refuse = (table, err) => {
    if (err instanceof ErreurReseau) throw err;
    // Refus des règles d'accès (ou donnée invalide) : on ne réessaie pas indéfiniment.
    console.warn(`Synchro : ${table} refusé par la base`, err.message);
  };
  // Une note déjà dans la base est mise à jour, sans passer par « ajouter » : la base refuse
  // qu'on « ajoute » une note signée par quelqu'un d'autre, même quand elle existe déjà
  // (ex. une maman qui corrige le biberon noté par le papa). La mise à jour n'écrase jamais
  // une version plus récente venue d'un autre téléphone.
  const mettreAJour = (table, ligne) => client.modifier(table, ligne.id, ligne,
    ligne.modifie_le ? `&modifie_le=lt.${encodeURIComponent(ligne.modifie_le)}` : '');

  async function envoyerEvenements(lignes) {
    const moi = stockage.getItem('arche:membre') ?? store.etat().reglages?.telephone_de ?? null;
    const miennes = lignes.filter((l) => !moi || !l.auteur_id || l.auteur_id === moi);
    const autres = lignes.filter((l) => !miennes.includes(l));
    if (miennes.length) {
      try {
        await client.ecrire('evenements', miennes);
      } catch (err) {
        if (err instanceof ErreurReseau) throw err;
        // Une seule note refusée ne doit pas faire tomber les autres : on les reprend une par une.
        for (const l of miennes) {
          try { await client.ecrire('evenements', [l]); } catch (e) {
            if (e instanceof ErreurReseau) throw e;
            try { await mettreAJour('evenements', l); } catch (e2) { refuse('evenements', e2); }
          }
        }
      }
    }
    for (const l of autres) {
      try { await mettreAJour('evenements', l); } catch (err) { refuse('evenements', err); }
    }
  }

  async function pousser() {
    for (const table of ORDRE) {
      const enregistrements = enregistrementsDe(table);
      const cles = [...file].filter((c) => c.startsWith(`${table}:`));
      if (!cles.length) continue;
      const lignes = enregistrements.map((x) => versLigne(table, x));
      if (lignes.length) {
        if (table === 'evenements') await envoyerEvenements(lignes);
        else try { await client.ecrire(table, lignes); } catch (err) { refuse(table, err); }
      }
      for (const c of cles) file.delete(c);
      garderFile();
    }
  }

  // Réparation, une seule fois par téléphone : les corrections refusées avant ce correctif
  // sont restées sur ce téléphone. On compare avec la base et on renvoie ce qui est plus récent ici.
  async function reparer() {
    if (stockage.getItem('arche:reparation-1')) return;
    const distants = await lireTout('evenements', 'select=id,modifie_le&order=id.asc');
    const quand = new Map(distants.map((d) => [d.id, Date.parse(d.modifie_le ?? '') || 0]));
    for (const e of store.etat().evenements) {
      const distant = quand.get(e.id);
      if (distant !== undefined && (Date.parse(e.modifie_le ?? '') || 0) > distant) file.add(`evenements:${e.id}`);
    }
    garderFile();
    stockage.setItem('arche:reparation-1', new Date().toISOString());
  }

  async function lireTout(table, requete) {
    const lignes = [];
    for (let decalage = 0; ; decalage += taillePage) {
      const page = await client.lire(table, `${requete}&limit=${taillePage}&offset=${decalage}`);
      lignes.push(...page);
      if (page.length < taillePage) return lignes;
    }
  }

  async function tirer() {
    const depuis = stockage.getItem('arche:dernier-recu');
    const filtre = depuis ? `&recu_le=gt.${encodeURIComponent(depuis)}` : '';
    const [enfants, membres, reglages, evenements] = await Promise.all([
      client.lire('enfants', 'select=*'),
      client.lire('membres', 'select=*'),
      client.lire('reglages', 'select=*'),
      lireTout('evenements', `select=*${filtre}&order=recu_le.asc`),
    ]);
    if (evenements.length) stockage.setItem('arche:dernier-recu', evenements.at(-1).recu_le);
    if (!enfants.length && !membres.length && !evenements.length && !reglages.length) return;
    await store.remplacerTout(appliquerDistant(store.etat(), { enfants, membres, reglages, evenements }, file));
  }

  async function synchroniser() {
    if (enCours) return enCours;
    enCours = (async () => {
      try {
        await reparer().catch((err) => { if (err instanceof ErreurReseau) throw err; console.warn('Synchro : réparation', err.message); });
        await pousser();
        await tirer();
        etat = 'ok';
        derniereSynchro = new Date();
      } catch (err) {
        etat = err instanceof ErreurReseau ? 'hors-ligne' : 'erreur';
        if (etat === 'erreur') console.warn('Synchro', err);
      } finally {
        enCours = null;
        prevenir();
      }
    })();
    return enCours;
  }

  // Tout le carnet du téléphone part vers la base (création du carnet, première connexion).
  function toutMettreEnFile() {
    const d = store.etat();
    if (d.enfant) file.add(`enfants:${d.enfant.id}`);
    for (const m of d.membres) file.add(`membres:${m.id}`);
    if (d.reglages) file.add('reglages:reglages');
    for (const e of d.evenements) file.add(`evenements:${e.id}`);
    garderFile();
  }

  function demarrer({ intervalle = 20000 } = {}) {
    const lancer = () => { if (globalThis.document?.visibilityState !== 'hidden') synchroniser(); };
    lancer();
    const minuteur = setInterval(lancer, intervalle);
    globalThis.addEventListener?.('online', lancer);
    globalThis.document?.addEventListener('visibilitychange', lancer);
    return () => { clearInterval(minuteur); globalThis.removeEventListener?.('online', lancer); globalThis.document?.removeEventListener('visibilitychange', lancer); };
  }

  return {
    synchroniser, pousser, tirer, demarrer, toutMettreEnFile,
    etat: () => etat,
    enAttente: () => file.size,
    derniereSynchro: () => derniereSynchro,
    ecouter: (fn) => { ecouteurs.add(fn); return () => ecouteurs.delete(fn); },
  };
}

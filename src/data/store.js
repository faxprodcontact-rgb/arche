// Le store unique : les écrans ne parlent qu'à lui. En phase 2, seul l'adaptateur change.
import { uuid } from './uuid.js';

const vide = () => ({ enfant: null, membres: [], evenements: [], reglages: null });
const iso = (d) => (d instanceof Date ? d.toISOString() : d);

export function createStore(adapter, {
  maintenant = () => new Date(),
  fuseau = () => Intl.DateTimeFormat().resolvedOptions().timeZone,
} = {}) {
  let donnees = vide();
  const ecouteurs = new Set();
  const ecrivains = new Set();
  const signaler = (table, x) => { for (const fn of ecrivains) fn(table, x); };

  async function sauver(suivantes) {
    await adapter.ecrire(suivantes);
    donnees = suivantes;
    for (const fn of ecouteurs) fn(donnees);
  }
  const horodatage = () => maintenant().toISOString();
  const trouver = (id) => {
    const e = donnees.evenements.find((x) => x.id === id);
    if (!e) throw new Error(`Note introuvable : ${id}`);
    return e;
  };
  async function remplacerEvenement(e) {
    await sauver({ ...donnees, evenements: donnees.evenements.map((x) => (x.id === e.id ? e : x)) });
    signaler('evenements', e);
    return e;
  }

  return {
    async charger() {
      donnees = { ...vide(), ...((await adapter.lire()) ?? {}) };
    },
    etat: () => donnees,
    evenements: () => donnees.evenements
      .filter((e) => !e.supprime_le)
      .sort((a, b) => (a.debut < b.debut ? 1 : a.debut > b.debut ? -1 : 0)),

    async ajouterEvenement(type, { debut, fin = null, donnees: d = {} }, auteurId) {
      const t = horodatage();
      const e = {
        id: uuid(), enfant_id: donnees.enfant?.id ?? null, type,
        debut: iso(debut), fin: iso(fin), fuseau: fuseau(), donnees: d,
        auteur_id: auteurId, cree_le: t, modifie_le: t, supprime_le: null,
      };
      await sauver({ ...donnees, evenements: [...donnees.evenements, e] });
      signaler('evenements', e);
      return e;
    },
    async modifierEvenement(id, patch) {
      const e = trouver(id);
      const suivant = { ...e, ...patch, modifie_le: horodatage() };
      if ('debut' in patch) suivant.debut = iso(patch.debut);
      if ('fin' in patch) suivant.fin = iso(patch.fin);
      if (patch.donnees) suivant.donnees = { ...e.donnees, ...patch.donnees };
      return remplacerEvenement(suivant);
    },
    async supprimerEvenement(id) {
      const t = horodatage();
      await remplacerEvenement({ ...trouver(id), supprime_le: t, modifie_le: t });
    },
    async restaurerEvenement(id) {
      await remplacerEvenement({ ...trouver(id), supprime_le: null, modifie_le: horodatage() });
    },

    async enregistrerEnfant(enfant) {
      const e = { ...enfant, modifie_le: horodatage() };
      await sauver({ ...donnees, enfant: e });
      signaler('enfants', e);
    },
    async enregistrerMembre(membre) {
      const m = { ...membre, modifie_le: horodatage() };
      const existe = donnees.membres.some((x) => x.id === m.id);
      await sauver({ ...donnees, membres: existe ? donnees.membres.map((x) => (x.id === m.id ? m : x)) : [...donnees.membres, m] });
      signaler('membres', m);
    },
    async supprimerMembre(id) {
      const t = horodatage();
      await sauver({ ...donnees, membres: donnees.membres.map((x) => (x.id === id ? { ...x, retire_le: t, modifie_le: t } : x)) });
      signaler('membres', donnees.membres.find((x) => x.id === id));
    },
    membresActifs: () => donnees.membres.filter((m) => !m.retire_le),
    async enregistrerReglages(patch) {
      // Chaque réglage garde sa date de modification : la fusion des sauvegardes se fait clé par clé.
      const t = horodatage();
      const avant = donnees.reglages ?? {};
      const horodatages = { ...(avant.horodatages ?? {}) };
      for (const cle of Object.keys(patch)) horodatages[cle] = t;
      await sauver({ ...donnees, reglages: { ...avant, ...patch, horodatages, modifie_le: t } });
      signaler('reglages', donnees.reglages);
    },
    async remplacerTout(nouvelles) {
      await sauver({ ...vide(), ...nouvelles });
      return true;
    },
    // La synchro écoute ici chaque enregistrement modifié (remplacerTout ne signale rien).
    surEcriture(fn) {
      ecrivains.add(fn);
      return () => ecrivains.delete(fn);
    },
    ecouter(fn) {
      ecouteurs.add(fn);
      return () => ecouteurs.delete(fn);
    },
  };
}

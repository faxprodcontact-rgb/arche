// Ce qui part vers la base, et comment ce qui en revient se mêle aux données du téléphone.

export const CLES_PARTAGEES = ['consignes_garde', 'durees_lait', 'priere_du_soir'];
const COLONNES = {
  evenements: ['id', 'enfant_id', 'type', 'debut', 'fin', 'fuseau', 'donnees', 'auteur_id', 'cree_le', 'modifie_le', 'supprime_le'],
  membres: ['id', 'nom_affiche', 'lien', 'animal', 'role', 'parties_visibles', 'peut_noter', 'retire_le', 'modifie_le'],
  enfants: ['id', 'prenom', 'date_naissance', 'sexe', 'apparence', 'modifie_le'],
};
const garder = (x, cles) => Object.fromEntries(cles.map((c) => [c, x[c] ?? (c === 'parties_visibles' ? [] : c === 'peut_noter' ? false : null)]));

export function versLigne(table, x) {
  if (table === 'reglages') {
    const valeurs = {};
    const horodatages = {};
    for (const c of CLES_PARTAGEES) {
      if (c in x) valeurs[c] = x[c];
      if (x.horodatages?.[c]) horodatages[c] = x.horodatages[c];
    }
    return { id: 1, valeurs, horodatages };
  }
  return garder(x, COLONNES[table]);
}

const sansColonnesServeur = ({ recu_le, ...reste }) => reste; // eslint-disable-line no-unused-vars
// Les heures de la base (« +00:00 ») et du téléphone (« Z ») ne s'écrivent pas pareil : on compare les instants.
const instant = (x) => Date.parse(x?.modifie_le ?? '') || 0;
const plusRecentOuEgal = (distant, local) => !local || instant(distant) >= instant(local);

function fusionnerListe(locaux, distants, table, enAttente) {
  const parId = new Map(locaux.map((x) => [x.id, x]));
  for (const brut of distants) {
    const d = sansColonnesServeur(brut);
    const local = parId.get(d.id);
    if (local && enAttente.has(`${table}:${d.id}`)) continue;
    if (plusRecentOuEgal(d, local)) parId.set(d.id, d);
  }
  return [...parId.values()];
}

function fusionnerReglages(local, ligne) {
  const resultat = { ...(local ?? {}), horodatages: { ...(local?.horodatages ?? {}) } };
  if (!ligne) return resultat;
  for (const c of CLES_PARTAGEES) {
    if (!(c in (ligne.valeurs ?? {}))) continue;
    const quandDistant = ligne.horodatages?.[c] ?? '';
    const quandLocal = local?.horodatages?.[c] ?? '';
    if (!(c in (local ?? {})) || quandDistant > quandLocal) {
      resultat[c] = ligne.valeurs[c];
      if (quandDistant) resultat.horodatages[c] = quandDistant;
    }
  }
  return resultat;
}

export function appliquerDistant(locales, distant, enAttente = new Set()) {
  const enfantDistant = distant.enfants?.[0] ? sansColonnesServeur(distant.enfants[0]) : null;
  return {
    enfant: enfantDistant && plusRecentOuEgal(enfantDistant, locales.enfant) && !enAttente.has(`enfants:${enfantDistant.id}`) ? enfantDistant : locales.enfant,
    membres: fusionnerListe(locales.membres ?? [], distant.membres ?? [], 'membres', enAttente),
    evenements: fusionnerListe(locales.evenements ?? [], distant.evenements ?? [], 'evenements', enAttente),
    reglages: fusionnerReglages(locales.reglages, distant.reglages?.[0]),
  };
}

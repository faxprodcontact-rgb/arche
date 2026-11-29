// Sauvegardes : un fichier qu'on s'envoie, et une récupération qui ajoute sans jamais effacer.
import { sectionDuType } from './droits.js';

export class ErreurSauvegarde extends Error {
  constructor(message) { super(message); this.name = 'ErreurSauvegarde'; }
}

const FORMAT = 'arche';
const VERSION_FORMAT = 1;
const ETRANGER = "Ce fichier n'est pas une sauvegarde de L'Arche.";
// Réglages propres à chaque téléphone : jamais importés.
export const CLES_APPAREIL = ['telephone_de', 'mode_nuit', 'derniere_sauvegarde'];
const CLES_TECHNIQUES = ['horodatages', 'modifie_le'];

export function creerSauvegarde(donnees, maintenant = new Date()) {
  return { format: FORMAT, version: VERSION_FORMAT, cree_le: maintenant.toISOString(), donnees };
}

const dateValide = (x) => typeof x === 'string' && !Number.isNaN(Date.parse(x));
const objet = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const evenementValide = (e) => objet(e) && typeof e.id === 'string' && e.id && sectionDuType(e.type)
  && dateValide(e.debut) && dateValide(e.modifie_le) && objet(e.donnees);
const membreValide = (m) => objet(m) && typeof m.id === 'string' && m.id && typeof m.nom_affiche === 'string';

export function lireSauvegarde(texte) {
  let s;
  try { s = JSON.parse(texte); } catch { throw new ErreurSauvegarde(ETRANGER); }
  if (!s || s.format !== FORMAT || !s.donnees || !Array.isArray(s.donnees.evenements)) throw new ErreurSauvegarde(ETRANGER);
  if (s.version > VERSION_FORMAT) throw new ErreurSauvegarde("Cette sauvegarde vient d'une version plus récente de l'appli. Mettez l'appli à jour.");
  const evenements = s.donnees.evenements.filter(evenementValide);
  const membres = (s.donnees.membres ?? []).filter(membreValide);
  const enfant = objet(s.donnees.enfant) && typeof s.donnees.enfant.id === 'string' ? s.donnees.enfant : null;
  const ignorees = (s.donnees.evenements.length - evenements.length) + ((s.donnees.membres ?? []).length - membres.length);
  return { donnees: { enfant, membres, evenements, reglages: objet(s.donnees.reglages) ? s.donnees.reglages : null }, ignorees };
}

const plusRecent = (a, b) => (!a ? b : !b ? a : (b.modifie_le ?? '') > (a.modifie_le ?? '') ? b : a);

function fusionnerListe(locaux, importes) {
  const parId = new Map(locaux.map((x) => [x.id, x]));
  for (const x of importes) parId.set(x.id, plusRecent(parId.get(x.id), x));
  return [...parId.values()];
}

// Réglages partagés fusionnés clé par clé, d'après la date de modification de chaque clé.
function fusionnerReglages(local, importe) {
  if (!importe) return local;
  const resultat = { ...(local ?? {}), horodatages: { ...(local?.horodatages ?? {}) } };
  for (const [cle, valeur] of Object.entries(importe)) {
    if (CLES_APPAREIL.includes(cle) || CLES_TECHNIQUES.includes(cle)) continue;
    const quandImporte = importe.horodatages?.[cle] ?? '';
    const quandLocal = local?.horodatages?.[cle] ?? '';
    if (!local || !(cle in local) || quandImporte > quandLocal) {
      resultat[cle] = valeur;
      if (quandImporte) resultat.horodatages[cle] = quandImporte;
    }
  }
  return resultat;
}

const nomSimple = (m) => (m.nom_affiche ?? '').trim().toLowerCase();

export function fusionner(locales, importees) {
  // Premier lancement d'un téléphone qui récupère la sauvegarde d'un autre : il adopte tout tel quel.
  if (!locales.enfant) {
    return {
      enfant: importees.enfant,
      membres: fusionnerListe(locales.membres ?? [], importees.membres ?? []),
      evenements: fusionnerListe(locales.evenements ?? [], importees.evenements ?? []),
      reglages: fusionnerReglages(locales.reglages, importees.reglages),
    };
  }
  // Deux téléphones lancés chacun de leur côté : même bébé, mêmes parents (repérés par leur prénom).
  const correspondance = new Map();
  const locauxParId = new Set((locales.membres ?? []).map((m) => m.id));
  for (const m of importees.membres ?? []) {
    if (locauxParId.has(m.id) || m.role !== 'parent') continue;
    const jumeau = (locales.membres ?? []).find((l) => l.role === 'parent' && nomSimple(l) === nomSimple(m));
    if (jumeau) correspondance.set(m.id, jumeau.id);
  }
  const memeEnfant = importees.enfant?.id === locales.enfant.id;
  const evenementsImportes = (importees.evenements ?? []).map((e) => ({
    ...e,
    enfant_id: locales.enfant.id,
    auteur_id: correspondance.get(e.auteur_id) ?? e.auteur_id,
  }));
  return {
    enfant: memeEnfant ? plusRecent(locales.enfant, importees.enfant) : locales.enfant,
    membres: fusionnerListe(locales.membres ?? [], (importees.membres ?? []).filter((m) => !correspondance.has(m.id))),
    evenements: fusionnerListe(locales.evenements ?? [], evenementsImportes),
    reglages: fusionnerReglages(locales.reglages, importees.reglages),
  };
}

export function rappelSauvegarde(reglages, maintenant) {
  if (!reglages?.derniere_sauvegarde) return true;
  return maintenant - new Date(reglages.derniere_sauvegarde) > 14 * 86400000;
}

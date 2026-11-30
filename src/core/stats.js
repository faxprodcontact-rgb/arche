// Résumés et statistiques. Rien ne juge : on décrit seulement ce qui a été noté.
import { minutesSommeil, soireeDe } from './sommeil.js';
import { cleJour, debutDuJour } from './temps.js';
import { minutesTetee } from './repas.js';
import { sectionDuType } from './droits.js';

const actif = (e) => !e.supprime_le;
const parDebutDecroissant = (a, b) => (a.debut < b.debut ? 1 : a.debut > b.debut ? -1 : 0);
const JOUR = 86400000;

export function resume24h(evenements, maintenant) {
  const depuis = maintenant.getTime() - JOUR;
  const recents = evenements.filter((e) => actif(e) && new Date(e.debut).getTime() >= depuis && new Date(e.debut) <= maintenant);
  const de = (type) => recents.filter((e) => e.type === type);
  const siestes = de('sommeil').filter((e) => !e.donnees?.nuit);
  return {
    repas: de('biberon').length + de('tetee').length + de('repas').length,
    mlBiberon: de('biberon').reduce((s, e) => s + (e.donnees?.ml ?? 0), 0),
    tetees: de('tetee').length,
    siestes: { nombre: siestes.length, minutes: siestes.reduce((s, e) => s + minutesSommeil(e, maintenant), 0) },
    nuitMinutes: de('sommeil').filter((e) => e.donnees?.nuit).reduce((s, e) => s + minutesSommeil(e, maintenant), 0),
    couches: de('couche').length,
  };
}

const dernierDe = (types) => (evenements) =>
  evenements.filter((e) => actif(e) && types.includes(e.type)).sort(parDebutDecroissant)[0] ?? null;

export const dernierRepas = dernierDe(['biberon', 'tetee']);
export const derniereCouche = dernierDe(['couche']);
export const dernierSommeilFini = (evenements) =>
  evenements.filter((e) => actif(e) && e.type === 'sommeil' && e.fin).sort((a, b) => (a.fin < b.fin ? 1 : -1))[0] ?? null;

// ---------- Jour, semaine, mois ----------

const jourDe = (e) => cleJour(new Date(e.debut));
const somme = (liste, f) => liste.reduce((s, x) => s + f(x), 0);
const moyenne = (total, n) => (n ? Math.round(total / n) : null);

export function statsJour(evenements, cle, maintenant = new Date()) {
  const actifs = evenements.filter(actif);
  const du = (type) => actifs.filter((e) => e.type === type && jourDe(e) === cle);
  const biberons = du('biberon');
  const tetees = du('tetee');
  const repasDuJour = [...biberons, ...tetees, ...du('repas')].map((e) => new Date(e.debut).getTime()).sort((a, b) => a - b);
  const ecarts = repasDuJour.slice(1).map((t, i) => (t - repasDuJour[i]) / 60000);
  const sommeils = actifs.filter((e) => e.type === 'sommeil');
  const nuits = sommeils.filter((e) => e.donnees?.nuit && soireeDe(new Date(e.debut)) === cle);
  const siestes = sommeils.filter((e) => !e.donnees?.nuit && jourDe(e) === cle);
  const totalMl = somme(biberons, (e) => e.donnees?.ml ?? 0);
  return {
    cle,
    biberons: { nombre: biberons.length, totalMl, moyenneMl: moyenne(totalMl, biberons.length) },
    tetees: { nombre: tetees.length, minutes: somme(tetees, (e) => minutesTetee(e, maintenant)) },
    intervalleMoyenMin: ecarts.length ? Math.round(somme(ecarts, (x) => x) / ecarts.length) : null,
    sommeil: { nuitMin: somme(nuits, (e) => minutesSommeil(e, maintenant)), siestesMin: somme(siestes, (e) => minutesSommeil(e, maintenant)) },
    couches: du('couche').length,
    laitTireMl: somme(du('pot_lait'), (e) => e.donnees?.ml ?? 0),
    solides: { nombre: du('repas').length, grammes: somme(du('repas'), (e) => somme(Object.values(e.donnees?.grammes ?? {}), (g) => Number(g) || 0)) },
  };
}

function joursAvant(cleFin, n) {
  const fin = debutDuJour(cleFin);
  return Array.from({ length: n }, (_, i) => cleJour(new Date(fin.getFullYear(), fin.getMonth(), fin.getDate() - (n - 1 - i))));
}

export function statsSemaine(evenements, cleFin, maintenant = new Date()) {
  const jours = joursAvant(cleFin, 7).map((c) => statsJour(evenements, c, maintenant));
  return {
    jours,
    moyennes: {
      mlParJour: Math.round(somme(jours, (j) => j.biberons.totalMl) / 7),
      sommeilParJour: Math.round(somme(jours, (j) => j.sommeil.nuitMin + j.sommeil.siestesMin) / 7),
      laitTireParJour: Math.round(somme(jours, (j) => j.laitTireMl) / 7),
    },
  };
}

export function statsMois(evenements, cleFin, maintenant = new Date()) {
  const cles = joursAvant(cleFin, 28);
  const semaines = [0, 1, 2, 3].map((i) => {
    const jours = cles.slice(i * 7, i * 7 + 7).map((c) => statsJour(evenements, c, maintenant));
    return {
      debut: jours[0].cle,
      moyenneMlJour: Math.round(somme(jours, (j) => j.biberons.totalMl) / 7),
      moyenneSommeilJour: Math.round(somme(jours, (j) => j.sommeil.nuitMin + j.sommeil.siestesMin) / 7),
    };
  });
  return { semaines };
}

export function filtrerJournal(evenements, { section = null, auteurId = null } = {}) {
  return evenements.filter((e) => (!section || sectionDuType(e.type) === section) && (!auteurId || e.auteur_id === auteurId));
}

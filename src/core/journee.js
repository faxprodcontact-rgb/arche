// La journée en un coup d'œil : moyennes de la semaine et courbes du jour (de 0 h à 24 h).
import { cleJour, debutDuJour } from './temps.js';
import { statsJour } from './stats.js';
import { minutesSommeil } from './sommeil.js';
import { minutesTetee } from './repas.js';
import { ALIMENTS, normaliser } from './aliments.js';

const decaler = (cle, n) => { const d = debutDuJour(cle); return cleJour(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };

export function lundiDe(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return cleJour(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
}

// Moyennes par jour sur les jours terminés de la semaine (depuis lundi). Le lundi : la semaine précédente.
export function moyennesSemaine(evenements, maintenant) {
  const aujourdhui = cleJour(maintenant);
  const lundi = lundiDe(maintenant);
  let jours = [];
  for (let c = lundi; c < aujourdhui; c = decaler(c, 1)) jours.push(c);
  const semaineDerniere = jours.length === 0;
  if (semaineDerniere) jours = Array.from({ length: 7 }, (_, i) => decaler(lundi, i - 7));
  const stats = jours.map((c) => statsJour(evenements, c, maintenant));
  const moyenne = (f) => Math.round(stats.reduce((s, x) => s + f(x), 0) / jours.length);
  return {
    jours: jours.length,
    semaineDerniere,
    mlJour: moyenne((x) => x.biberons.totalMl),
    gJour: moyenne((x) => x.solides.grammes),
    sommeilMinJour: moyenne((x) => x.sommeil.nuitMin + x.sommeil.siestesMin),
  };
}

const FAMILLE_DE = new Map(ALIMENTS.map((a) => [a.nom, a.famille]));

export function familleDuRepas(donnees) {
  const aliments = donnees?.aliments ?? [];
  if (!aliments.length) return 'autre';
  const grammes = donnees.grammes ?? {};
  const principal = [...aliments].sort((a, b) => (grammes[b] ?? 0) - (grammes[a] ?? 0))[0];
  return FAMILLE_DE.get(normaliser(principal)) ?? 'autre';
}

// Les points du graphique : minute du jour (0 à 1440), cumul en ml ou en g, siestes en minutes.
export function courbesJour(evenements, cle, maintenant = new Date()) {
  const debut = debutDuJour(cle).getTime();
  const duJour = (type) => evenements
    .filter((e) => e.type === type && !e.supprime_le && cleJour(new Date(e.debut)) === cle)
    .sort((a, b) => (a.debut < b.debut ? -1 : 1));
  const minute = (e) => Math.round((new Date(e.debut).getTime() - debut) / 60000);
  let cumulLait = 0;
  const lait = duJour('biberon').map((e) => {
    cumulLait += e.donnees?.ml ?? 0;
    return { minute: minute(e), ml: e.donnees?.ml ?? 0, cumul: cumulLait };
  });
  let cumulSolides = 0;
  const solides = duJour('repas').map((e) => {
    const g = Object.values(e.donnees?.grammes ?? {}).reduce((s, x) => s + (Number(x) || 0), 0);
    cumulSolides += g;
    return { minute: minute(e), g, cumul: cumulSolides, famille: familleDuRepas(e.donnees) };
  });
  const siestes = duJour('sommeil').filter((e) => !e.donnees?.nuit).map((e) => ({ minute: minute(e), duree: minutesSommeil(e, maintenant) }));
  const tetees = duJour('tetee').map((e) => ({ minute: minute(e), duree: minutesTetee(e, maintenant) }));
  return { lait, solides, siestes, tetees };
}

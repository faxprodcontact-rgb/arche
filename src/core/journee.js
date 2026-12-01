// La journée en un coup d'œil : moyennes de la semaine et courbes du jour (de 0 h à 24 h).
import { cleJour, debutDuJour } from './temps.js';
import { statsJour } from './stats.js';
import { minutesSommeil, soireeDe } from './sommeil.js';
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
    tireJour: moyenne((x) => x.laitTireMl),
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
  let cumulTire = 0;
  const tire = duJour('pot_lait').map((e) => {
    cumulTire += e.donnees?.ml ?? 0;
    return { minute: minute(e), ml: e.donnees?.ml ?? 0, cumul: cumulTire };
  });
  return { lait, solides, siestes, tetees, tire };
}

const pad = (n) => String(n).padStart(2, '0');
const heure = (iso) => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const LIEUX = { frigo: 'frigo', congelateur: 'congélateur', decongele: 'décongelé', utilise: 'utilisé', jete: 'jeté' };

// Les lignes d'un tableau du jour : biberons (ml), repas solides (g) ou tirages (ml), dans l'ordre de l'heure.
export function listeJour(evenements, type, cle) {
  return evenements
    .filter((e) => e.type === type && !e.supprime_le && cleJour(new Date(e.debut)) === cle)
    .sort((a, b) => (a.debut < b.debut ? -1 : 1))
    .map((e) => {
      const d = e.donnees ?? {};
      if (type === 'repas') {
        const grammes = d.grammes ?? {};
        const quantite = Object.values(grammes).reduce((s, x) => s + (Number(x) || 0), 0);
        const detail = (d.aliments ?? []).map((a) => (grammes[a] ? `${a} ${grammes[a]} g` : a)).join(', ');
        return { id: e.id, heure: heure(e.debut), quantite, detail };
      }
      return { id: e.id, heure: heure(e.debut), quantite: d.ml ?? 0, detail: type === 'pot_lait' ? LIEUX[d.statut] ?? '' : '' };
    });
}

// Le tableau de la semaine : un jour par ligne depuis lundi (la journée en cours à part), et la moyenne des jours terminés.
// Le lundi, la semaine précédente entière, suivie de la journée en cours.
export function tableauSemaine(evenements, maintenant) {
  const aujourdhui = cleJour(maintenant);
  const lundi = lundiDe(maintenant);
  let jours = [];
  for (let c = lundi; c < aujourdhui; c = decaler(c, 1)) jours.push(c);
  const semaineDerniere = jours.length === 0;
  if (semaineDerniere) jours = Array.from({ length: 7 }, (_, i) => decaler(lundi, i - 7));
  const ligne = (c, enCours) => {
    const s = statsJour(evenements, c, maintenant);
    return { cle: c, ml: s.biberons.totalMl, g: s.solides.grammes, tire: s.laitTireMl, sommeil: { nuit: s.sommeil.nuitMin, siestes: s.sommeil.siestesMin }, enCours };
  };
  const terminees = jours.map((c) => ligne(c, false));
  const moy = (f) => (terminees.length ? Math.round(terminees.reduce((t, l) => t + f(l), 0) / terminees.length) : 0);
  return {
    lignes: [...terminees, ligne(aujourdhui, true)],
    moyenne: { ml: moy((l) => l.ml), g: moy((l) => l.g), tire: moy((l) => l.tire), nuit: moy((l) => l.sommeil.nuit), siestes: moy((l) => l.sommeil.siestes) },
    semaineDerniere,
  };
}

// Le sommeil d'une journée : la nuit qui a commencé la veille au soir, plus les siestes du jour.
// La nuit de ce soir comptera pour demain.
export function sommeilDuJour(evenements, cle, maintenant = new Date()) {
  const veille = decaler(cle, -1);
  const lignes = evenements
    .filter((e) => e.type === 'sommeil' && !e.supprime_le)
    .filter((e) => (e.donnees?.nuit ? soireeDe(new Date(e.debut)) === veille : cleJour(new Date(e.debut)) === cle))
    .sort((a, b) => (a.debut < b.debut ? -1 : 1))
    .map((e) => ({
      id: e.id,
      type: e.donnees?.nuit ? 'nuit' : 'sieste',
      debut: heure(e.debut),
      fin: e.fin ? heure(e.fin) : null,
      minutes: minutesSommeil(e, maintenant),
      enCours: !e.fin,
    }));
  const total = (type) => lignes.filter((l) => l.type === type).reduce((t, l) => t + l.minutes, 0);
  const nuitMin = total('nuit');
  const siestesMin = total('sieste');
  return { nuitMin, siestesMin, totalMin: nuitMin + siestesMin, lignes };
}

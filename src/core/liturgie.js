// Le temps liturgique (calendrier romain, usages de France), calculé à partir de Pâques et de Noël.
import { cleJour } from './temps.js';

// Calcul grégorien de Pâques (algorithme anonyme de Meeus/Jones/Butcher).
export function paques(annee) {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const jour = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(annee, mois - 1, jour);
}

const jourDecale = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// En France, l'Épiphanie se fête le dimanche entre le 2 et le 8 janvier.
function epiphanie(annee) {
  const d = new Date(annee, 0, 2);
  return jourDecale(d, (7 - d.getDay()) % 7);
}
// Le Baptême du Seigneur : le dimanche suivant, ou le lundi si l'Épiphanie tombe le 7 ou le 8.
function bapteme(annee) {
  const e = epiphanie(annee);
  return e.getDate() >= 7 ? jourDecale(e, 1) : jourDecale(e, 7);
}
// Le 1er dimanche de l'Avent : le 4e dimanche avant Noël.
function avent(annee) {
  const noel = new Date(annee, 11, 25);
  const dimancheAvant = jourDecale(noel, -(noel.getDay() || 7));
  return jourDecale(dimancheAvant, -21);
}

const FETES_FIXES = { '01-01': 'Sainte Marie, Mère de Dieu', '08-15': 'Assomption', '10-28': 'Saint Simon et saint Jude', '11-01': 'Toussaint', '11-02': 'Défunts', '12-08': 'Immaculée Conception', '12-25': 'Noël', '03-19': 'Saint Joseph', '03-25': 'Annonciation' };
export const FETES_DES_SAINTS = FETES_FIXES;

const LIBELLES = { avent: "Temps de l'Avent", noel: 'Temps de Noël', ordinaire: 'Temps ordinaire', careme: 'Carême', semaine_sainte: 'Semaine sainte', paques: 'Temps pascal' };

export function tempsLiturgique(date) {
  const a = date.getFullYear();
  const jour = new Date(a, date.getMonth(), date.getDate());
  const c = cleJour(jour);
  const p = paques(a);
  const mobiles = {
    [cleJour(epiphanie(a))]: 'Épiphanie',
    [cleJour(bapteme(a))]: 'Baptême du Seigneur',
    [cleJour(jourDecale(p, -46))]: 'Mercredi des Cendres',
    [cleJour(jourDecale(p, -7))]: 'Rameaux',
    [cleJour(jourDecale(p, -3))]: 'Jeudi saint',
    [cleJour(jourDecale(p, -2))]: 'Vendredi saint',
    [cleJour(p)]: 'Pâques',
    [cleJour(jourDecale(p, 39))]: 'Ascension',
    [cleJour(jourDecale(p, 49))]: 'Pentecôte',
  };
  const debutAvent = avent(a);
  for (let n = 0; n < 4; n++) mobiles[cleJour(jourDecale(debutAvent, 7 * n))] = `${n + 1}${n ? 'e' : 'er'} dimanche de l'Avent`;

  let temps = 'ordinaire';
  if (jour <= bapteme(a)) temps = 'noel';
  else if (jour >= jourDecale(p, -46) && jour < jourDecale(p, -7)) temps = 'careme';
  else if (jour >= jourDecale(p, -7) && jour < p) temps = 'semaine_sainte';
  else if (jour >= p && jour <= jourDecale(p, 49)) temps = 'paques';
  else if (jour >= debutAvent && jour < new Date(a, 11, 25)) temps = 'avent';
  else if (jour >= new Date(a, 11, 25)) temps = 'noel';

  return { temps, libelle: LIBELLES[temps], fete: mobiles[c] ?? FETES_FIXES[c.slice(5)] ?? null };
}

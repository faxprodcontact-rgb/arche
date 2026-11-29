// Mois-iversaires, jours ronds et comptes à rebours.
import { ageDe, debutDuJour } from './temps.js';
import { FETES_DES_SAINTS } from './liturgie.js';

export function moisIversaire(naissance, date) {
  const { mois, jours } = ageDe(naissance, date);
  return mois > 0 && jours === 0 ? mois : null;
}

export function jourRond(naissance, date) {
  const { totalJours } = ageDe(naissance, date);
  return totalJours > 0 && totalJours % 100 === 0 ? totalJours : null;
}

const JOUR = 86400000;
const joursAvant = (cible, depuis) => Math.round((cible - new Date(depuis.getFullYear(), depuis.getMonth(), depuis.getDate())) / JOUR);
function prochaine(mois, jour, depuis) {
  const aujourdhui = new Date(depuis.getFullYear(), depuis.getMonth(), depuis.getDate());
  const d = new Date(depuis.getFullYear(), mois, jour);
  return d < aujourdhui ? new Date(depuis.getFullYear() + 1, mois, jour) : d;
}

export function comptesARebours(enfant, maintenant) {
  const naissance = debutDuJour(enfant.date_naissance);
  const liste = [];
  const noel = prochaine(11, 25, maintenant);
  const premierNoel = noel.getFullYear() === (naissance.getMonth() === 11 && naissance.getDate() > 25 ? naissance.getFullYear() + 1 : naissance.getFullYear());
  liste.push({ libelle: premierNoel ? 'Premier Noël' : 'Noël', date: noel });
  const anniv = prochaine(naissance.getMonth(), naissance.getDate(), maintenant);
  const ans = anniv.getFullYear() - naissance.getFullYear();
  if (ans > 0) liste.push({ libelle: ans === 1 ? 'Premier anniversaire' : `${ans} ans`, date: anniv });
  const prenom = (enfant.prenom ?? '').trim().toLowerCase();
  for (const [mmjj, nom] of Object.entries(FETES_DES_SAINTS)) {
    if (prenom && new RegExp(`\\bsaint ${prenom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(nom)) {
      const [m, j] = mmjj.split('-').map(Number);
      liste.push({ libelle: `Fête de saint ${enfant.prenom.trim()}`, date: prochaine(m - 1, j, maintenant) });
    }
  }
  return liste.map((x) => ({ ...x, jours: joursAvant(x.date, maintenant) })).sort((a, b) => a.jours - b.jours);
}

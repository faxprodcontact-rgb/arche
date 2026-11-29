// La réserve de lait tiré : des pots au frigo ou au congélateur, à utiliser dans l'ordre.
import { ajouterMoisDate } from './temps.js';

// Source vérifiée le 29/11/2026 sur https://1000-premiers-jours.fr/fr/recueillir-et-conserver-son-lait :
// « au réfrigérateur (+4°C) pendant 48 heures », « au congélateur (-18°C) pendant 4 mois »,
// « Le lait une fois décongelé doit être consommé dans les 24 h, après quoi on le jette.
//   On ne doit jamais le recongeler. »
export const DUREES_OFFICIELLES = {
  frigoHeures: 48,
  congelateurMois: 4,
  decongeleHeures: 24,
  source: {
    nom: '1000 premiers jours (ministère de la Santé)',
    url: 'https://1000-premiers-jours.fr/fr/recueillir-et-conserver-son-lait',
    consulte_le: '2026-11-29',
  },
};

const HEURE = 3600000;
const EN_RESERVE = ['frigo', 'congelateur', 'decongele'];

export function dateLimite(pot, durees) {
  if (!durees) return null;
  const d = pot.donnees;
  const tire = new Date(pot.debut);
  const limiteCongelateur = ajouterMoisDate(tire, durees.congelateurMois);
  if (d.statut === 'decongele') {
    const decongele = new Date(d.decongele_le);
    // Décongeler un pot déjà périmé ne le rend pas bon : il garde sa limite du congélateur.
    if (decongele > limiteCongelateur) return limiteCongelateur;
    return new Date(decongele.getTime() + durees.decongeleHeures * HEURE);
  }
  if (d.statut === 'congelateur') return limiteCongelateur;
  return new Date(tire.getTime() + durees.frigoHeures * HEURE);
}

export function etatPot(pot, maintenant, durees) {
  const limite = dateLimite(pot, durees);
  if (!limite) return 'inconnu';
  const reste = limite - maintenant;
  if (reste < 0) return 'perime';
  const seuil = pot.donnees.statut === 'congelateur' ? 7 * 24 * HEURE : 12 * HEURE;
  return reste < seuil ? 'bientot' : 'ok';
}

export const potsEnReserve = (evenements) =>
  evenements.filter((e) => e.type === 'pot_lait' && !e.supprime_le && EN_RESERVE.includes(e.donnees?.statut));

const RANG = { decongele: 0, frigo: 1, congelateur: 2 };

export function ordreUtilisation(pots, maintenant, durees) {
  const cle = (p) => {
    const perime = etatPot(p, maintenant, durees) === 'perime';
    const limite = dateLimite(p, durees)?.getTime() ?? new Date(p.debut).getTime();
    return [perime ? 3 : RANG[p.donnees.statut], limite];
  };
  return [...pots].sort((a, b) => {
    const [ra, la] = cle(a);
    const [rb, lb] = cle(b);
    return ra - rb || la - lb;
  });
}

export function potConseille(pots, maintenant, durees) {
  return ordreUtilisation(pots, maintenant, durees)
    .find((p) => p.donnees.statut !== 'congelateur' && etatPot(p, maintenant, durees) !== 'perime') ?? null;
}

export function totauxReserve(pots) {
  return pots.reduce((t, p) => {
    if (p.donnees.statut === 'congelateur') t.congelateurMl += p.donnees.ml;
    else if (p.donnees.statut === 'frigo' || p.donnees.statut === 'decongele') t.frigoMl += p.donnees.ml;
    return t;
  }, { frigoMl: 0, congelateurMl: 0 });
}

export const dureesEnVigueur = (reglages) => reglages?.durees_lait ?? DUREES_OFFICIELLES;

const pad = (n) => String(n).padStart(2, '0');
const heure = (d) => (d.getMinutes() ? `${d.getHours()} h ${pad(d.getMinutes())}` : `${d.getHours()} h`);
const memeJour = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function libelleLimite(limite, maintenant) {
  if (memeJour(limite, maintenant)) return `avant ${heure(limite)}`;
  const demain = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + 1);
  if (memeJour(limite, demain)) return `avant demain ${heure(limite)}`;
  return `avant le ${pad(limite.getDate())}/${pad(limite.getMonth() + 1)}`;
}

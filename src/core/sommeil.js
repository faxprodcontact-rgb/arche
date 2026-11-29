// Sieste ou nuit, et le chrono du dodo.
import { cleJour } from './temps.js';

const actif = (e) => !e.supprime_le;
const parDebutDecroissant = (a, b) => (a.debut < b.debut ? 1 : a.debut > b.debut ? -1 : 0);

export function estNuit(debut) {
  const h = debut.getHours();
  return h >= 19 || h < 6;
}

// Avant 6 h, on est encore dans la nuit de la veille.
export function soireeDe(debut) {
  if (debut.getHours() >= 6) return cleJour(debut);
  return cleJour(new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() - 1));
}

export function minutesSommeil(evt, maintenant = new Date()) {
  const fin = evt.fin ? new Date(evt.fin) : maintenant;
  return Math.max(0, Math.floor((fin - new Date(evt.debut)) / 60000));
}

export function sommeilEnCours(evenements) {
  return evenements.filter((e) => e.type === 'sommeil' && !e.fin && actif(e)).sort(parDebutDecroissant)[0] ?? null;
}

export function chronoSuspect(evt, maintenant) {
  return !evt.fin && maintenant - new Date(evt.debut) > 14 * 3600000;
}

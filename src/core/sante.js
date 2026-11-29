// Santé : aucun conseil médical, seulement des repères pour ne rien oublier.
import { cleJour } from './temps.js';

const actif = (e) => !e.supprime_le;
const JOUR = 86400000;

export const estFievre = (celsius) => celsius >= 38;

export function dernierMedicament(evenements, maintenant) {
  return evenements
    .filter((e) => actif(e) && e.type === 'medicament' && maintenant - new Date(e.debut) <= JOUR && new Date(e.debut) <= maintenant)
    .sort((a, b) => (a.debut < b.debut ? 1 : -1))[0] ?? null;
}

export function rendezVousAAfficher(evenements, maintenant) {
  const aujourdhui = cleJour(maintenant);
  const demain = cleJour(new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + 1));
  return evenements
    .filter((e) => actif(e) && e.type === 'rendez_vous' && [aujourdhui, demain].includes(cleJour(new Date(e.debut))))
    .sort((a, b) => (a.debut < b.debut ? -1 : 1));
}

export function nomsMedicaments(evenements) {
  const vus = new Map();
  for (const e of evenements) {
    if (e.type !== 'medicament' || !actif(e) || !e.donnees?.nom) continue;
    const nom = e.donnees.nom.trim();
    const cle = nom.toLowerCase();
    if (!vus.has(cle)) vus.set(cle, nom.charAt(0).toUpperCase() + nom.slice(1));
  }
  return [...vus.values()];
}

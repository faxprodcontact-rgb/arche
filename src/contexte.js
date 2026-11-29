// Le contexte partagé par tous les écrans.
import { createContext, useContext } from '../vendor/preact-htm.js';

export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

// Pour vérifier l'appli à une autre date : ?date=2026-12-14T20:00 (lu seulement ici).
export function dateForcee(search = globalThis.location?.search ?? '') {
  const valeur = new URLSearchParams(search).get('date');
  if (!valeur) return null;
  const d = new Date(valeur);
  return Number.isNaN(d.getTime()) ? null : d;
}

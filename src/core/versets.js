// Le verset du jour (Bible Crampon 1923, domaine public) et les prières du soir.
// Les textes sont recopiés depuis leurs sources publiées (voir le champ « source »), jamais de mémoire.
import { VERSETS, PRIERES } from './textes-sacres.js';

export { VERSETS, PRIERES };

const JOUR = 86400000;
const numeroDuJour = (date) => Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 0, 1)) / JOUR);
const modulo = (n, m) => ((n % m) + m) % m;

// Le même verset pour tout le monde, toute la journée ; un nouveau chaque jour.
export const versetDuJour = (date, liste = VERSETS) => liste[modulo(numeroDuJour(date), liste.length)];
export const prierePourLeSoir = (date) => PRIERES[modulo(numeroDuJour(date), PRIERES.length)];

// Quel écran ouvre une note pour la modifier, selon son type. Chaque partie ajoute le sien.
import { Biberon } from './biberon.js';
import { Tetee } from './tetee.js';
import { Dodo } from './dodo.js';
import { Couche } from './couche.js';
import { Tirage } from './tirage.js';
import { RepasSolide } from './repas-solide.js';
import { FormulaireSante } from './sante.js';
import { Mesure } from './croissance.js';
import { FormulairePremiereFois } from './premieres-fois.js';
import { FormulaireDent } from './dents.js';

export const FORMULAIRES = {
  biberon: Biberon,
  tetee: Tetee,
  sommeil: Dodo,
  couche: Couche,
  pot_lait: Tirage,
  repas: RepasSolide,
  temperature: FormulaireSante,
  medicament: FormulaireSante,
  vaccin: FormulaireSante,
  rendez_vous: FormulaireSante,
  note_sante: FormulaireSante,
  mesure: Mesure,
  premiere_fois: FormulairePremiereFois,
  dent: FormulaireDent,
};

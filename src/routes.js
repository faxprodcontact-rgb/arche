// La table des écrans. Chaque partie ajoute ses routes ici.
import { correspond } from './core/routage.js';
import { peutVoir, peutNoter } from './core/droits.js';
import { Accueil } from './ui/ecrans/accueil.js';
import { Bientot } from './ui/ecrans/bientot.js';
import { Biberon } from './ui/ecrans/biberon.js';
import { Tetee } from './ui/ecrans/tetee.js';
import { Lait } from './ui/ecrans/lait.js';
import { Dodo } from './ui/ecrans/dodo.js';
import { Couche } from './ui/ecrans/couche.js';
import { Plus } from './ui/ecrans/plus.js';
import { Note } from './ui/ecrans/note.js';
import { Tirage } from './ui/ecrans/tirage.js';
import { Reserve } from './ui/ecrans/reserve.js';
import { ReglagesLait } from './ui/ecrans/reglages-lait.js';
import { RepasSolide } from './ui/ecrans/repas-solide.js';
import { Aliments } from './ui/ecrans/aliments.js';
import { Sante, FormulaireSante } from './ui/ecrans/sante.js';
import { Croissance, Mesure } from './ui/ecrans/croissance.js';
import { PremieresFois, FormulairePremiereFois } from './ui/ecrans/premieres-fois.js';
import { Dents } from './ui/ecrans/dents.js';
import { Stats } from './ui/ecrans/stats.js';
import { Journal } from './ui/ecrans/journal.js';
import { Famille, Membre } from './ui/ecrans/famille.js';
import { Sauvegarde } from './ui/ecrans/sauvegarde.js';
import { Reglages, Consignes, BebeEtParents, ReserveAuxParents } from './ui/ecrans/reglages.js';
import { html } from '../vendor/preact-htm.js';

const voir = (section) => (membre) => peutVoir(membre, section);
const noter = (type) => (membre) => peutNoter(membre, type);
const TYPE_SANTE = { temperature: 'temperature', medicament: 'medicament', vaccin: 'vaccin', 'rendez-vous': 'rendez_vous', note: 'note_sante' };

// Les écrans de réglages sont réservés aux parents.
const parents = (Ecran) => (props) => html`<${ReserveAuxParents}><${Ecran} ...${props} /><//>`;

export const ROUTES = [
  { motif: '/', ecran: Accueil },
  { motif: '/lait', ecran: Lait, saisie: true, garde: noter('biberon') },
  { motif: '/biberon', ecran: Biberon, saisie: true, garde: noter('biberon') },
  { motif: '/tetee', ecran: Tetee, saisie: true, garde: noter('tetee') },
  { motif: '/dodo', ecran: Dodo, saisie: true, garde: noter('sommeil') },
  { motif: '/couche', ecran: Couche, saisie: true, garde: noter('couche') },
  { motif: '/plus', ecran: Plus },
  { motif: '/note/:id', ecran: Note, saisie: true },
  { motif: '/tirage', ecran: parents(Tirage), saisie: true },
  { motif: '/reserve', ecran: Reserve, garde: voir('repas') },
  { motif: '/reglages/lait', ecran: parents(ReglagesLait), saisie: true },
  { motif: '/repas', ecran: RepasSolide, saisie: true, garde: noter('repas') },
  { motif: '/aliments', ecran: Aliments, garde: voir('repas') },
  { motif: '/sante', ecran: Sante, garde: voir('sante') },
  { motif: '/sante/:type', ecran: FormulaireSante, saisie: true, garde: (m, p) => peutNoter(m, TYPE_SANTE[p.type] ?? 'note_sante') },
  { motif: '/croissance', ecran: Croissance, garde: voir('croissance') },
  { motif: '/croissance/mesure', ecran: Mesure, saisie: true, garde: noter('mesure') },
  { motif: '/premieres-fois', ecran: PremieresFois, garde: voir('premieres_fois') },
  { motif: '/premieres-fois/:cle', ecran: FormulairePremiereFois, saisie: true, garde: noter('premiere_fois') },
  { motif: '/dents', ecran: Dents, garde: voir('premieres_fois') },
  { motif: '/stats', ecran: Stats },
  { motif: '/journal', ecran: Journal },
  { motif: '/reglages', ecran: Reglages },
  { motif: '/reglages/consignes', ecran: Consignes, saisie: true },
  { motif: '/reglages/bebe', ecran: BebeEtParents, saisie: true },
  { motif: '/sauvegarde', ecran: Sauvegarde },
  { motif: '/famille', ecran: parents(Famille) },
  { motif: '/famille/:id', ecran: parents(Membre), saisie: true },
];

export function trouverRoute(chemin) {
  for (const r of ROUTES) {
    const params = correspond(r.motif, chemin);
    if (params) return { ...r, params };
  }
  return { motif: '*', ecran: Bientot, params: {} };
}

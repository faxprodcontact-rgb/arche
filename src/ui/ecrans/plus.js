import { html } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { peutNoter, peutGerer } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { Animal } from '../illustrations/animaux.js';

export const ENTREES_PLUS = [
  { route: '/repas', libelle: 'Repas solide', animal: 'ourson', section: 'repas', type: 'repas' },
  { route: '/tirage', libelle: 'Tirage de lait', animal: 'ecureuil', section: 'repas', parents: true },
  { route: '/sante/temperature', libelle: 'Température', animal: 'colombe', section: 'sante', type: 'temperature' },
  { route: '/sante/medicament', libelle: 'Médicament', animal: 'colombe', section: 'sante', type: 'medicament' },
  { route: '/croissance/mesure', libelle: 'Mesure', animal: 'girafe', section: 'croissance', type: 'mesure' },
  { route: '/premieres-fois', libelle: 'Première fois', animal: 'lion', section: 'premieres_fois', type: 'premiere_fois' },
  { route: '/sante/note', libelle: 'Autre note de santé', animal: 'colombe', section: 'sante', type: 'note_sante' },
];

export function Plus() {
  const { membre, naviguer } = useApp();
  const entrees = ENTREES_PLUS.filter((e) => (e.parents ? peutGerer(membre) : peutNoter(membre, e.type)));
  return html`<${EnteteEcran} titre="Noter autre chose" />
    <div class="liste-menu">
      ${entrees.map((e) => html`<button type="button" class=${`section-${e.section}`} onClick=${() => naviguer(e.route)}>
        <span class="puce-section"><${Animal} nom=${e.animal} taille=${40} /></span>${e.libelle}
      </button>`)}
    </div>`;
}

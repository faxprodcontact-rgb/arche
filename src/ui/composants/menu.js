import { html, useEffect } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { peutVoir, peutGerer } from '../../core/droits.js';
import { Animal } from '../illustrations/animaux.js';
import { Avatar } from './avatar.js';

export const ENTREES_MENU = [
  { route: '/journal', libelle: 'Journal', animal: 'hibou', section: 'stats' },
  { route: '/stats', libelle: 'Statistiques', animal: 'hibou', section: 'stats' },
  { route: '/reserve', libelle: 'Réserve de lait', animal: 'ecureuil', section: 'repas', voir: 'repas' },
  { route: '/aliments', libelle: 'Aliments goûtés', animal: 'ourson', section: 'repas', voir: 'repas' },
  { route: '/sante', libelle: 'Santé', animal: 'colombe', section: 'sante', voir: 'sante' },
  { route: '/croissance', libelle: 'Croissance', animal: 'girafe', section: 'croissance', voir: 'croissance' },
  { route: '/premieres-fois', libelle: 'Premières fois', animal: 'lion', section: 'premieres_fois', voir: 'premieres_fois' },
];

export function Menu({ onFermer }) {
  const { membre, naviguer } = useApp();
  useEffect(() => {
    const echap = (e) => e.key === 'Escape' && onFermer();
    addEventListener('keydown', echap);
    return () => removeEventListener('keydown', echap);
  }, []);
  const entrees = ENTREES_MENU.filter((e) => !e.voir || peutVoir(membre, e.voir));
  const aller = (route) => { onFermer(); naviguer(route); };
  return html`<div class="voile" onClick=${onFermer}></div>
  <div class="feuille" role="dialog" aria-modal="true" aria-label="Menu">
    <div class="feuille-poignee"></div>
    <div class="rangee" style="margin-bottom:16px">
      <${Avatar} membre=${membre} taille=${48} />
      <div><strong>${membre?.nom_affiche}</strong><p class="petit doux">${membre?.role === 'parent' ? 'Parent' : membre?.lien}</p></div>
    </div>
    <div class="liste-menu">
      ${entrees.map((e) => html`<button type="button" class=${`section-${e.section}`} onClick=${() => aller(e.route)}>
        <span class="puce-section"><${Animal} nom=${e.animal} taille=${40} /></span>${e.libelle}
      </button>`)}
      ${peutGerer(membre) ? html`<button type="button" onClick=${() => aller('/reglages')}>
        <span class="puce-section"><${Animal} nom="tortue" taille=${40} /></span>Réglages
      </button>` : null}
    </div>
  </div>`;
}

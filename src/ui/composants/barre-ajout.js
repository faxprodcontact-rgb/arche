import { html } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { peutNoter } from '../../core/droits.js';
import { Animal } from '../illustrations/animaux.js';
import { Arche } from '../illustrations/arche.js';

// Les grands boutons d'ajout, toujours en bas de l'écran.
export const BOUTONS_AJOUT = [
  { type: 'biberon', libelle: 'Lait', animal: 'ourson', route: '/lait' },
  { type: 'sommeil', libelle: 'Dodo', animal: 'agneau', route: '/dodo' },
  { type: 'couche', libelle: 'Couche', animal: 'canard', route: '/couche' },
];

export function BarreAjout({ dodoEnCours = false, surAccueil = false }) {
  const { membre, naviguer } = useApp();
  const boutons = BOUTONS_AJOUT.filter((b) => peutNoter(membre, b.type))
    .map((b) => (b.route === '/lait' && !peutNoter(membre, 'tetee') ? { ...b, libelle: 'Biberon' } : b));
  const plus = membre?.role === 'parent' || membre?.peut_noter;
  return html`<nav class="barre-ajout" aria-label="Navigation">
    <div class="barre-ajout-rangee" style=${`--n:${boutons.length + (plus ? 2 : 1)}`}>
      <button type="button" class="bouton-accueil" aria-current=${surAccueil ? 'page' : null} onClick=${() => naviguer('/')}>
        <span style="display:grid;place-items:center;height:34px"><${Arche} taille=${44} /></span>Accueil
      </button>
      ${boutons.map((b) => {
        const reveil = b.type === 'sommeil' && dodoEnCours;
        return html`<button type="button" onClick=${() => naviguer(b.route)}>
          <${Animal} nom=${b.animal} taille=${34} etat=${reveil ? 'dort' : 'eveille'} />
          ${reveil ? 'Réveil' : b.libelle}
        </button>`;
      })}
      ${plus ? html`<button type="button" onClick=${() => naviguer('/plus')}><span class="plus-rond" aria-hidden="true">+</span>Plus</button>` : null}
    </div>
  </nav>`;
}

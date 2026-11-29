import { html } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { peutNoter } from '../../core/droits.js';
import { Animal } from '../illustrations/animaux.js';

// Les grands boutons d'ajout, toujours en bas de l'écran.
export const BOUTONS_AJOUT = [
  { type: 'biberon', libelle: 'Biberon', animal: 'ourson', route: '/biberon' },
  { type: 'tetee', libelle: 'Tétée', animal: 'brebis', route: '/tetee' },
  { type: 'sommeil', libelle: 'Dodo', animal: 'agneau', route: '/dodo' },
  { type: 'couche', libelle: 'Couche', animal: 'canard', route: '/couche' },
];

export function BarreAjout({ dodoEnCours = false }) {
  const { membre, naviguer } = useApp();
  const boutons = BOUTONS_AJOUT.filter((b) => peutNoter(membre, b.type));
  const plus = membre?.role === 'parent' || membre?.peut_noter;
  if (!boutons.length && !plus) return null;
  return html`<nav class="barre-ajout" aria-label="Noter">
    <div class="barre-ajout-rangee" style=${`--n:${boutons.length + (plus ? 1 : 0)}`}>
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

import { html } from '../../../vendor/preact-htm.js';
import { EnteteEcran } from '../composants/entete.js';
import { Animal } from '../illustrations/animaux.js';

export function Bientot() {
  return html`<${EnteteEcran} titre="Bientôt" />
    <div class="vide"><${Animal} nom="tortue" taille=${96} /><p>Cette partie de l'arche est encore en construction.</p></div>`;
}

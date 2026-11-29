// Trois petits visages pour dire si le repas a plu.
import { html } from '../../../vendor/preact-htm.js';

const FOND = { aime: '#b2d0a0', bof: '#f0d58a', pas_aime: '#eba3a0' };
const BOUCHE = {
  aime: 'M13 22 q7 7 14 0',
  bof: 'M14 24 h12',
  pas_aime: 'M13 26 q7 -6 14 0',
};

export function Visage({ humeur = 'aime', taille = 40 }) {
  return html`<svg class="illu" viewBox="0 0 40 40" width=${taille} height=${taille} aria-hidden="true">
    <circle cx="20" cy="20" r="18" fill=${FOND[humeur]} />
    <circle cx="14" cy="16" r="2.4" fill="var(--encre)" /><circle cx="26" cy="16" r="2.4" fill="var(--encre)" />
    <path d=${BOUCHE[humeur]} fill="none" stroke="var(--encre)" stroke-width="2.4" stroke-linecap="round" />
  </svg>`;
}

import { html } from '../../../vendor/preact-htm.js';
import { Animal } from '../illustrations/animaux.js';

export function Avatar({ membre, taille = 40 }) {
  return html`<span style=${`display:inline-grid;place-items:center;width:${taille}px;height:${taille}px;border-radius:50%;background:var(--fond-creux)`}>
    <${Animal} nom=${membre?.animal ?? 'agneau'} taille=${taille * 0.86} />
  </span>`;
}

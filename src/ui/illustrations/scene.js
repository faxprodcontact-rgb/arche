// L'arche posée sur l'eau : les vagues passent devant le bas de la coque, la scène tangue doucement.
import { html } from '../../../vendor/preact-htm.js';
import { Arche } from './arche.js';
import { Vagues } from './decor.js';

export function ArcheSurLEau({ taille = 210, onArche = null }) {
  return html`<div class="scene-arche">
    <div class="tangue scene-bateau" style=${`width:${taille}px`}><${Arche} taille=${taille} onClick=${onArche} /></div>
    <${Vagues} />
  </div>`;
}

// Petites icônes au trait.
import { html } from '../../../vendor/preact-htm.js';

const trait = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };

export const Retour = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 L8 12 L15 19" ...${trait} /></svg>`;
export const Croix = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" ...${trait} /></svg>`;
export const Plus = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5 V19 M5 12 H19" ...${trait} /></svg>`;
export const Chevron = () => html`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5 L16 12 L9 19" ...${trait} /></svg>`;
export const Soleil = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" ...${trait} /><path d="M12 2.5 V4.5 M12 19.5 V21.5 M2.5 12 H4.5 M19.5 12 H21.5 M5.3 5.3 L6.7 6.7 M17.3 17.3 L18.7 18.7 M5.3 18.7 L6.7 17.3 M17.3 6.7 L18.7 5.3" ...${trait} /></svg>`;
export const LuneTrait = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 14.5 A7.5 7.5 0 1 1 9.5 5 A6 6 0 0 0 19 14.5 Z" ...${trait} /></svg>`;
export const Auto = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 A8 8 0 1 0 12 20 Z" fill="currentColor" /><circle cx="12" cy="12" r="8" ...${trait} /></svg>`;

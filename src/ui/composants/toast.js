import { html } from '../../../vendor/preact-htm.js';

// Un message discret après une note, avec « Annuler » et d'éventuelles actions.
export function Toast({ texte, annuler, actions = [], onFermer }) {
  return html`<div class="toast" role="status" aria-live="polite">
    <p>${texte}</p>
    ${actions.map((a) => html`<button type="button" onClick=${() => { onFermer(); a.faire(); }}>${a.libelle}</button>`)}
    ${annuler ? html`<button type="button" onClick=${() => { onFermer(); annuler(); }}>Annuler</button>` : null}
  </div>`;
}

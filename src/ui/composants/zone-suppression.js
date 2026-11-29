import { html, useState } from '../../../vendor/preact-htm.js';

// Supprimer en deux touches, pour éviter les fausses manœuvres.
export function ZoneSuppression({ onSupprimer }) {
  const [confirmer, setConfirmer] = useState(false);
  return confirmer
    ? html`<div class="rangee"><button type="button" class="bouton bouton-danger" onClick=${onSupprimer}>Oui, supprimer</button>
        <button type="button" class="bouton" onClick=${() => setConfirmer(false)}>Garder</button></div>`
    : html`<button type="button" class="bouton-lien" style="color:var(--sante-encre)" onClick=${() => setConfirmer(true)}>Supprimer cette note</button>`;
}

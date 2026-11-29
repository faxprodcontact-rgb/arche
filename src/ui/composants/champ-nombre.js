import { html } from '../../../vendor/preact-htm.js';

// Un champ pour les nombres : clavier numérique, virgule acceptée (lue plus tard avec lireNombre).
export function ChampNombre({ valeur, onChange, unite, etiquette, erreur = null, placeholder = '' }) {
  return html`<label class="champ">
    <span>${etiquette}</span>
    <span class="champ-nombre">
      <input type="text" inputmode="decimal" autocomplete="off" value=${valeur ?? ''} placeholder=${placeholder}
        onInput=${(e) => onChange(e.currentTarget.value)} aria-invalid=${erreur ? 'true' : 'false'} />
      ${unite ? html`<span class="unite">${unite}</span>` : null}
    </span>
    ${erreur ? html`<span class="erreur" role="alert">${erreur}</span>` : null}
  </label>`;
}

import { html } from '../../../vendor/preact-htm.js';

// Des boutons ronds à choix unique (ou multiple). options : [{ valeur, libelle }]
export function Pastilles({ options, valeur, onChange, etiquette, grandes = false, multiple = false }) {
  const choisi = (v) => (multiple ? (valeur ?? []).includes(v) : valeur === v);
  const basculer = (v) => {
    if (!multiple) return onChange(v);
    const liste = valeur ?? [];
    onChange(liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v]);
  };
  return html`<div class="champ">
    ${etiquette ? html`<span class="etiquette">${etiquette}</span>` : null}
    <div class=${`pastilles${grandes ? ' pastilles-grandes' : ''}`} role="group" aria-label=${etiquette}>
      ${options.map((o) => html`<button type="button" class="pastille" aria-pressed=${choisi(o.valeur) ? 'true' : 'false'}
        onClick=${() => basculer(o.valeur)}>${o.icone ?? null}${o.libelle}</button>`)}
    </div>
  </div>`;
}

import { html } from '../../../vendor/preact-htm.js';

const L = 340;
const H = 170;

// Des barres simples, couleur de la partie, valeur au-dessus. Aucun seuil, aucun rouge.
export function Histogramme({ barres, couleur = 'var(--stats-encre)', format = (v) => String(v), titre }) {
  const max = Math.max(1, ...barres.map((b) => b.valeur));
  const largeur = (L - 10) / barres.length;
  return html`<svg viewBox=${`0 0 ${L} ${H}`} role="img" aria-label=${`${titre} : ${barres.map((b) => `${b.libelle} ${format(b.valeur)}`).join(', ')}`} style="width:100%;height:auto">
    ${barres.map((b, i) => {
      const h = Math.round((b.valeur / max) * (H - 54));
      const x = 5 + i * largeur + largeur * 0.18;
      const w = largeur * 0.64;
      return html`<g>
        ${b.valeur ? html`<text x=${x + w / 2} y=${H - 24 - h - 6} text-anchor="middle" font-size="13" font-weight="600" fill="var(--texte-doux)">${format(b.valeur)}</text>` : null}
        <rect x=${x} y=${H - 24 - Math.max(h, 2)} width=${w} height=${Math.max(h, 2)} rx="6" fill=${b.valeur ? couleur : 'var(--trait)'} opacity=${b.actif === false ? 0.45 : 1} />
        <text x=${x + w / 2} y=${H - 6} text-anchor="middle" font-size="12" fill="var(--texte-doux)">${b.libelle}</text>
      </g>`;
    })}
  </svg>`;
}

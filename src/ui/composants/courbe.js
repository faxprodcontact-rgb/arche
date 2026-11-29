import { html } from '../../../vendor/preact-htm.js';
import { echelle, bornesAgreables } from '../../core/graphe.js';
import { formatNombre } from '../../core/nombres.js';

const pad = (n) => String(n).padStart(2, '0');
const jourMois = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
const L = 340;
const H = 190;
const M = { g: 44, d: 14, h: 14, b: 28 };

// La courbe de l'enfant seul, sans courbe de référence.
export function Courbe({ points, unite, couleur = 'var(--croissance-encre)', pas = 1, decimales = 1 }) {
  if (!points.length) return null;
  const tries = [...points].sort((a, b) => a.date - b.date);
  const [ymin, ymax] = bornesAgreables(tries.map((p) => p.valeur), pas);
  const x = echelle([tries[0].date.getTime(), tries.at(-1).date.getTime()], [M.g, L - M.d]);
  const y = echelle([ymin, ymax], [H - M.b, M.h]);
  const chemin = tries.map((p, i) => `${i ? 'L' : 'M'}${x(p.date.getTime()).toFixed(1)} ${y(p.valeur).toFixed(1)}`).join(' ');
  const pasAffiches = Math.round((ymax - ymin) / pas);
  const graduations = pasAffiches <= 5
    ? Array.from({ length: pasAffiches + 1 }, (_, i) => Number((ymin + i * pas).toFixed(6)))
    : [ymin, ymax];
  return html`<svg viewBox=${`0 0 ${L} ${H}`} role="img" aria-label=${`Courbe en ${unite}, de ${formatNombre(tries[0].valeur, decimales)} à ${formatNombre(tries.at(-1).valeur, decimales)}`}
      style="width:100%;height:auto;overflow:visible">
    ${graduations.map((g) => html`<g>
      <line x1=${M.g} x2=${L - M.d} y1=${y(g)} y2=${y(g)} stroke="var(--trait)" stroke-width="1" stroke-dasharray="4 4" />
      <text x=${M.g - 8} y=${y(g) + 4} text-anchor="end" font-size="12" fill="var(--texte-doux)">${formatNombre(g, decimales)}</text>
    </g>`)}
    <text x=${M.g} y=${H - 6} font-size="12" fill="var(--texte-doux)">${jourMois(tries[0].date)}</text>
    ${tries.length > 1 ? html`<text x=${L - M.d} y=${H - 6} text-anchor="end" font-size="12" fill="var(--texte-doux)">${jourMois(tries.at(-1).date)}</text>` : null}
    <path d=${chemin} fill="none" stroke=${couleur} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    ${tries.map((p) => html`<circle cx=${x(p.date.getTime())} cy=${y(p.valeur)} r="5" fill="var(--fond-carte)" stroke=${couleur} stroke-width="3" />`)}
  </svg>`;
}

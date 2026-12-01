import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { cleJour, formatDuree } from '../../core/temps.js';
import { formatNombre } from '../../core/nombres.js';
import { peutVoir, evenementsVisibles } from '../../core/droits.js';
import { courbesJour } from '../../core/journee.js';

const L = 340;
const H = 214;
const M = { g: 38, d: 38, h: 22, b: 30 };
const LARG = L - M.g - M.d;
const HAUT = H - M.h - M.b;
const COULEURS = { lait: 'var(--ciel-fonce)', solides: 'var(--repas-encre)', siestes: 'var(--sommeil-encre)', tetees: 'var(--premieres-encre)', maintenant: '#d33f3f' };

const x = (minute) => M.g + (Math.max(0, Math.min(1440, minute)) / 1440) * LARG;
const plafond = (v, pas, min) => Math.max(min, Math.ceil(v / pas) * pas);
const pad = (n) => String(n).padStart(2, '0');

// Petit symbole de l'aliment principal d'un repas.
function Symbole({ famille, cx, cy }) {
  const t = `translate(${cx} ${cy})`;
  switch (famille) {
    case 'legumes': return html`<g transform=${t}><path d="M-3 -3 L3 -3 L0 6 Z" fill="#e8873a" /><path d="M-2 -3 l-2 -3 M0 -3 v-4 M2 -3 l2 -3" stroke="#6e9a4a" stroke-width="1.4" stroke-linecap="round" /></g>`;
    case 'fruits': return html`<g transform=${t}><circle r="4.5" fill="#d9534f" /><path d="M0 -4 q2 -3 4 -3" stroke="#6e9a4a" stroke-width="1.4" fill="none" stroke-linecap="round" /></g>`;
    case 'feculents': return html`<g transform=${t}><ellipse rx="3" ry="5" fill="#d8b46a" /><path d="M0 -4 v8" stroke="#b08a3c" stroke-width="1" /></g>`;
    case 'proteines': return html`<g transform=${t}><ellipse cx="-1" rx="5" ry="3" fill="#9fb7c7" /><path d="M3 0 l4 -3 v6 Z" fill="#9fb7c7" /></g>`;
    case 'oeufs': return html`<g transform=${t}><ellipse rx="3.6" ry="4.8" fill="#f7efe0" stroke="#c9b28c" stroke-width="1" /></g>`;
    case 'laitages': return html`<g transform=${t}><rect x="-4" y="-3" width="8" height="7" rx="1.5" fill="#f2f2f2" stroke="#b8c4cf" stroke-width="1" /><rect x="-4.5" y="-5" width="9" height="2.5" rx="1" fill="#8fb7d9" /></g>`;
    default: return html`<g transform=${t}><circle r="3.5" fill="var(--croissance-encre)" /></g>`;
  }
}

// Escalier cumulatif : à plat entre deux biberons, une marche à chaque biberon, jusqu'à maintenant.
function escalier(points, y, finMinute) {
  let d = `M${x(0)} ${y(0)}`;
  let dernier = 0;
  for (const p of points) {
    d += ` H${x(p.minute)} V${y(p.cumul)}`;
    dernier = p.cumul;
  }
  return `${d} H${x(finMinute)} V${y(dernier)}`;
}

// Les courbes cachées par le parent sur ce téléphone (simple confort, gardé dans le navigateur).
const CLE_AFFICHAGE = 'arche:graphe-cache';
const lireCachees = () => { try { return new Set(JSON.parse(globalThis.localStorage.getItem(CLE_AFFICHAGE) ?? '[]')); } catch { return new Set(); } };
const garderCachees = (cachees) => { try { globalThis.localStorage.setItem(CLE_AFFICHAGE, JSON.stringify([...cachees])); } catch { /* sans importance */ } };

// La journée en un seul graphique : lait et solides cumulés, siestes, et un trait rouge à l'heure qu'il est.
export function GrapheJournee() {
  const { store, membre, maintenant } = useApp();
  const cle = cleJour(maintenant);
  const [cachees, setCachees] = useState(lireCachees);
  const basculer = (serie) => {
    const suivantes = new Set(cachees);
    if (suivantes.has(serie)) suivantes.delete(serie); else suivantes.add(serie);
    garderCachees(suivantes);
    setCachees(suivantes);
  };
  const evenements = evenementsVisibles(membre, store.evenements());
  const c = courbesJour(evenements, cle, maintenant);
  const voirRepas = peutVoir(membre, 'repas');
  const voirSommeil = peutVoir(membre, 'sommeil');
  if (!voirRepas && !voirSommeil) return null;
  const montre = { lait: voirRepas && !cachees.has('lait'), solides: voirRepas && !cachees.has('solides'), siestes: voirSommeil && !cachees.has('siestes'), tetees: voirRepas && !cachees.has('tetees') };

  const minuteMaintenant = maintenant.getHours() * 60 + maintenant.getMinutes();
  const totalMl = c.lait.at(-1)?.cumul ?? 0;
  const totalG = c.solides.at(-1)?.cumul ?? 0;
  const maxMl = plafond(totalMl, 200, 400);
  const maxG = plafond(totalG, 50, 100);
  const yMl = (v) => M.h + HAUT - (v / maxMl) * HAUT;
  const yG = (v) => M.h + HAUT - (v / maxG) * HAUT;
  const hSieste = (min) => Math.min(1, min / 180) * HAUT * 0.55;
  const totalSieste = c.siestes.reduce((s, p) => s + p.duree, 0);
  const fin = Math.min(1440, minuteMaintenant);

  return html`<section class="graphe-journee encadre" aria-label="La journée d'aujourd'hui">
    <div class="rangee-espacee"><h2 class="titre-section">Aujourd'hui</h2><span class="petit doux">de 0 h à 24 h</span></div>
    <svg viewBox=${`0 0 ${L} ${H}`} role="img" aria-label=${`Lait ${totalMl} ml, solides ${totalG} g, siestes ${formatDuree(new Date(0), new Date(totalSieste * 60000))}`}>
      <rect x=${x(fin)} y=${M.h} width=${x(1440) - x(fin)} height=${HAUT} fill="var(--fond-creux)" opacity="0.6" />
      ${[0, 0.5, 1].map((f) => html`<line x1=${M.g} x2=${L - M.d} y1=${M.h + HAUT * (1 - f)} y2=${M.h + HAUT * (1 - f)} stroke="var(--trait)" stroke-dasharray=${f ? '3 4' : null} />`)}
      ${montre.lait ? html`<g font-size="11" fill="var(--texte-doux)">
        <text x=${M.g - 6} y=${yMl(maxMl) + 4} text-anchor="end">${maxMl}</text>
        <text x=${M.g - 6} y=${yMl(maxMl / 2) + 4} text-anchor="end">${maxMl / 2}</text>
        <text x=${M.g - 6} y=${M.h - 8} text-anchor="end" fill=${COULEURS.lait} font-weight="600">ml</text>
      </g>` : null}
      ${montre.solides ? html`<g font-size="11" fill="var(--texte-doux)">
        <text x=${L - M.d + 6} y=${yG(maxG) + 4}>${maxG}</text>
        <text x=${L - M.d + 6} y=${yG(maxG / 2) + 4}>${maxG / 2}</text>
        <text x=${L - M.d + 6} y=${M.h - 8} fill=${COULEURS.solides} font-weight="600">g</text>
      </g>` : null}
      ${[0, 6, 12, 18, 24].map((h) => html`<text x=${x(h * 60)} y=${H - 10} font-size="11" text-anchor="middle" fill="var(--texte-doux)">${h} h</text>`)}

      ${montre.siestes ? c.siestes.map((s) => html`<g>
        <rect x=${x(s.minute) - 4} y=${M.h + HAUT - hSieste(s.duree)} width="8" height=${hSieste(s.duree)} rx="4" fill=${COULEURS.siestes} opacity="0.85" />
        <text x=${x(s.minute)} y=${M.h + HAUT - hSieste(s.duree) - 5} font-size="10" text-anchor="middle" fill=${COULEURS.siestes} font-weight="600"
          stroke="var(--fond-carte)" stroke-width="3" paint-order="stroke">${formatDuree(new Date(0), new Date(s.duree * 60000))}</text>
      </g>`) : null}

      ${montre.tetees ? c.tetees.map((t) => html`<path d=${`M${x(t.minute)} ${M.h + HAUT - 1} l-4 -7 h8 Z`} fill=${COULEURS.tetees} opacity="0.8" />`) : null}
      ${montre.solides ? html`<g>
        <path d=${escalier(c.solides, yG, fin)} fill="none" stroke=${COULEURS.solides} stroke-width="2.5" stroke-linejoin="round" />
        ${c.solides.map((p) => html`<g><circle cx=${x(p.minute)} cy=${yG(p.cumul)} r="3.5" fill="var(--fond-carte)" stroke=${COULEURS.solides} stroke-width="2" />
          <${Symbole} famille=${p.famille} cx=${x(p.minute)} cy=${yG(p.cumul) - 11} /></g>`)}
      </g>` : null}
      ${montre.lait ? html`<g>
        <path d=${escalier(c.lait, yMl, fin)} fill="none" stroke=${COULEURS.lait} stroke-width="3" stroke-linejoin="round" />
        ${c.lait.map((p) => html`<circle cx=${x(p.minute)} cy=${yMl(p.cumul)} r="4" fill="var(--fond-carte)" stroke=${COULEURS.lait} stroke-width="2.5" />`)}
      </g>` : null}

      <line x1=${x(minuteMaintenant)} x2=${x(minuteMaintenant)} y1=${M.h - 4} y2=${M.h + HAUT} stroke=${COULEURS.maintenant} stroke-width="2" />
      <circle cx=${x(minuteMaintenant)} cy=${M.h - 4} r="3.5" fill=${COULEURS.maintenant} />
      <text x=${Math.min(L - 30, Math.max(30, x(minuteMaintenant)))} y=${M.h - 10} font-size="11" text-anchor="middle" fill=${COULEURS.maintenant} font-weight="600">${pad(maintenant.getHours())}:${pad(maintenant.getMinutes())}</text>
    </svg>
    <div class="legende-journee" role="group" aria-label="Courbes affichées">
      ${[
        voirRepas && ['lait', `Lait ${totalMl} ml`],
        voirRepas && ['solides', `Solides ${formatNombre(totalG)} g`],
        voirSommeil && ['siestes', `Siestes ${totalSieste ? formatDuree(new Date(0), new Date(totalSieste * 60000)) : '0'}`],
        voirRepas && ['tetees', `${c.tetees.length} tétée${c.tetees.length > 1 ? 's' : ''}`],
      ].filter(Boolean).map(([serie, texte]) => html`<button type="button" class="legende-bouton" aria-pressed=${montre[serie] ? 'true' : 'false'}
        aria-label=${`${montre[serie] ? 'Cacher' : 'Afficher'} : ${texte}`} onClick=${() => basculer(serie)}>
        <i style=${`background:${COULEURS[serie]}`}></i>${texte}</button>`)}
    </div>
    <p class="petit doux">Touchez une courbe ci-dessus pour la cacher ou l'afficher.</p>
  </section>`;
}

// Le décor : vagues, colombe en vol, arc-en-ciel, étoiles, lune, et la bouche aux 20 dents de lait.
import { html } from '../../../vendor/preact-htm.js';

function cheminVague(largeur, periode, amplitude, base) {
  let d = `M0 ${base}`;
  for (let x = 0; x < largeur; x += periode) {
    d += ` q${periode / 4} ${-amplitude} ${periode / 2} 0 t${periode / 2} 0`;
  }
  return `${d} V40 H0 Z`;
}

export function Vagues() {
  return html`<div class="vagues" aria-hidden="true">
    <svg class="vagues-piste" viewBox="0 0 800 40" preserveAspectRatio="none">
      <path d=${cheminVague(800, 50, 5, 16)} fill="var(--ciel)" />
      <path d=${cheminVague(800, 80, 6, 24)} fill="var(--ciel-fonce)" opacity="0.35" />
    </svg>
  </div>`;
}

export function Colombe({ vol = true, taille = 56 }) {
  return html`<svg class="illu" viewBox="0 0 64 40" width=${taille} height=${(taille * 40) / 64} aria-hidden="true">
    <path d="M6 22 l-6 -4 l2 8 z" fill="var(--plume-blanche)" stroke="var(--laine-ombre)" stroke-width="1" stroke-linejoin="round" />
    <ellipse cx="24" cy="24" rx="17" ry="8" fill="var(--plume-blanche)" stroke="var(--laine-ombre)" stroke-width="1" />
    <circle cx="42" cy="18" r="6.5" fill="var(--plume-blanche)" stroke="var(--laine-ombre)" stroke-width="1" />
    <circle cx="44" cy="16.5" r="1.4" fill="var(--encre)" />
    <path d="M48 18 l6 1.5 l-6 2 z" fill="var(--bec)" />
    <path d="M52 21 q6 4 11 2" fill="none" stroke="var(--olive)" stroke-width="1.6" stroke-linecap="round" />
    <ellipse cx="58" cy="24" rx="3.5" ry="1.6" transform="rotate(20 58 24)" fill="var(--olive)" />
    <ellipse cx="62" cy="21" rx="3" ry="1.4" transform="rotate(-25 62 21)" fill="var(--olive)" />
    <path class=${vol ? 'aile' : null} d="M18 21 Q24 0 36 4 Q32 14 30 22 Z" fill="var(--plume-blanche)" stroke="var(--laine-ombre)" stroke-width="1" stroke-linejoin="round" />
  </svg>`;
}

// Couleurs fixes (le filtre .illu les atténue la nuit) : les jetons de nuit des parties sont trop sombres pour un arc-en-ciel.
export const COULEURS_ARC = ['#eba3a0', '#f1b48a', '#f0d58a', '#b2d0a0', '#a8cde0', '#aab3e3', '#d2b6dc'];

export function ArcEnCiel({ taille = 200, anime = false }) {
  return html`<svg class="illu" viewBox="0 0 200 104" width=${taille} height=${(taille * 104) / 200} aria-hidden="true">
    ${COULEURS_ARC.map((c, i) => {
      const r = 92 - i * 7;
      return html`<path d=${`M${100 - r} 100 A${r} ${r} 0 0 1 ${100 + r} 100`} fill="none" stroke=${c} stroke-width="7.5"
        stroke-linecap="round" pathLength="1" stroke-dasharray="1"
        style=${anime ? `animation: arc 2.4s ease-out ${i * 0.06}s both` : null} />`;
    })}
  </svg>`;
}

const POSITIONS_ETOILES = [[18, 30, 1], [60, 14, 0.7], [110, 40, 0.9], [150, 18, 0.6], [200, 34, 1.1], [250, 12, 0.8],
  [300, 44, 0.7], [340, 20, 1], [380, 38, 0.6], [36, 70, 0.6], [180, 66, 0.7], [270, 72, 0.8], [360, 80, 0.6], [90, 88, 0.5]];

export function Etoiles() {
  return html`<svg class="etoiles" viewBox="0 0 400 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${POSITIONS_ETOILES.map(([x, y, t], i) => html`<path class="scintille" style=${`animation-delay:${(i * 0.37) % 3}s`}
      transform=${`translate(${x} ${y}) scale(${t})`} d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill="var(--lune)" />`)}
  </svg>`;
}

export function Lune({ taille = 28 }) {
  return html`<svg viewBox="0 0 40 40" width=${taille} height=${taille} aria-hidden="true">
    <path d="M26 4 A17 17 0 1 0 36 30 A13 13 0 1 1 26 4 Z" fill="var(--lune)" />
  </svg>`;
}

// Clés des dents : `${machoire}-${cote}-${n}`, n = 1 incisive centrale … 5 deuxième molaire.
// Le côté est celui de l'enfant : sa droite apparaît à gauche de l'écran, comme quand on le regarde.
export function clesDents() {
  const cles = [];
  for (const machoire of ['haut', 'bas']) {
    for (const cote of ['droite', 'gauche']) for (let n = 1; n <= 5; n++) cles.push(`${machoire}-${cote}-${n}`);
  }
  return cles;
}

function positionDent(cle) {
  const [machoire, cote, n] = cle.split('-');
  const rang = Number(n); // 1 au centre, 5 au fond
  const sens = cote === 'droite' ? -1 : 1; // droite de l'enfant = gauche de l'écran
  const angle = (sens * (rang - 0.5) * 16 * Math.PI) / 180;
  const cx = 110 + Math.sin(angle) * 78;
  const cy = machoire === 'haut' ? 96 - Math.cos(angle) * 62 : 134 + Math.cos(angle) * 62;
  const rotation = (machoire === 'haut' ? 1 : -1) * ((angle * 180) / Math.PI);
  const largeur = rang >= 4 ? 19 : rang === 3 ? 13 : 14;
  return { cx, cy, rotation, largeur, hauteur: rang >= 4 ? 17 : 20 };
}

export function Bouche({ presentes = new Set(), libelles = {}, onDent }) {
  const toucher = (cle) => onDent?.(cle);
  return html`<svg class="bouche" viewBox="0 0 220 230" role="group" aria-label="Les 20 dents de lait">
    <path d="M28 96 A82 66 0 0 1 192 96" fill="none" stroke="var(--gencive)" stroke-width="30" stroke-linecap="round" />
    <path d="M28 134 A82 66 0 0 0 192 134" fill="none" stroke="var(--gencive)" stroke-width="30" stroke-linecap="round" />
    <text x="110" y="112" text-anchor="middle" font-size="11" fill="var(--texte-doux)">en haut</text>
    <text x="110" y="126" text-anchor="middle" font-size="11" fill="var(--texte-doux)">en bas</text>
    ${clesDents().map((cle) => {
      const p = positionDent(cle);
      const presente = presentes.has(cle);
      return html`<g role="button" tabindex="0" aria-pressed=${presente ? 'true' : 'false'} aria-label=${libelles[cle] ?? cle}
          class="dent" transform=${`translate(${p.cx} ${p.cy}) rotate(${p.rotation})`}
          onClick=${() => toucher(cle)}
          onKeyDown=${(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toucher(cle); } }}>
        <rect x="-14" y="-14" width="28" height="28" fill="transparent" />
        <rect x=${-p.largeur / 2} y=${-p.hauteur / 2} width=${p.largeur} height=${p.hauteur} rx="5.5"
          fill=${presente ? '#fffdf7' : 'var(--fond-creux)'} stroke=${presente ? 'var(--encre)' : 'var(--trait)'}
          stroke-width=${presente ? 1.6 : 1.4} stroke-dasharray=${presente ? null : '3 2.5'} />
      </g>`;
    })}
  </svg>`;
}

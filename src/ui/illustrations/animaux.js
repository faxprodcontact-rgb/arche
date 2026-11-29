// Les animaux de l'arche, en papier découpé : des aplats ronds, des traits d'encre pour le visage.
import { html } from '../../../vendor/preact-htm.js';
import { COULEURS_ARC } from './decor.js';

export const ANIMAUX = ['lion', 'lionne', 'agneau', 'brebis', 'ourson', 'girafe', 'elephant', 'colombe', 'canard', 'hibou', 'ecureuil', 'lapin', 'renard', 'tortue'];

export const NOMS_ANIMAUX = {
  lion: 'Lion', lionne: 'Lionne', agneau: 'Agneau', brebis: 'Brebis', ourson: 'Ourson', girafe: 'Girafe',
  elephant: 'Éléphant', colombe: 'Colombe', canard: 'Canard', hibou: 'Hibou', ecureuil: 'Écureuil',
  lapin: 'Lapin', renard: 'Renard', tortue: 'Tortue',
};

export const ANIMAL_DE_SECTION = {
  repas: 'ourson', reserve: 'ecureuil', sommeil: 'agneau', couches: 'canard', sante: 'colombe',
  croissance: 'girafe', premieres_fois: 'lion', stats: 'hibou',
};

const E = 'var(--encre)';
const T = 2.4;

function Yeux({ etat, x1 = 38, x2 = 62, y = 52, r = 4 }) {
  if (etat === 'dort') {
    return html`<path d=${`M${x1 - 5} ${y} q5 4.5 10 0 M${x2 - 5} ${y} q5 4.5 10 0`} fill="none" stroke=${E} stroke-width=${T} stroke-linecap="round" />`;
  }
  if (etat === 'fete') {
    return html`<path d=${`M${x1 - 5} ${y + 1.5} q5 -6 10 0 M${x2 - 5} ${y + 1.5} q5 -6 10 0`} fill="none" stroke=${E} stroke-width=${T} stroke-linecap="round" />`;
  }
  return html`<g>
    <circle cx=${x1} cy=${y} r=${r} fill=${E} /><circle cx=${x2} cy=${y} r=${r} fill=${E} />
    <circle cx=${x1 + r * 0.35} cy=${y - r * 0.4} r=${r * 0.32} fill="#fff" />
    <circle cx=${x2 + r * 0.35} cy=${y - r * 0.4} r=${r * 0.32} fill="#fff" />
  </g>`;
}

function Joues({ x1 = 29, x2 = 71, y = 62, r = 5 }) {
  return html`<g fill="var(--joues)" opacity="0.6"><circle cx=${x1} cy=${y} r=${r} /><circle cx=${x2} cy=${y} r=${r} /></g>`;
}

function Sourire({ etat, x = 50, y = 67 }) {
  if (etat === 'fete') return html`<path d=${`M${x - 6} ${y - 1} q6 9 12 0 z`} fill=${E} stroke=${E} stroke-width="1.5" stroke-linejoin="round" />`;
  if (etat === 'dort') return html`<ellipse cx=${x} cy=${y + 1} rx="2.2" ry="1.8" fill=${E} />`;
  return html`<path d=${`M${x - 5} ${y} q5 4.5 10 0`} fill="none" stroke=${E} stroke-width=${T} stroke-linecap="round" />`;
}

// Chaque espèce : ce qui est derrière la tête, la tête, les détails devant, et où placer le visage.
const ESPECES = {
  lion: {
    derriere: html`<g fill="var(--criniere)">
      ${Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return html`<circle cx=${50 + Math.cos(a) * 31} cy=${53 + Math.sin(a) * 31} r="12" />`;
      })}
      <circle cx="50" cy="53" r="32" />
    </g>
    <circle cx="30" cy="32" r="8" fill="var(--pelage-dore)" /><circle cx="70" cy="32" r="8" fill="var(--pelage-dore)" />`,
    tete: html`<circle cx="50" cy="55" r="26" fill="var(--pelage-dore)" />`,
    devant: html`<ellipse cx="50" cy="65" rx="11" ry="8" fill="var(--creme)" />
      <path d="M45.5 60 h9 l-4.5 4.5 z" fill="var(--brun-nez)" stroke="var(--brun-nez)" stroke-width="2" stroke-linejoin="round" />`,
    yeux: { y: 51 }, sourire: { y: 68 }, joues: { x1: 32, x2: 68, y: 63, r: 4 },
  },
  lionne: {
    derriere: html`<circle cx="29" cy="31" r="9" fill="var(--pelage-dore)" /><circle cx="71" cy="31" r="9" fill="var(--pelage-dore)" />
      <circle cx="29" cy="31" r="4.5" fill="var(--criniere)" /><circle cx="71" cy="31" r="4.5" fill="var(--criniere)" />`,
    tete: html`<ellipse cx="50" cy="56" rx="29" ry="27" fill="var(--pelage-dore)" />`,
    devant: html`<ellipse cx="50" cy="66" rx="12" ry="8.5" fill="var(--creme)" />
      <path d="M45.5 61 h9 l-4.5 4.5 z" fill="var(--brun-nez)" stroke="var(--brun-nez)" stroke-width="2" stroke-linejoin="round" />`,
    yeux: { y: 52 }, sourire: { y: 69 }, joues: { x1: 31, x2: 69, y: 63, r: 4.5 },
  },
  agneau: {
    derriere: html`<ellipse cx="22" cy="52" rx="11" ry="6" transform="rotate(-18 22 52)" fill="var(--museau-agneau)" />
      <ellipse cx="78" cy="52" rx="11" ry="6" transform="rotate(18 78 52)" fill="var(--museau-agneau)" />
      <ellipse cx="22" cy="52" rx="6" ry="3" transform="rotate(-18 22 52)" fill="var(--rose)" />
      <ellipse cx="78" cy="52" rx="6" ry="3" transform="rotate(18 78 52)" fill="var(--rose)" />`,
    tete: html`<ellipse cx="50" cy="59" rx="22" ry="24" fill="var(--museau-agneau)" />`,
    devant: html`<g fill="var(--pelage-laine)" stroke="var(--laine-ombre)" stroke-width="1.2">
        <circle cx="34" cy="37" r="10" /><circle cx="66" cy="37" r="10" /><circle cx="43" cy="30" r="11" /><circle cx="57" cy="30" r="11" /><circle cx="50" cy="38" r="10" />
      </g>
      <ellipse cx="50" cy="65" rx="3.2" ry="2.2" fill="var(--brun-nez)" />`,
    yeux: { y: 54, r: 3.6 }, sourire: { y: 70 }, joues: { x1: 35, x2: 65, y: 64, r: 4 },
  },
  brebis: {
    derriere: html`<g fill="var(--pelage-laine)" stroke="var(--laine-ombre)" stroke-width="1.2">
        ${Array.from({ length: 11 }, (_, i) => {
          const a = (i / 11) * Math.PI * 2;
          return html`<circle cx=${50 + Math.cos(a) * 30} cy=${55 + Math.sin(a) * 30} r="12" />`;
        })}
      </g>
      <ellipse cx="17" cy="56" rx="10" ry="5.5" transform="rotate(-20 17 56)" fill="var(--museau-brebis)" />
      <ellipse cx="83" cy="56" rx="10" ry="5.5" transform="rotate(20 83 56)" fill="var(--museau-brebis)" />`,
    tete: html`<ellipse cx="50" cy="59" rx="21" ry="23" fill="var(--museau-brebis)" />`,
    devant: html`<g fill="var(--pelage-laine)" stroke="var(--laine-ombre)" stroke-width="1.2">
        <circle cx="42" cy="36" r="9" /><circle cx="58" cy="36" r="9" /><circle cx="50" cy="32" r="9" />
      </g>
      <g transform="translate(70 26)">
        ${[0, 72, 144, 216, 288].map((a) => html`<circle cx=${Math.cos((a * Math.PI) / 180) * 4.5} cy=${Math.sin((a * Math.PI) / 180) * 4.5} r="3.5" fill="var(--rose)" />`)}
        <circle r="2.6" fill="var(--or)" />
      </g>
      <ellipse cx="50" cy="65" rx="3.2" ry="2.2" fill="var(--brun-nez)" />`,
    yeux: { y: 54, r: 3.6 }, sourire: { y: 70 }, joues: { x1: 36, x2: 64, y: 64, r: 4 },
  },
  ourson: {
    derriere: html`<circle cx="27" cy="30" r="12" fill="var(--pelage-brun)" /><circle cx="73" cy="30" r="12" fill="var(--pelage-brun)" />
      <circle cx="27" cy="30" r="6" fill="var(--museau)" /><circle cx="73" cy="30" r="6" fill="var(--museau)" />`,
    tete: html`<circle cx="50" cy="56" r="30" fill="var(--pelage-brun)" />`,
    devant: html`<ellipse cx="50" cy="67" rx="13" ry="10" fill="var(--museau)" />
      <ellipse cx="50" cy="62.5" rx="5" ry="3.5" fill="var(--brun-nez)" />`,
    yeux: { y: 50 }, sourire: { y: 70 }, joues: { x1: 29, x2: 71, y: 62 },
  },
  girafe: {
    derriere: html`<path d="M41 32 L38 13 M59 32 L62 13" stroke="var(--pelage-girafe)" stroke-width="5" stroke-linecap="round" />
      <circle cx="38" cy="12" r="5" fill="var(--taches)" /><circle cx="62" cy="12" r="5" fill="var(--taches)" />
      <ellipse cx="22" cy="40" rx="11" ry="5" transform="rotate(-25 22 40)" fill="var(--pelage-girafe)" />
      <ellipse cx="78" cy="40" rx="11" ry="5" transform="rotate(25 78 40)" fill="var(--pelage-girafe)" />`,
    tete: html`<ellipse cx="50" cy="56" rx="24" ry="30" fill="var(--pelage-girafe)" />`,
    devant: html`<g fill="var(--taches)"><circle cx="37" cy="37" r="4" /><circle cx="62" cy="35" r="3" /><circle cx="67" cy="47" r="3.5" /><circle cx="33" cy="49" r="2.5" /></g>
      <ellipse cx="50" cy="74" rx="16" ry="10" fill="var(--museau-girafe)" />
      <circle cx="45" cy="72" r="1.6" fill="var(--brun-nez)" /><circle cx="55" cy="72" r="1.6" fill="var(--brun-nez)" />`,
    yeux: { y: 52, r: 3.8 }, sourire: { y: 77 }, joues: { x1: 33, x2: 67, y: 63, r: 4 },
  },
  elephant: {
    derriere: html`<circle cx="20" cy="52" r="20" fill="var(--pelage-gris)" /><circle cx="80" cy="52" r="20" fill="var(--pelage-gris)" />
      <circle cx="21" cy="53" r="12" fill="var(--oreille-elephant)" /><circle cx="79" cy="53" r="12" fill="var(--oreille-elephant)" />`,
    tete: html`<circle cx="50" cy="50" r="26" fill="var(--pelage-gris)" />`,
    devant: html`<path d="M50 58 q-2 20 8 26 q6 3 9 -3" fill="none" stroke="var(--pelage-gris)" stroke-width="11" stroke-linecap="round" />
      <path d="M50 64 q-1 6 1 10" fill="none" stroke="var(--gris-clair)" stroke-width="2" stroke-linecap="round" />`,
    yeux: { y: 47, r: 3.6 }, sourire: null, joues: { x1: 33, x2: 67, y: 57, r: 4 },
  },
  colombe: {
    derriere: html`<g fill="var(--plume-blanche)" stroke="var(--laine-ombre)" stroke-width="1.2">
      <ellipse cx="44" cy="25" rx="4" ry="8" transform="rotate(-20 44 25)" /><ellipse cx="50" cy="22" rx="4" ry="9" /><ellipse cx="56" cy="25" rx="4" ry="8" transform="rotate(20 56 25)" />
    </g>`,
    tete: html`<circle cx="50" cy="52" r="28" fill="var(--plume-blanche)" stroke="var(--laine-ombre)" stroke-width="1.4" />`,
    devant: html`<path d="M56 62 q12 5 22 -2" fill="none" stroke="var(--olive)" stroke-width="2" stroke-linecap="round" />
      <ellipse cx="66" cy="64" rx="5" ry="2.4" transform="rotate(20 66 64)" fill="var(--olive)" />
      <ellipse cx="74" cy="57" rx="5" ry="2.4" transform="rotate(-30 74 57)" fill="var(--olive)" />
      <path d="M43 59 l7 -3 l7 3 l-7 7 z" fill="var(--bec)" stroke="var(--bec)" stroke-width="1.5" stroke-linejoin="round" />`,
    yeux: { y: 48, r: 3.8 }, sourire: null, joues: { x1: 31, x2: 69, y: 58, r: 4.5 },
  },
  canard: {
    derriere: html`<path d="M47 27 q-4 -10 3 -12 M52 27 q2 -9 8 -8" fill="none" stroke="var(--plume-jaune)" stroke-width="4" stroke-linecap="round" />`,
    tete: html`<circle cx="50" cy="53" r="28" fill="var(--plume-jaune)" />`,
    devant: html`<ellipse cx="50" cy="65" rx="14" ry="6.5" fill="var(--bec)" />
      <path d="M38 65 h24" stroke="var(--brun-nez)" stroke-width="1.4" stroke-linecap="round" opacity="0.5" />`,
    yeux: { y: 49 }, sourire: null, joues: { x1: 28, x2: 72, y: 59, r: 4.5 },
  },
  hibou: {
    derriere: html`<path d="M24 36 L28 14 L41 30 Z M76 36 L72 14 L59 30 Z" fill="var(--plume-hibou)" stroke="var(--plume-hibou)" stroke-width="3" stroke-linejoin="round" />`,
    tete: html`<ellipse cx="50" cy="55" rx="30" ry="29" fill="var(--plume-hibou)" />`,
    devant: html`<circle cx="38" cy="50" r="12" fill="var(--disque)" /><circle cx="62" cy="50" r="12" fill="var(--disque)" />
      <path d="M46 60 l4 7 l4 -7 z" fill="var(--bec)" stroke="var(--bec)" stroke-width="1.5" stroke-linejoin="round" />
      <path d="M38 74 q4 3 8 0 M54 74 q4 3 8 0" fill="none" stroke="var(--disque)" stroke-width="1.6" stroke-linecap="round" opacity="0.7" />`,
    yeux: { y: 50, r: 5 }, sourire: null, joues: null,
  },
  ecureuil: {
    derriere: html`<path d="M66 86 C 98 82, 100 38, 80 28 C 95 46, 86 68, 64 70 Z" fill="var(--queue-rousse)" />
      <path d="M26 38 L28 16 L42 30 Z M70 38 L68 16 L54 30 Z" fill="var(--pelage-roux)" stroke="var(--pelage-roux)" stroke-width="3" stroke-linejoin="round" />
      <path d="M28 16 l-2 -5 M68 16 l2 -5" stroke="var(--pelage-roux)" stroke-width="2.5" stroke-linecap="round" />`,
    tete: html`<circle cx="48" cy="56" r="26" fill="var(--pelage-roux)" />`,
    devant: html`<ellipse cx="48" cy="66" rx="13" ry="9" fill="var(--creme)" />
      <ellipse cx="48" cy="62" rx="3.2" ry="2.2" fill="var(--brun-nez)" />`,
    yeux: { x1: 37, x2: 59, y: 52, r: 3.8 }, sourire: { x: 48, y: 68 }, joues: { x1: 30, x2: 66, y: 62, r: 4 },
  },
  lapin: {
    derriere: html`<ellipse cx="38" cy="22" rx="7" ry="21" transform="rotate(-8 38 22)" fill="var(--pelage-lapin)" />
      <ellipse cx="62" cy="22" rx="7" ry="21" transform="rotate(8 62 22)" fill="var(--pelage-lapin)" />
      <ellipse cx="38" cy="24" rx="3.5" ry="15" transform="rotate(-8 38 24)" fill="var(--rose)" />
      <ellipse cx="62" cy="24" rx="3.5" ry="15" transform="rotate(8 62 24)" fill="var(--rose)" />`,
    tete: html`<circle cx="50" cy="60" r="26" fill="var(--pelage-lapin)" />`,
    devant: html`<path d="M47 64 h6 l-3 3 z" fill="var(--rose)" stroke="var(--rose)" stroke-width="2" stroke-linejoin="round" />
      <path d="M40 67 l-12 -2 M40 70 l-11 2 M60 67 l12 -2 M60 70 l11 2" stroke=${E} stroke-width="1.1" stroke-linecap="round" opacity="0.45" />`,
    yeux: { y: 56, r: 3.8 }, sourire: { y: 71 }, joues: { x1: 33, x2: 67, y: 66, r: 4 },
  },
  renard: {
    derriere: html`<path d="M22 42 L28 12 L46 30 Z M78 42 L72 12 L54 30 Z" fill="var(--pelage-roux)" stroke="var(--pelage-roux)" stroke-width="3" stroke-linejoin="round" />
      <path d="M27 34 L29 19 L38 28 Z M73 34 L71 19 L62 28 Z" fill="var(--brun-nez)" />`,
    tete: html`<path d="M17 44 Q50 22 83 44 Q79 72 50 86 Q21 72 17 44 Z" fill="var(--pelage-roux)" />`,
    devant: html`<path d="M25 56 Q50 66 75 56 Q66 78 50 86 Q34 78 25 56 Z" fill="var(--creme)" />
      <circle cx="50" cy="80" r="3.6" fill=${E} />`,
    yeux: { y: 50, r: 3.8 }, sourire: null, joues: null,
  },
  tortue: {
    derriere: html`<path d="M12 94 Q12 56 50 56 Q88 56 88 94 Z" fill="var(--carapace)" />
      <path d="M50 62 l9 6 v10 l-9 6 l-9 -6 v-10 z M24 82 l8 -5 l8 5 M60 82 l8 -5 l8 5" fill="none" stroke="var(--carapace-clair)" stroke-width="2.4" stroke-linejoin="round" />`,
    tete: html`<circle cx="50" cy="42" r="22" fill="var(--peau-tortue)" />`,
    devant: null,
    yeux: { x1: 42, x2: 58, y: 40, r: 3.4 }, sourire: { y: 50 }, joues: { x1: 35, x2: 65, y: 47, r: 3.5 },
  },
};

function Confettis() {
  const couleurs = COULEURS_ARC;
  const points = [[10, 18], [88, 14], [6, 70], [94, 64], [20, 92], [82, 92], [50, 4]];
  return html`<g>${points.map(([x, y], i) => html`<rect x=${x} y=${y} width="5" height="5" rx="1.2" fill=${couleurs[i % couleurs.length]} transform=${`rotate(${i * 37} ${x + 2.5} ${y + 2.5})`} />`)}</g>`;
}

function Zzz() {
  return html`<g font-family="var(--police-titre)" font-weight="700" fill="var(--sommeil-encre)">
    <text x="80" y="24" font-size="13" class="zzz">z</text><text x="88" y="12" font-size="10" class="zzz deux">z</text>
  </g>`;
}

export function Animal({ nom, taille = 48, etat = 'eveille', titre = null }) {
  const e = ESPECES[nom] ?? ESPECES.agneau;
  const visage = html`<g>
    ${e.tete}${e.devant}
    ${e.joues ? html`<${Joues} ...${e.joues} />` : null}
    <${Yeux} etat=${etat} ...${e.yeux} />
    ${e.sourire ? html`<${Sourire} etat=${etat} ...${e.sourire} />` : null}
  </g>`;
  return html`<svg class="illu" viewBox="-6 -6 112 112" width=${taille} height=${taille}
      role=${titre ? 'img' : null} aria-label=${titre} aria-hidden=${titre ? null : 'true'}>
    <g class=${etat === 'dort' ? 'respire' : null}>${e.derriere}${visage}</g>
    ${etat === 'dort' ? html`<${Zzz} />` : null}
    ${etat === 'fete' ? html`<${Confettis} />` : null}
  </svg>`;
}

export const ANIMAL_DU_TYPE = {
  biberon: 'ourson', tetee: 'brebis', repas: 'ourson', pot_lait: 'ecureuil',
  sommeil: 'agneau', couche: 'canard',
  temperature: 'colombe', medicament: 'colombe', vaccin: 'colombe', rendez_vous: 'colombe', note_sante: 'colombe',
  mesure: 'girafe', premiere_fois: 'lion', dent: 'lion',
};

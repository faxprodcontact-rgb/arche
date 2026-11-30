// Le bébé en papier découpé. Il grandit avec l'âge : nouveau-né emmailloté, petit bébé qui lève les bras,
// bébé assis, puis tout-petit debout. Quand il rit, il ferme les yeux et montre ses vraies dents.
import { html } from '../../../vendor/preact-htm.js';

const E = 'var(--encre)';
const CREME = '#fffaf1';

// Assombrit (f > 0) ou éclaircit (f < 0) une couleur #rrggbb.
function nuance(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((v) => Math.round(f >= 0 ? v * (1 - f) : v + (255 - v) * -f));
  return `#${c.map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
}

const STADES = {
  'nouveau-ne': { tete: [100, 92, 44] },
  petit: { tete: [100, 86, 44] },
  assis: { tete: [100, 82, 46] },
  debout: { tete: [100, 68, 40] },
};

// Une petite étoile brodée sur le pyjama.
const Etoile = ({ x, y, t = 6, couleur }) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? t * 0.45 : t;
    return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');
  return html`<polygon points=${pts} fill=${couleur} stroke=${couleur} stroke-width="1.2" stroke-linejoin="round" />`;
};

// Une main ronde avec un petit pouce.
const Main = ({ x, y, r = 10, P, pouce = 1 }) => html`<g>
  <circle cx=${x} cy=${y} r=${r} fill=${P} />
  <circle cx=${x + pouce * r * 0.78} cy=${y - r * 0.35} r=${r * 0.38} fill=${P} />
</g>`;

// Un pied avec trois petits orteils.
const Pied = ({ x, y, P, Pf, sens = -1 }) => html`<g>
  <ellipse cx=${x} cy=${y} rx="10" ry="11" fill=${P} />
  ${[-4, 0, 4].map((d) => html`<circle cx=${x + sens * 6} cy=${y + d} r="2.1" fill=${Pf} opacity="0.55" />`)}
</g>`;

function Corps({ stade, T, P }) {
  const Tf = nuance(T, 0.16);
  const Tc = nuance(T, -0.45);
  const Pf = nuance(P, 0.12);
  if (stade === 'nouveau-ne') {
    return html`<g>
      <path d="M54 202 Q42 140 100 126 Q158 140 146 202 Z" fill=${T} />
      ${[[72, 160], [96, 152], [122, 158], [64, 184], [90, 178], [116, 182], [138, 188], [104, 196], [78, 198]]
        .map(([x, y]) => html`<circle cx=${x} cy=${y} r="2.6" fill=${Tc} opacity="0.8" />`)}
      <path d="M60 168 Q100 148 140 170" fill="none" stroke=${Tf} stroke-width="5" stroke-linecap="round" />
      <path d="M68 192 Q100 176 134 194" fill="none" stroke=${Tf} stroke-width="5" stroke-linecap="round" />
      <path d="M72 134 Q100 156 128 134 Q120 128 100 128 Q80 128 72 134 Z" fill=${CREME} />
      <${Main} x=${84} y=${140} r=${7} P=${P} pouce=${1} /><${Main} x=${116} y=${140} r=${7} P=${P} pouce=${-1} />
    </g>`;
  }
  if (stade === 'petit') {
    return html`<g>
      <ellipse cx="76" cy="196" rx="20" ry="10" fill=${T} /><ellipse cx="124" cy="196" rx="20" ry="10" fill=${T} />
      <${Pied} x=${58} y=${195} P=${P} Pf=${Pf} sens=${-1} /><${Pied} x=${142} y=${195} P=${P} Pf=${Pf} sens=${1} />
      <path d="M62 198 Q56 140 100 130 Q144 140 138 198 Z" fill=${T} />
      <path d="M70 146 L54 124" stroke=${T} stroke-width="17" stroke-linecap="round" />
      <path d="M130 146 L146 124" stroke=${T} stroke-width="17" stroke-linecap="round" />
      <path d="M50 128 l9 -6 M150 128 l-9 -6" stroke=${Tc} stroke-width="5" stroke-linecap="round" />
      <${Main} x=${51} y=${117} P=${P} pouce=${1} /><${Main} x=${149} y=${117} P=${P} pouce=${-1} />
      <ellipse cx="100" cy="131" rx="16" ry="6" fill=${CREME} />
      <${Etoile} x=${100} y=${160} couleur=${Tc} />
      <circle cx="100" cy="178" r="2" fill=${Tc} /><circle cx="100" cy="188" r="2" fill=${Tc} />
    </g>`;
  }
  if (stade === 'assis') {
    return html`<g>
      <ellipse cx="78" cy="190" rx="25" ry="13" fill=${T} /><ellipse cx="122" cy="190" rx="25" ry="13" fill=${T} />
      <path d="M62 184 q-4 6 0 12 M138 184 q4 6 0 12" stroke=${Tc} stroke-width="4" stroke-linecap="round" fill="none" />
      <${Pied} x=${56} y=${192} P=${P} Pf=${Pf} sens=${-1} /><${Pied} x=${144} y=${192} P=${P} Pf=${Pf} sens=${1} />
      <path d="M60 190 Q54 136 100 127 Q146 136 140 190 Z" fill=${T} />
      <path d="M76 160 Q100 168 124 160" fill="none" stroke=${Tf} stroke-width="3" stroke-linecap="round" opacity="0.6" />
      <${Etoile} x=${112} y=${146} couleur=${Tc} />
      <circle cx="100" cy="140" r="2" fill=${Tc} /><circle cx="100" cy="150" r="2" fill=${Tc} />
      <path d="M68 146 L63 170" stroke=${Tf} stroke-width="18" stroke-linecap="round" />
      <path d="M132 146 L137 170" stroke=${Tf} stroke-width="18" stroke-linecap="round" />
      <path d="M57 170 h12 M131 170 h12" stroke=${Tc} stroke-width="5" stroke-linecap="round" />
      <${Main} x=${63} y=${178} P=${P} pouce=${1} /><${Main} x=${137} y=${178} P=${P} pouce=${-1} />
      <ellipse cx="100" cy="128" rx="17" ry="6" fill=${CREME} />
    </g>`;
  }
  return html`<g>
    <rect x="78" y="150" width="19" height="42" rx="9" fill=${T} /><rect x="103" y="150" width="19" height="42" rx="9" fill=${T} />
    <ellipse cx="86" cy="194" rx="14" ry="7" fill=${Tf} /><ellipse cx="114" cy="194" rx="14" ry="7" fill=${Tf} />
    <path d="M78 190 h16 M106 190 h16" stroke=${Tc} stroke-width="3" stroke-linecap="round" />
    <circle cx="90" cy="190" r="1.8" fill=${CREME} /><circle cx="118" cy="190" r="1.8" fill=${CREME} />
    <path d="M68 160 Q64 112 100 104 Q136 112 132 160 Z" fill=${T} />
    <${Etoile} x=${110} y=${126} couleur=${Tc} />
    <circle cx="100" cy="122" r="1.8" fill=${Tc} /><circle cx="100" cy="132" r="1.8" fill=${Tc} /><circle cx="100" cy="142" r="1.8" fill=${Tc} />
    <path d="M73 120 L62 148" stroke=${Tf} stroke-width="15" stroke-linecap="round" />
    <path d="M127 120 L138 148" stroke=${Tf} stroke-width="15" stroke-linecap="round" />
    <path d="M57 148 h11 M132 148 h11" stroke=${Tc} stroke-width="4" stroke-linecap="round" />
    <${Main} x=${61} y=${155} r=${8.5} P=${P} pouce=${1} /><${Main} x=${139} y=${155} r=${8.5} P=${P} pouce=${-1} />
    <ellipse cx="100" cy="106" rx="15" ry="5" fill=${CREME} />
  </g>`;
}

function Cheveux({ stade, hx, hy, r, C }) {
  const Cc = nuance(C, -0.3);
  const boucle = html`<path d=${`M${hx - 2} ${hy - r + 1} q-5 -13 8 -15 q-3 7 3 11`} fill="none" stroke=${C} stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />`;
  if (stade === 'nouveau-ne') return boucle;
  if (stade === 'petit') {
    return html`<g>${boucle}
      <path d=${`M${hx - 20} ${hy - r + 9} q4 -9 11 -6 M${hx + 12} ${hy - r + 6} q6 -6 11 -1`} fill="none" stroke=${C} stroke-width="4" stroke-linecap="round" /></g>`;
  }
  // Une calotte douce, avec une frange ondulée haut sur le front (un bébé n'a pas encore beaucoup de cheveux).
  const k = (fx, fy) => `${(hx + fx * r).toFixed(1)} ${(hy + fy * r).toFixed(1)}`;
  const calotte = `M${k(-0.86, -0.3)} C${k(-0.92, -1.05)} ${k(-0.3, -1.2)} ${k(0, -1.08)} C${k(0.35, -1.2)} ${k(0.94, -1.02)} ${k(0.86, -0.3)}`
    + ` Q${k(0.72, -0.62)} ${k(0.44, -0.58)} Q${k(0.3, -0.8)} ${k(0.12, -0.66)} Q${k(-0.05, -0.88)} ${k(-0.22, -0.68)}`
    + ` Q${k(-0.46, -0.82)} ${k(-0.6, -0.6)} Q${k(-0.8, -0.56)} ${k(-0.86, -0.3)} Z`;
  const reflet = html`<path d=${`M${k(-0.5, -0.9)} Q${k(-0.2, -1.06)} ${k(0.1, -0.98)}`} fill="none" stroke=${Cc} stroke-width="3" stroke-linecap="round" opacity="0.7" />`;
  if (stade === 'assis') return html`<g><path d=${calotte} fill=${C} />${reflet}${boucle}</g>`;
  const meche = (s) => `M${k(s * 0.84, -0.42)} Q${k(s * 1.02, -0.1)} ${k(s * 0.9, 0.12)} Q${k(s * 0.82, -0.12)} ${k(s * 0.74, -0.28)} Z`;
  return html`<g><path d=${calotte} fill=${C} /><path d=${meche(-1)} fill=${C} /><path d=${meche(1)} fill=${C} />${reflet}${boucle}</g>`;
}

function Sourcils({ hx, y, r, C, stade }) {
  if (stade === 'nouveau-ne') return null;
  const dx = r * 0.38;
  return html`<path d=${`M${hx - dx - 6} ${y} q6 -4 12 0 M${hx + dx - 6} ${y} q6 -4 12 0`} fill="none" stroke=${C} stroke-width="2.2" stroke-linecap="round" opacity="0.55" />`;
}

function Yeux({ hx, y, r, Y, etat }) {
  const dx = r * 0.38;
  if (etat === 'rit') {
    return html`<path d=${`M${hx - dx - 6} ${y + 2} q6 -7 12 0 M${hx + dx - 6} ${y + 2} q6 -7 12 0`} fill="none" stroke=${E} stroke-width="2.8" stroke-linecap="round" />`;
  }
  if (etat === 'dort') {
    return html`<g fill="none" stroke=${E} stroke-linecap="round">
      <path d=${`M${hx - dx - 6} ${y} q6 5 12 0 M${hx + dx - 6} ${y} q6 5 12 0`} stroke-width="2.6" />
      <path d=${`M${hx - dx - 5} ${y + 3} l-2 3 M${hx - dx} ${y + 4.5} v3 M${hx + dx + 5} ${y + 3} l2 3 M${hx + dx} ${y + 4.5} v3`} stroke-width="1.4" opacity="0.6" />
    </g>`;
  }
  return html`<g class="cligne">
    ${[-1, 1].map((s) => html`<g>
      <ellipse cx=${hx + s * dx} cy=${y} rx="6" ry="7" fill=${Y} />
      <circle cx=${hx + s * dx} cy=${y + 0.5} r="3.4" fill=${E} />
      <circle cx=${hx + s * dx + 1.8} cy=${y - 2.2} r="1.8" fill="#fff" />
      <circle cx=${hx + s * dx - 2} cy=${y + 2.6} r="0.9" fill="#fff" opacity="0.8" />
    </g>`)}
  </g>`;
}

function Bouche({ hx, y, rit, dents, P }) {
  if (!rit) {
    return html`<g>
      <path d=${`M${hx - 8} ${y} q8 7 16 0`} fill="none" stroke=${E} stroke-width="2.4" stroke-linecap="round" />
      <path d=${`M${hx - 3} ${y + 6} q3 2 6 0`} fill="none" stroke=${nuance(P, 0.2)} stroke-width="1.8" stroke-linecap="round" />
    </g>`;
  }
  const rangee = (n, yy) => Array.from({ length: n }, (_, i) => html`<rect x=${hx - (n * 5) / 2 + i * 5 + 0.5} y=${yy} width="4" height="4.5" rx="1.2" fill="#fffdf7" />`);
  return html`<g>
    <path d=${`M${hx - 13} ${y - 3} Q${hx} ${y + 22} ${hx + 13} ${y - 3} Z`} fill="#8c3b3b" stroke=${E} stroke-width="2" stroke-linejoin="round" />
    <ellipse cx=${hx} cy=${y + 8} rx="6" ry="3.6" fill="#f08f8f" />
    ${rangee(dents.haut, y - 2.5)}
    ${rangee(dents.bas, y + 6.5)}
  </g>`;
}

export function Bebe({ stade = 'assis', apparence, rit = false, dents = { haut: 0, bas: 0 }, onTete = null, nom = '' }) {
  const { peau: P, cheveux: C, yeux: Y, tenue: T } = apparence;
  const [hx, hy, r] = STADES[stade].tete;
  const Pf = nuance(P, 0.12);
  const etatYeux = rit ? 'rit' : stade === 'nouveau-ne' ? 'dort' : 'ouvert';
  return html`<svg class="bebe illu" viewBox="0 0 200 210" aria-hidden=${onTete ? null : 'true'}>
    <ellipse cx="100" cy="203" rx="56" ry="6" fill="var(--encre)" opacity="0.08" />
    <g class=${rit ? 'bebe-rit' : 'bebe-respire'}>
      <${Corps} stade=${stade} T=${T} P=${P} />
      <circle cx=${hx - r * 0.97} cy=${hy + 4} r="9.5" fill=${P} /><circle cx=${hx + r * 0.97} cy=${hy + 4} r="9.5" fill=${P} />
      <circle cx=${hx - r * 0.97} cy=${hy + 4} r="4.5" fill=${Pf} /><circle cx=${hx + r * 0.97} cy=${hy + 4} r="4.5" fill=${Pf} />
      <circle cx=${hx} cy=${hy} r=${r} fill=${P} />
      <ellipse cx=${hx - r * 0.42} cy=${hy - r * 0.42} rx=${r * 0.28} ry=${r * 0.16} transform=${`rotate(-30 ${hx - r * 0.42} ${hy - r * 0.42})`} fill="#fff" opacity="0.22" />
      <${Cheveux} stade=${stade} hx=${hx} hy=${hy} r=${r} C=${C} />
      <g fill="var(--joues)" opacity=${rit ? 0.85 : 0.5}>
        <circle cx=${hx - r * 0.58} cy=${hy + r * 0.36} r=${r * 0.19} /><circle cx=${hx + r * 0.58} cy=${hy + r * 0.36} r=${r * 0.19} />
      </g>
      <${Sourcils} hx=${hx} y=${hy - r * 0.16} r=${r} C=${C} stade=${stade} />
      <${Yeux} hx=${hx} y=${hy + r * 0.08} r=${r} Y=${Y} etat=${etatYeux} />
      <ellipse cx=${hx} cy=${hy + r * 0.3} rx="3.4" ry="2.3" fill=${Pf} />
      <circle cx=${hx - 1} cy=${hy + r * 0.3 - 0.8} r="0.9" fill="#fff" opacity="0.6" />
      <${Bouche} hx=${hx} y=${hy + r * 0.5} rit=${rit} dents=${dents} P=${P} />
    </g>
    ${onTete ? html`<circle cx=${hx} cy=${hy} r=${r + 8} fill="transparent" style="cursor:pointer" role="button" tabindex="0"
      aria-label=${`Faire rire ${nom}`} onClick=${onTete}
      onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTete(); } }} />` : null}
  </svg>`;
}

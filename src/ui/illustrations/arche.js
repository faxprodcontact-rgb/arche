// L'arche : une coque de bois, une cabane, une girafe qui passe la tête par le toit, une colombe posée.
import { html } from '../../../vendor/preact-htm.js';

export function Arche({ taille = 120, onClick = null }) {
  return html`<svg class="illu" viewBox="0 0 200 128" width=${taille} height=${(taille * 128) / 200}
      aria-hidden="true" onClick=${onClick}>
    <!-- girafe -->
    <rect x="127" y="14" width="11" height="40" rx="5" fill="var(--pelage-girafe)" />
    <circle cx="131" cy="26" r="2.4" fill="var(--taches)" /><circle cx="134" cy="38" r="2.2" fill="var(--taches)" />
    <ellipse cx="139" cy="14" rx="10" ry="7.5" fill="var(--pelage-girafe)" />
    <path d="M133 8 l-1 -6 M139 7 l1 -6" stroke="var(--pelage-girafe)" stroke-width="2.6" stroke-linecap="round" />
    <circle cx="132" cy="2" r="2.4" fill="var(--taches)" /><circle cx="140" cy="1" r="2.4" fill="var(--taches)" />
    <circle cx="141" cy="12" r="1.7" fill="var(--encre)" />
    <ellipse cx="147" cy="16" rx="4" ry="3" fill="var(--museau-girafe)" />

    <!-- cabane -->
    <rect x="60" y="42" width="88" height="34" rx="4" fill="var(--bois-clair)" />
    <path d="M52 46 L104 22 L156 46 Z" fill="var(--bois-fonce)" stroke="var(--bois-fonce)" stroke-width="4" stroke-linejoin="round" />
    <circle cx="84" cy="59" r="7" fill="var(--ciel)" /><circle cx="124" cy="59" r="7" fill="var(--ciel)" />
    <circle cx="82" cy="59" r="1.6" fill="var(--encre)" /><circle cx="86.5" cy="59" r="1.6" fill="var(--encre)" />
    <path d="M82 62.5 q2.3 2 4.6 0" fill="none" stroke="var(--encre)" stroke-width="1.3" stroke-linecap="round" />

    <!-- colombe posée sur le toit -->
    <ellipse cx="96" cy="21" rx="8" ry="5" fill="var(--plume-blanche)" stroke="var(--laine-ombre)" stroke-width="1" />
    <circle cx="90" cy="17" r="4" fill="var(--plume-blanche)" stroke="var(--laine-ombre)" stroke-width="1" />
    <path d="M86.5 17 l-3 1 l3 1.2 z" fill="var(--bec)" />
    <path d="M85 20 q-5 3 -9 2" stroke="var(--olive)" stroke-width="1.6" fill="none" stroke-linecap="round" />
    <ellipse cx="79" cy="22" rx="3" ry="1.5" fill="var(--olive)" />

    <!-- coque -->
    <path d="M8 72 H192 Q184 112 150 120 H50 Q16 112 8 72 Z" fill="var(--bois)" />
    <path d="M14 86 H186 M24 101 H176" stroke="var(--bois-fonce)" stroke-width="2" opacity="0.35" stroke-linecap="round" />
    <path d="M8 72 H192" stroke="var(--bois-fonce)" stroke-width="5" stroke-linecap="round" />
    <circle cx="48" cy="93" r="2.2" fill="var(--bois-fonce)" opacity="0.5" />
    <circle cx="100" cy="93" r="2.2" fill="var(--bois-fonce)" opacity="0.5" />
    <circle cx="152" cy="93" r="2.2" fill="var(--bois-fonce)" opacity="0.5" />
  </svg>`;
}

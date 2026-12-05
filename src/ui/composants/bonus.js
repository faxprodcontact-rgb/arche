import { html } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { versetDuJour, prierePourLeSoir } from '../../core/versets.js';
import { moisIversaire, jourRond, comptesARebours } from '../../core/fetes.js';
import { afficherPriere } from '../../core/nuit.js';
import { Colombe, Lune } from '../illustrations/decor.js';
import { Animal } from '../illustrations/animaux.js';

export function CarteFete() {
  const { enfant, maintenant } = useApp();
  const mois = moisIversaire(enfant.date_naissance, maintenant);
  const jours = jourRond(enfant.date_naissance, maintenant);
  if (!mois && !jours) return null;
  const texte = mois ? (mois % 12 === 0 ? `${enfant.prenom} a ${mois / 12} an${mois > 12 ? 's' : ''} aujourd'hui` : `${enfant.prenom} a ${mois} mois aujourd'hui`)
    : `${enfant.prenom} a ${jours} jours aujourd'hui`;
  return html`<div class="encadre rangee" style="background:var(--premieres);color:var(--premieres-encre)">
    <${Animal} nom="lion" etat="fete" taille=${52} />
    <strong style="font-family:var(--police-titre);font-size:20px">${texte}</strong>
  </div>`;
}

export function CarteVerset() {
  const { maintenant } = useApp();
  const v = versetDuJour(maintenant);
  if (!v) return null;
  return html`<section class="parchemin pile" aria-label="Le verset du jour">
    <div class="rangee-espacee"><span class="etiquette">Le verset du jour</span><${Colombe} taille=${54} vol=${false} /></div>
    <p class="verset">${`«\u00a0${v.texte}\u00a0»`}</p>
    <p class="petit doux" style="text-align:right">${v.ref}</p>
  </section>`;
}

export function CartePriere() {
  const { reglages, maintenant } = useApp();
  if (!afficherPriere(maintenant, reglages.priere_du_soir !== false)) return null;
  const p = prierePourLeSoir(maintenant);
  if (!p) return null;
  return html`<section class="encadre pile" aria-label="Prière du soir" style="background:var(--sommeil);color:var(--sommeil-encre)">
    <div class="rangee"><${Lune} taille=${26} /><strong>Prière du soir · ${p.titre}</strong></div>
    <p style="white-space:pre-line;line-height:1.6">${p.texte}</p>
  </section>`;
}

export function ComptesARebours() {
  const { enfant, maintenant } = useApp();
  const liste = comptesARebours(enfant, maintenant).slice(0, 3);
  if (!liste.length) return null;
  return html`<p class="petit doux" style="text-align:center">
    ${liste.map((c, i) => html`${i ? ' · ' : ''}${c.libelle} ${c.jours === 0 ? "aujourd'hui" : c.jours === 1 ? 'demain' : `dans ${c.jours} jours`}`)}
  </p>`;
}

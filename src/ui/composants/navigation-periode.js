import { html } from '../../../vendor/preact-htm.js';

const Fleche = ({ sens }) => html`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
  <path d=${sens < 0 ? 'M15 5 L8 12 L15 19' : 'M9 5 L16 12 L9 19'} fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>`;

// Un titre entre deux flèches : jour (ou semaine) précédent et suivant, avec un lien pour revenir au présent.
export function NavPeriode({ titre, sousTitre = null, unite = 'Jour', peutReculer, peutAvancer, onReculer, onAvancer, onRevenir = null, niveau = 'h2' }) {
  const Titre = niveau;
  const precedent = unite === 'Semaine' ? 'Semaine précédente' : 'Jour précédent';
  const suivant = unite === 'Semaine' ? 'Semaine suivante' : 'Jour suivant';
  return html`<div class="graphe-nav">
    <button type="button" class="graphe-fleche" aria-label=${precedent} disabled=${!peutReculer} onClick=${onReculer}><${Fleche} sens=${-1} /></button>
    <div class="graphe-titre">
      <${Titre} class="titre-section" aria-live="polite">${titre}<//>
      ${onRevenir ? html`<button type="button" class="bouton-lien petit" onClick=${onRevenir}>${unite === 'Semaine' ? 'Revenir à cette semaine' : "Revenir à aujourd'hui"}</button>`
        : sousTitre ? html`<span class="petit doux">${sousTitre}</span>` : null}
    </div>
    <button type="button" class="graphe-fleche" aria-label=${suivant} disabled=${!peutAvancer} onClick=${onAvancer}><${Fleche} sens=${1} /></button>
  </div>`;
}

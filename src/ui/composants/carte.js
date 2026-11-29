import { html } from '../../../vendor/preact-htm.js';
import { Animal } from '../illustrations/animaux.js';

// Une carte d'état : l'animal de la partie dans sa pastille de couleur, un titre, une grande valeur.
export function Carte({ section, animal, etatAnimal = 'eveille', titre, valeur, detail, onClick, alerte = false, children }) {
  const classe = `carte section-${section}${alerte ? ' carte-alerte' : ''}`;
  const contenu = html`
    ${animal ? html`<span class="carte-badge"><${Animal} nom=${animal} etat=${etatAnimal} taille=${44} /></span>` : null}
    <span class="carte-corps">
      ${titre ? html`<span class="carte-titre" style="display:block">${titre}</span>` : null}
      ${valeur ? html`<span class="carte-valeur" style="display:block">${valeur}</span>` : null}
      ${detail ? html`<span class="carte-detail" style="display:block">${detail}</span>` : null}
      ${children}
    </span>`;
  return onClick
    ? html`<button type="button" class=${classe} onClick=${onClick}>${contenu}</button>`
    : html`<div class=${classe}>${contenu}</div>`;
}

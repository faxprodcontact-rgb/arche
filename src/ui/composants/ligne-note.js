import { html } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { decrire } from '../../core/descriptions.js';
import { libelleDent } from '../../core/premieres.js';
import { sectionDuType, peutModifier } from '../../core/droits.js';
import { Animal, ANIMAL_DU_TYPE } from '../illustrations/animaux.js';

const pad = (n) => String(n).padStart(2, '0');
export const heureCourte = (iso) => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const dateCourte = (iso) => { const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };

export function nomAuteur(membres, id) {
  return membres.find((m) => m.id === id)?.nom_affiche ?? 'Ancien membre';
}

// Une ligne du journal : l'heure, l'animal de la partie, ce qui s'est passé, qui l'a noté.
export function LigneNote({ evt, options = {}, avecDate = false }) {
  const { membres, membre, naviguer } = useApp();
  const { titre, detail } = decrire(evt, { libelleDent, ...options });
  const alerte = evt.type === 'repas' && (evt.donnees?.reactions ?? []).length > 0;
  const modifiable = peutModifier(membre, evt);
  const contenu = html`
    <span class="heure">${avecDate ? dateCourte(evt.debut) : heureCourte(evt.debut)}</span>
    <span class=${`puce-section section-${sectionDuType(evt.type)}`}><${Animal} nom=${ANIMAL_DU_TYPE[evt.type]} taille=${30} /></span>
    <span class="texte">
      <span style=${`display:block;font-weight: 600${alerte ? ';color:var(--alerte)' : ''}`}>${titre}</span>
      ${detail ? html`<span class="petit doux" style="display:block">${detail}</span>` : null}
      <span class="auteur">${nomAuteur(membres, evt.auteur_id)}</span>
    </span>`;
  return modifiable
    ? html`<button type="button" class="ligne-note" onClick=${() => naviguer(`/note/${evt.id}`)}>${contenu}</button>`
    : html`<div class="ligne-note">${contenu}</div>`;
}

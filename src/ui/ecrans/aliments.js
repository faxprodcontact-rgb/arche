import { html } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { alimentsDecouverts, REACTIONS } from '../../core/aliments.js';
import { peutNoter } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { Visage } from '../illustrations/visages.js';
import { Animal } from '../illustrations/animaux.js';
import { majuscule } from './repas-solide.js';

const pad = (n) => String(n).padStart(2, '0');
const date = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const libelleReaction = (cle) => REACTIONS.find((r) => r.cle === cle)?.libelle ?? cle;

export function Aliments() {
  const { store, enfant, membre, naviguer } = useApp();
  const liste = alimentsDecouverts(store.evenements());
  return html`<${EnteteEcran} titre="Aliments goûtés" section="repas" animal="ourson" />
    <div class="pile-large">
      <div class="encadre" style="text-align:center">
        <p class="chiffre">${liste.length}</p>
        <p class="doux">${liste.length > 1 ? 'aliments goûtés' : 'aliment goûté'} par ${enfant.prenom}</p>
      </div>
      ${peutNoter(membre, 'repas') ? html`<button type="button" class="bouton-principal" onClick=${() => naviguer('/repas')}>Noter un repas</button>` : null}
      ${liste.length ? html`<div class="encadre" style="padding-top:4px;padding-bottom:4px">
        ${liste.map((a) => html`<div class="ligne-note">
          <${Visage} humeur=${a.derniereAppreciation ?? 'bof'} taille=${36} />
          <span class="texte">
            <span style="display:block;font-weight: 600">${majuscule(a.nom)}</span>
            <span class="petit doux" style="display:block">Goûté le ${date(a.premiereFois)}</span>
            ${a.reactions.length ? html`<span class="petit" style="display:block;color:var(--alerte);font-weight: 600">À surveiller : ${a.reactions.map(libelleReaction).join(', ').toLowerCase()}</span>` : null}
          </span>
        </div>`)}
      </div>` : html`<div class="vide"><${Animal} nom="ourson" taille=${80} /><p>Aucun aliment goûté pour l'instant.</p></div>`}
    </div>`;
}

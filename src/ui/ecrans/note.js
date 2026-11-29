import { html } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { peutModifier } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { FORMULAIRES } from './formulaires.js';
import { Animal } from '../illustrations/animaux.js';

export function Note({ id }) {
  const { store, membre } = useApp();
  const evt = store.evenements().find((e) => e.id === id);
  const Formulaire = evt ? FORMULAIRES[evt.type] : null;
  if (!evt || !Formulaire) {
    return html`<${EnteteEcran} titre="Note" /><div class="vide"><${Animal} nom="hibou" taille=${80} /><p>Cette note n'existe plus.</p></div>`;
  }
  if (!peutModifier(membre, evt)) {
    return html`<${EnteteEcran} titre="Note" /><div class="vide"><${Animal} nom="hibou" taille=${80} />
      <p>Seule la personne qui a écrit cette note, ou un parent, peut la modifier.</p></div>`;
  }
  return html`<${Formulaire} existant=${evt} />`;
}

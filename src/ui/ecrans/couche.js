import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { ChoixHeure } from '../composants/choix-heure.js';
import { ChampNote } from '../composants/champ-note.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { useEnregistrement } from '../composants/enregistrement.js';
import { Animal } from '../illustrations/animaux.js';

export const CONTENUS = { pipi: 'Pipi', caca: 'Caca', les_deux: 'Les deux' };
const ASPECTS = [{ valeur: 'normal', libelle: 'Normal' }, { valeur: 'liquide', libelle: 'Liquide' }, { valeur: 'dur', libelle: 'Dur' }, { valeur: 'autre', libelle: 'Autre' }];

// Une touche suffit : Pipi, Caca ou Les deux. Les détails s'ajoutent après, depuis le message.
export function Couche({ existant = null }) {
  const { naviguer } = useApp();
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const [heure, setHeure] = useState(existant ? new Date(existant.debut) : null);
  const [contenu, setContenu] = useState(existant?.donnees.contenu ?? 'pipi');
  const [aspect, setAspect] = useState(existant?.donnees.aspect ?? null);
  const [note, setNote] = useState(existant?.donnees.note ?? '');
  const [erreur, setErreur] = useState(null);

  async function noterVite(c) {
    const res = await noter('couche', { debut: heure }, { contenu: c, aspect: null, note: '' }, `Couche notée : ${CONTENUS[c].toLowerCase()}`,
      { actions: [{ libelle: 'Détail', faire: (e) => naviguer(`/note/${e.id}`) }] });
    if (res?.erreur) setErreur(res.erreur);
  }
  async function valider() {
    const res = await enregistrer(existant, { debut: heure ?? new Date(existant.debut), donnees: { contenu, aspect, note: note.trim() } });
    if (res?.erreur) setErreur(res.erreur);
  }

  if (existant) {
    return html`<${EnteteEcran} titre="Modifier la couche" section="couches" animal="canard" />
      <div class="pile-large">
        <${Pastilles} etiquette="Contenu" valeur=${contenu} onChange=${setContenu} options=${Object.entries(CONTENUS).map(([valeur, libelle]) => ({ valeur, libelle }))} />
        <${Pastilles} etiquette="Aspect (facultatif)" valeur=${aspect} onChange=${(v) => setAspect(v === aspect ? null : v)} options=${ASPECTS} />
        <${ChoixHeure} valeur=${heure} onChange=${setHeure} />
        <${ChampNote} valeur=${note} onChange=${setNote} />
        ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
        <${ZoneSuppression} onSupprimer=${() => supprimer(existant)} />
      </div>
      <${BarreAction} libelle="Enregistrer" onClick=${valider} />`;
  }

  return html`<${EnteteEcran} titre="Couche" section="couches" animal="canard" />
    <div class="pile-large">
      <${ChoixHeure} valeur=${heure} onChange=${setHeure} />
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      <div class="pile section-couches">
        ${Object.entries(CONTENUS).map(([c, libelle]) => html`<button type="button" class="carte" style="min-height:84px" onClick=${() => noterVite(c)}>
          <span class="carte-badge"><${Animal} nom="canard" taille=${44} etat=${c === 'les_deux' ? 'fete' : 'eveille'} /></span>
          <span class="carte-valeur">${libelle}</span>
        </button>`)}
      </div>
    </div>`;
}

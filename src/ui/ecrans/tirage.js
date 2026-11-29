import { html, useState } from '../../../vendor/preact-htm.js';
import { lireNombre } from '../../core/nombres.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { ChoixHeure } from '../composants/choix-heure.js';
import { ChampNombre } from '../composants/champ-nombre.js';
import { ChampNote } from '../composants/champ-note.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { useEnregistrement } from '../composants/enregistrement.js';

const LIEUX = { frigo: 'au frigo', congelateur: 'au congélateur' };

// Un tirage devient un pot dans la réserve.
export function Tirage({ existant = null }) {
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const [ml, setMl] = useState(existant ? String(existant.donnees.ml) : '');
  const [lieu, setLieu] = useState(existant?.donnees.statut === 'congelateur' ? 'congelateur' : 'frigo');
  const [heure, setHeure] = useState(existant ? new Date(existant.debut) : null);
  const [note, setNote] = useState(existant?.donnees.note ?? '');
  const [erreur, setErreur] = useState(null);
  const modifiableLieu = !existant || ['frigo', 'congelateur'].includes(existant.donnees.statut);

  async function valider() {
    const q = lireNombre(ml);
    if (!q || q <= 0) return setErreur('Écrivez la quantité tirée, en ml.');
    const res = existant
      ? await enregistrer(existant, { debut: heure ?? new Date(existant.debut), donnees: { ml: q, note: note.trim(), ...(modifiableLieu ? { statut: lieu } : {}) } }, 'Pot modifié', { retour: '/reserve' })
      : await noter('pot_lait', { debut: heure }, { ml: q, statut: lieu, decongele_le: null, biberon_id: null, note: note.trim() }, `Tirage de ${q} ml rangé ${LIEUX[lieu]}`, { retour: '/reserve' });
    if (res?.erreur) setErreur(res.erreur);
  }

  return html`<${EnteteEcran} titre=${existant ? 'Modifier le pot' : 'Tirage de lait'} section="repas" animal="ecureuil" />
    <div class="pile-large">
      <${ChampNombre} etiquette="Quantité tirée" unite="ml" valeur=${ml} onChange=${setMl} placeholder="120" />
      ${modifiableLieu ? html`<${Pastilles} etiquette="Rangé" valeur=${lieu} onChange=${setLieu} grandes=${true}
        options=${[{ valeur: 'frigo', libelle: 'Au frigo' }, { valeur: 'congelateur', libelle: 'Au congélateur' }]} />` : null}
      <${ChoixHeure} etiquette="Tiré quand ?" valeur=${heure} onChange=${setHeure} />
      <${ChampNote} valeur=${note} onChange=${setNote} />
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      ${existant ? html`<${ZoneSuppression} onSupprimer=${() => supprimer(existant, { retour: '/reserve' })} />` : null}
    </div>
    <${BarreAction} libelle=${existant ? 'Enregistrer' : 'Noter'} onClick=${valider} />`;
}

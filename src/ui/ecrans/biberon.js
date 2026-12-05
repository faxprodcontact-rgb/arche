import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { dernierBiberon } from '../../core/repas.js';
import { lireNombre } from '../../core/nombres.js';
import { pronom } from '../../core/textes.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { ChoixHeure } from '../composants/choix-heure.js';
import { ChampNombre } from '../composants/champ-nombre.js';
import { ChampNote } from '../composants/champ-note.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { useEnregistrement } from '../composants/enregistrement.js';

const QUANTITES = [60, 90, 120, 150, 180, 210, 240, 270, 300];
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export function Biberon({ existant = null, onglets = null, titre = null }) {
  const { store, enfant } = useApp();
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const precedent = existant ?? dernierBiberon(store.evenements());
  const [prepare, setPrepare] = useState(existant?.donnees.prepare_ml ?? precedent?.donnees.prepare_ml ?? precedent?.donnees.ml ?? 150);
  const [lait, setLait] = useState(precedent?.donnees.lait ?? 'infantile');
  const [toutBu, setToutBu] = useState(existant ? existant.donnees.ml === existant.donnees.prepare_ml : true);
  const [reste, setReste] = useState(existant && existant.donnees.prepare_ml > existant.donnees.ml ? String(existant.donnees.prepare_ml - existant.donnees.ml) : '');
  const [heure, setHeure] = useState(existant ? new Date(existant.debut) : null);
  const [note, setNote] = useState(existant?.donnees.note ?? '');
  const [erreur, setErreur] = useState(null);

  const il = majuscule(pronom(enfant));
  const ajuster = (delta) => setPrepare((q) => Math.max(10, Math.min(400, q + delta)));

  async function valider() {
    const r = toutBu ? 0 : lireNombre(reste);
    if (!toutBu && (r === null || r < 0)) return setErreur('Écrivez combien il reste, en ml.');
    if (r >= prepare) return setErreur('Le reste doit être plus petit que la quantité préparée.');
    const donnees = { ml: prepare - r, prepare_ml: prepare, lait, note: note.trim() };
    const res = existant
      ? await enregistrer(existant, { debut: heure ?? new Date(existant.debut), donnees })
      : await noter('biberon', { debut: heure }, donnees, `Biberon de ${donnees.ml} ml noté`);
    if (res?.erreur) setErreur(res.erreur);
  }

  return html`<${EnteteEcran} titre=${existant ? 'Modifier le biberon' : titre ?? 'Biberon'} section="repas" animal="ourson" />
    <div class="pile-large">
      ${onglets}
      <div class="encadre" style="text-align:center">
        <div class="rangee" style="justify-content:center;gap:20px">
          <button type="button" class="bouton-rond" aria-label="Moins 10 ml" onClick=${() => ajuster(-10)}>−</button>
          <p aria-live="polite"><span class="chiffre chiffre-saisie">${prepare}</span> <span class="doux" style="font-weight: 600">ml</span></p>
          <button type="button" class="bouton-rond" aria-label="Plus 10 ml" onClick=${() => ajuster(10)}>+</button>
        </div>
      </div>
      <${Pastilles} etiquette="Quantité préparée" grandes=${true} valeur=${prepare} onChange=${setPrepare}
        options=${QUANTITES.map((q) => ({ valeur: q, libelle: String(q) }))} />
      <${Pastilles} etiquette="Lait" valeur=${lait} onChange=${setLait}
        options=${[{ valeur: 'infantile', libelle: 'Infantile' }, { valeur: 'maternel', libelle: 'Maternel' }]} />
      <label class="case"><input type="checkbox" checked=${toutBu} onChange=${(e) => setToutBu(e.currentTarget.checked)} />${il} a tout bu</label>
      ${toutBu ? null : html`<${ChampNombre} etiquette="Il en reste" unite="ml" valeur=${reste} onChange=${setReste} />`}
      <${ChoixHeure} valeur=${heure} onChange=${setHeure} />
      <${ChampNote} valeur=${note} onChange=${setNote} />
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      ${existant ? html`<${ZoneSuppression} onSupprimer=${() => supprimer(existant)} />` : null}
    </div>
    <${BarreAction} libelle=${existant ? 'Enregistrer' : 'Noter'} onClick=${valider} />`;
}

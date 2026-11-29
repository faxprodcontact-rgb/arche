import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { DENTS, etatDents, libelleDent } from '../../core/premieres.js';
import { cleJour, dateDuJourChoisi } from '../../core/temps.js';
import { peutNoter } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { useEnregistrement } from '../composants/enregistrement.js';
import { Bouche } from '../illustrations/decor.js';

const pad = (n) => String(n).padStart(2, '0');
const date = (iso) => { const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
const LIBELLES = Object.fromEntries(DENTS.map((d) => [d.cle, d.libelle]));

export function FormulaireDent({ existant }) {
  const { enregistrer, supprimer } = useEnregistrement();
  const [jour, setJour] = useState(cleJour(new Date(existant.debut)));
  const [erreur, setErreur] = useState(null);
  async function valider() {
    const debut = dateDuJourChoisi(jour);
    if (!debut) return setErreur(jour ? 'Cette date est dans le futur.' : 'Choisissez une date.');
    const res = await enregistrer(existant, { debut }, 'Date modifiée', { retour: '/dents' });
    if (res?.erreur) setErreur(res.erreur);
  }
  return html`<${EnteteEcran} titre=${libelleDent(existant.donnees.dent)} section="premieres_fois" animal="lion" retour="/dents" />
    <div class="pile-large">
      <label class="champ"><span>Sortie le</span><input type="date" value=${jour} max=${cleJour(new Date())} onInput=${(e) => setJour(e.currentTarget.value)} /></label>
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      <${ZoneSuppression} onSupprimer=${() => supprimer(existant, { retour: '/dents' })} />
    </div>
    <${BarreAction} libelle="Enregistrer" onClick=${valider} />`;
}

export function Dents() {
  const { store, enfant, membre, naviguer } = useApp();
  const { noter } = useEnregistrement();
  const etat = etatDents(store.evenements());
  const [choisie, setChoisie] = useState(null);
  const [jour, setJour] = useState(cleJour(new Date()));
  const [erreurDent, setErreurDent] = useState(null);
  const peut = peutNoter(membre, 'dent');
  const toucher = (cle) => {
    const e = etat.get(cle);
    if (e) { if (peut) naviguer(`/note/${e.id}`); return; }
    if (peut) setChoisie(cle);
  };
  const sorties = DENTS.filter((d) => etat.has(d.cle)).sort((a, b) => (etat.get(a.cle).debut < etat.get(b.cle).debut ? -1 : 1));
  return html`<${EnteteEcran} titre="Les dents" section="premieres_fois" animal="lion" retour="/premieres-fois" />
    <div class="pile-large">
      <p class="doux">${etat.size ? `${enfant.prenom} a ${etat.size} dent${etat.size > 1 ? 's' : ''}.` : 'Pas encore de dent.'}${peut ? ' Touchez une dent pour noter sa sortie.' : ''}</p>
      <div class="encadre"><${Bouche} presentes=${new Set(etat.keys())} libelles=${LIBELLES} onDent=${toucher} /></div>
      ${choisie ? html`<div class="encadre pile">
        <p style="font-weight: 600">${libelleDent(choisie)}</p>
        <label class="champ"><span>Sortie le</span><input type="date" value=${jour} max=${cleJour(new Date())} onInput=${(e) => setJour(e.currentTarget.value)} /></label>
        <button type="button" class="bouton-principal" onClick=${() => { const debut = dateDuJourChoisi(jour); if (!debut) return setErreurDent('Cette date est dans le futur.'); setErreurDent(null); noter('dent', { debut }, { dent: choisie }, 'Une nouvelle dent', { fete: 'arc', retour: null }).then(() => setChoisie(null)); }}>Noter cette dent</button>
        ${erreurDent ? html`<p class="erreur" role="alert">${erreurDent}</p>` : null}
        <button type="button" class="bouton-lien" onClick=${() => setChoisie(null)}>Annuler</button>
      </div>` : null}
      ${sorties.length ? html`<div class="encadre" style="padding-top:4px;padding-bottom:4px">
        ${sorties.map((d) => html`<div class="ligne-note"><span class="heure">${date(etat.get(d.cle).debut)}</span><span class="texte">${d.libelle}</span></div>`)}
      </div>` : null}
    </div>`;
}

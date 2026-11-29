import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { MOMENTS_CLASSIQUES, etatPremieres, etatDents } from '../../core/premieres.js';
import { cleJour, dateDuJourChoisi } from '../../core/temps.js';
import { peutNoter } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { Carte } from '../composants/carte.js';
import { ChampNote } from '../composants/champ-note.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { useEnregistrement } from '../composants/enregistrement.js';
import { Animal } from '../illustrations/animaux.js';

const pad = (n) => String(n).padStart(2, '0');
const date = (iso) => { const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };

export function FormulairePremiereFois({ cle = null, existant = null }) {
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const modele = MOMENTS_CLASSIQUES.find((m) => m.cle === (existant?.donnees.cle ?? cle));
  const [libelle, setLibelle] = useState(existant?.donnees.libelle ?? modele?.libelle ?? '');
  const [jour, setJour] = useState(existant ? cleJour(new Date(existant.debut)) : cleJour(new Date()));
  const [note, setNote] = useState(existant?.donnees.note ?? '');
  const [erreur, setErreur] = useState(null);
  async function valider() {
    if (!libelle.trim()) return setErreur('Donnez un nom à ce moment.');
    const donnees = { cle: modele?.cle ?? null, libelle: libelle.trim(), note: note.trim() };
    const debut = dateDuJourChoisi(jour);
    if (!debut) return setErreur(jour ? 'Cette date est dans le futur.' : 'Choisissez une date.');
    const res = existant
      ? await enregistrer(existant, { debut, donnees }, 'Modification enregistrée', { retour: '/premieres-fois' })
      : await noter('premiere_fois', { debut }, donnees, `${libelle.trim()} : quel beau jour`, { fete: 'arc', retour: '/premieres-fois' });
    if (res?.erreur) setErreur(res.erreur);
  }
  return html`<${EnteteEcran} titre=${modele?.libelle ?? 'Un nouveau moment'} section="premieres_fois" animal="lion" retour="/premieres-fois" />
    <div class="pile-large">
      ${modele ? null : html`<label class="champ"><span>Ce moment</span>
        <input type="text" value=${libelle} onInput=${(e) => setLibelle(e.currentTarget.value)} placeholder="Premier câlin au chat…" /></label>`}
      <label class="champ"><span>Date</span><input type="date" value=${jour} max=${cleJour(new Date())} onInput=${(e) => setJour(e.currentTarget.value)} /></label>
      <${ChampNote} valeur=${note} onChange=${setNote} invite="Raconter ce moment" etiquette="Souvenir" />
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      ${existant ? html`<${ZoneSuppression} onSupprimer=${() => supprimer(existant, { retour: '/premieres-fois' })} />` : null}
    </div>
    <${BarreAction} libelle=${existant ? 'Enregistrer' : 'Noter ce moment'} onClick=${valider} />`;
}

export function PremieresFois() {
  const { store, membre, naviguer } = useApp();
  const evenements = store.evenements();
  const faites = etatPremieres(evenements);
  const libres = evenements.filter((e) => e.type === 'premiere_fois' && !e.donnees.cle);
  const nbDents = etatDents(evenements).size;
  const peut = peutNoter(membre, 'premiere_fois');
  const ouvrir = (m) => {
    const e = faites.get(m.cle);
    if (e) naviguer(`/note/${e.id}`);
    else if (peut) naviguer(`/premieres-fois/${m.cle}`);
  };
  return html`<${EnteteEcran} titre="Premières fois" section="premieres_fois" animal="lion" />
    <div class="pile-large">
      <${Carte} section="premieres_fois" animal="lion" titre="Les dents" valeur=${`${nbDents} dent${nbDents > 1 ? 's' : ''} sur 20`} onClick=${() => naviguer('/dents')} />
      <div class="encadre" style="padding-top:4px;padding-bottom:4px">
        ${MOMENTS_CLASSIQUES.map((m) => {
          const e = faites.get(m.cle);
          return html`<button type="button" class="ligne-note" onClick=${() => ouvrir(m)} disabled=${!e && !peut}>
            <span class="puce-section section-premieres_fois" style=${e ? '' : 'background:var(--fond-creux)'}>
              ${e ? html`<${Animal} nom="lion" etat="fete" taille=${30} />` : html`<span aria-hidden="true" style="width:16px;height:16px;border-radius:50%;border:2px dashed var(--trait)"></span>`}
            </span>
            <span class="texte"><span style=${`display:block;font-weight: 600${e ? '' : ';color:var(--texte-doux)'}`}>${m.libelle}</span>
              ${e ? html`<span class="petit doux">${date(e.debut)}</span>` : null}</span>
          </button>`;
        })}
      </div>
      ${libres.length ? html`<section class="pile"><h2 class="titre-section">Nos moments à nous</h2>
        <div class="encadre" style="padding-top:4px;padding-bottom:4px">
          ${libres.map((e) => html`<button type="button" class="ligne-note" onClick=${() => naviguer(`/note/${e.id}`)}>
            <span class="puce-section section-premieres_fois"><${Animal} nom="lion" etat="fete" taille=${30} /></span>
            <span class="texte"><span style="display:block;font-weight: 600">${e.donnees.libelle}</span><span class="petit doux">${date(e.debut)}</span></span>
          </button>`)}
        </div></section>` : null}
      ${peut ? html`<button type="button" class="bouton-principal" onClick=${() => naviguer('/premieres-fois/nouveau')}>Ajouter un moment</button>` : null}
    </div>`;
}

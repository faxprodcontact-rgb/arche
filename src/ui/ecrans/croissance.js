import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { lireNombre, formatNombre } from '../../core/nombres.js';
import { cleJour, dateDuJourChoisi } from '../../core/temps.js';
import { peutNoter } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { ChampNombre } from '../composants/champ-nombre.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { LigneNote } from '../composants/ligne-note.js';
import { Courbe } from '../composants/courbe.js';
import { useEnregistrement } from '../composants/enregistrement.js';
import { Animal } from '../illustrations/animaux.js';

const MESURES = {
  poids_kg: { libelle: 'Poids', unite: 'kg', pas: 0.5, decimales: 2, min: 1, max: 30 },
  taille_cm: { libelle: 'Taille', unite: 'cm', pas: 2, decimales: 1, min: 30, max: 130 },
  tete_cm: { libelle: 'Tour de tête', unite: 'cm', pas: 1, decimales: 1, min: 25, max: 60 },
};
const pad = (n) => String(n).padStart(2, '0');
const date = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const enTexte = (v) => (v == null ? '' : formatNombre(v, 2));

export function Mesure({ existant = null }) {
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const d = existant?.donnees ?? {};
  const [valeurs, setValeurs] = useState({ poids_kg: enTexte(d.poids_kg), taille_cm: enTexte(d.taille_cm), tete_cm: enTexte(d.tete_cm) });
  const [jour, setJour] = useState(existant ? cleJour(new Date(existant.debut)) : cleJour(new Date()));
  const [erreur, setErreur] = useState(null);

  async function valider() {
    const donnees = {};
    for (const [cle, m] of Object.entries(MESURES)) {
      const texte = valeurs[cle].trim();
      const v = texte ? lireNombre(texte) : null;
      if (texte && (v === null || v < m.min || v > m.max)) return setErreur(`${m.libelle} : écrivez un nombre entre ${m.min} et ${m.max} ${m.unite}.`);
      donnees[cle] = v;
    }
    if (Object.values(donnees).every((v) => v === null)) return setErreur('Remplissez au moins une mesure.');
    const debutValide = dateDuJourChoisi(jour);
    if (!debutValide) return setErreur(jour ? 'Cette date est dans le futur.' : 'Choisissez une date.');
    const res = existant
      ? await enregistrer(existant, { debut: debutValide, donnees }, 'Mesure modifiée', { retour: '/croissance' })
      : await noter('mesure', { debut: debutValide }, donnees, 'Mesure notée', { retour: '/croissance' });
    if (res?.erreur) setErreur(res.erreur);
  }

  return html`<${EnteteEcran} titre=${existant ? 'Modifier la mesure' : 'Mesure'} section="croissance" animal="girafe" />
    <div class="pile-large">
      ${Object.entries(MESURES).map(([cle, m]) => html`<${ChampNombre} etiquette=${m.libelle} unite=${m.unite}
        valeur=${valeurs[cle]} onChange=${(v) => setValeurs((x) => ({ ...x, [cle]: v }))} />`)}
      <p class="petit doux">Toutes les mesures sont facultatives, mais il en faut au moins une.</p>
      <label class="champ"><span>Date</span><input type="date" value=${jour} max=${cleJour(new Date())} onInput=${(e) => setJour(e.currentTarget.value)} /></label>
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      ${existant ? html`<${ZoneSuppression} onSupprimer=${() => supprimer(existant, { retour: '/croissance' })} />` : null}
    </div>
    <${BarreAction} libelle=${existant ? 'Enregistrer' : 'Noter'} onClick=${valider} />`;
}

export function Croissance() {
  const { store, enfant, membre, naviguer } = useApp();
  const [onglet, setOnglet] = useState('poids_kg');
  const mesures = store.evenements().filter((e) => e.type === 'mesure');
  const m = MESURES[onglet];
  const points = mesures.filter((e) => e.donnees[onglet] != null).map((e) => ({ date: new Date(e.debut), valeur: e.donnees[onglet] }));
  const derniere = [...points].sort((a, b) => b.date - a.date)[0];
  return html`<${EnteteEcran} titre="Croissance" section="croissance" animal="girafe" />
    <div class="pile-large">
      ${peutNoter(membre, 'mesure') ? html`<button type="button" class="bouton-principal" onClick=${() => naviguer('/croissance/mesure')}>Noter une mesure</button>` : null}
      <${Pastilles} etiquette="Courbe" valeur=${onglet} onChange=${setOnglet} options=${Object.entries(MESURES).map(([valeur, x]) => ({ valeur, libelle: x.libelle }))} />
      ${derniere ? html`<div class="encadre pile">
        <p class="doux">${m.libelle} de ${enfant.prenom} le ${date(derniere.date)}</p>
        <p><span class="chiffre chiffre-saisie">${formatNombre(derniere.valeur, m.decimales)}</span> <strong class="doux">${m.unite}</strong></p>
        <${Courbe} points=${points} unite=${m.unite} pas=${m.pas} decimales=${m.decimales > 1 ? 1 : m.decimales} />
      </div>` : html`<div class="vide"><${Animal} nom="girafe" taille=${88} /><p>Pas encore de mesure de ${m.libelle.toLowerCase()}.</p></div>`}
      ${mesures.length ? html`<div class="encadre" style="padding-top:4px;padding-bottom:4px">${mesures.map((e) => html`<${LigneNote} key=${e.id} evt=${e} avecDate=${true} />`)}</div>` : null}
    </div>`;
}

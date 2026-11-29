import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { sommeilEnCours, estNuit, chronoSuspect } from '../../core/sommeil.js';
import { formatDuree, versSaisieLocale, depuisSaisieLocale, verifierPlage } from '../../core/temps.js';
import { peutTerminerDodo } from '../../core/droits.js';
import { accord } from '../../core/textes.js';
import { EnteteEcran } from '../composants/entete.js';
import { ChoixHeure } from '../composants/choix-heure.js';
import { ChampNote } from '../composants/champ-note.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { useEnregistrement } from '../composants/enregistrement.js';
import { useHorloge } from '../composants/horloge.js';
import { Animal } from '../illustrations/animaux.js';

const pad = (n) => String(n).padStart(2, '0');
const heureCourte = (d) => `${pad(d.getHours())} h ${pad(d.getMinutes())}`;

function ChampDateHeure({ etiquette, valeur, onChange }) {
  return html`<label class="champ"><span>${etiquette}</span>
    <input type="datetime-local" value=${valeur ? versSaisieLocale(valeur) : ''} onInput=${(e) => onChange(depuisSaisieLocale(e.currentTarget.value))} /></label>`;
}

function DodoEnCours({ dodo }) {
  const { store, enfant, membre, executer, toast, naviguer } = useApp();
  const t = useHorloge(true, 15000);
  const suspect = chronoSuspect(dodo, t);
  const [reveil, setReveil] = useState(null);
  const [erreur, setErreur] = useState(null);
  const debut = new Date(dodo.debut);
  async function seReveille() {
    const fin = reveil ?? new Date();
    const err = verifierPlage(debut, fin, new Date());
    if (err) return setErreur(err);
    await executer(store.modifierEvenement(dodo.id, { fin }));
    toast(`Dodo noté : ${formatDuree(debut, fin)}`, { annuler: () => executer(store.modifierEvenement(dodo.id, { fin: null })) });
    naviguer('/');
  }
  return html`<div class="pile-large" style="text-align:center">
    <div class="encadre pile" style="justify-items:center">
      <${Animal} nom="agneau" etat="dort" taille=${120} />
      <p class="doux">${enfant.prenom} dort depuis</p>
      <p class="chiffre chiffre-saisie">${formatDuree(debut, t)}</p>
      <p class="doux">${dodo.donnees.nuit ? 'Nuit' : 'Sieste'} commencée à ${heureCourte(debut)}</p>
    </div>
    ${suspect ? html`<div class="encadre carte-alerte pile" style="text-align:left">
      <p style="font-weight: 600">Le chrono tourne depuis plus de 14 h.</p>
      <p>${enfant.prenom} s'est sans doute réveillé${accord(enfant, '', 'e')} plus tôt. À quelle heure ?</p>
      <${ChampDateHeure} etiquette="Heure du réveil" valeur=${reveil} onChange=${setReveil} />
    </div>` : html`<${ChoixHeure} etiquette="Réveil" valeur=${reveil} onChange=${setReveil} />`}
    ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
    ${peutTerminerDodo(membre, dodo) ? html`<${BarreAction} libelle=${`${enfant.prenom} se réveille`} onClick=${seReveille} />` : null}
  </div>`;
}

export function Dodo({ existant = null }) {
  const { store, enfant, membre, executer, toast, naviguer } = useApp();
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const enCours = existant ? null : sommeilEnCours(store.evenements());
  const [apresCoup, setApresCoup] = useState(Boolean(existant));
  const [heure, setHeure] = useState(null);
  const [debut, setDebut] = useState(existant ? new Date(existant.debut) : null);
  const [fin, setFin] = useState(existant?.fin ? new Date(existant.fin) : null);
  const [nuit, setNuit] = useState(existant ? existant.donnees.nuit : estNuit(new Date()));
  const [note, setNote] = useState(existant?.donnees.note ?? '');
  const [erreur, setErreur] = useState(null);

  if (enCours) return html`<${EnteteEcran} titre="Dodo" section="sommeil" animal="agneau" /><${DodoEnCours} dodo=${enCours} />`;

  async function sEndort() {
    const d = heure ?? new Date();
    const err = verifierPlage(d, null, new Date());
    if (err) return setErreur(err);
    const e = await executer(store.ajouterEvenement('sommeil', { debut: d, donnees: { nuit: estNuit(d), note: '' } }, membre.id));
    if (!e) return;
    toast('Bonne nuit, petit agneau', { annuler: () => executer(store.supprimerEvenement(e.id)) });
    naviguer('/');
  }
  async function valider() {
    if (!debut || !fin) return setErreur('Indiquez le début et la fin du dodo.');
    const donnees = { nuit, note: note.trim() };
    const res = existant
      ? await enregistrer(existant, { debut, fin, donnees })
      : await noter('sommeil', { debut, fin }, donnees, `Dodo noté : ${formatDuree(debut, fin)}`);
    if (res?.erreur) setErreur(res.erreur);
  }

  return html`<${EnteteEcran} titre=${existant ? 'Modifier le dodo' : 'Dodo'} section="sommeil" animal="agneau" />
    <div class="pile-large">
      ${existant ? null : html`<div class="pile">
        <div class="encadre" style="display:grid;justify-items:center"><${Animal} nom="agneau" etat="eveille" taille=${110} /></div>
        <${ChoixHeure} etiquette="Endormi quand ?" valeur=${heure} onChange=${setHeure} />
        ${apresCoup ? null : html`<button type="button" class="bouton-lien" onClick=${() => setApresCoup(true)}>Noter un dodo déjà fini</button>`}
      </div>`}
      ${apresCoup ? html`<div class="pile-large">
        ${existant ? null : html`<h2 class="titre-section">Un dodo déjà fini</h2>`}
        <${ChampDateHeure} etiquette="Endormi à" valeur=${debut} onChange=${(d) => { setDebut(d); if (d && !existant) setNuit(estNuit(d)); }} />
        <${ChampDateHeure} etiquette="Réveillé à" valeur=${fin} onChange=${setFin} />
        <label class="case"><input type="checkbox" checked=${nuit} onChange=${(e) => setNuit(e.currentTarget.checked)} />C'était la nuit</label>
        <${ChampNote} valeur=${note} onChange=${setNote} />
        ${existant ? html`<${ZoneSuppression} onSupprimer=${() => supprimer(existant)} />` : null}
      </div>` : null}
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
    </div>
    <${BarreAction} libelle=${apresCoup ? (existant ? 'Enregistrer' : 'Noter') : `${enfant.prenom} s'endort`} onClick=${apresCoup ? valider : sEndort} />`;
}

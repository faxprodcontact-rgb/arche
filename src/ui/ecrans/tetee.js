import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { teteeEnCours, dernierCote, minutesTetee, segmentsApresChangement, terminerTetee } from '../../core/repas.js';
import { lireNombre } from '../../core/nombres.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { ChoixHeure } from '../composants/choix-heure.js';
import { ChampNombre } from '../composants/champ-nombre.js';
import { ChampNote } from '../composants/champ-note.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { useEnregistrement } from '../composants/enregistrement.js';
import { useHorloge } from '../composants/horloge.js';
import { Animal } from '../illustrations/animaux.js';

const COTE = { gauche: 'gauche', droit: 'droit' };
const DUREES = [5, 10, 15, 20];

function segmentsSaisis(cote, minutes) {
  if (cote === 'les_deux') {
    const moitie = Math.round(minutes / 2);
    return [{ cote: 'gauche', minutes: moitie }, { cote: 'droit', minutes: minutes - moitie }];
  }
  return [{ cote, minutes }];
}

function ChronoTetee({ tetee }) {
  const { store, executer, toast, naviguer } = useApp();
  const t = useHorloge(true);
  const minutes = minutesTetee(tetee, t);
  const secondes = Math.floor((t - new Date(tetee.donnees.en_cours.depuis)) / 1000) % 60;
  const changer = () => executer(store.modifierEvenement(tetee.id, { donnees: segmentsApresChangement(tetee.donnees, new Date()) }));
  async function terminer() {
    const patch = terminerTetee(tetee, new Date());
    await executer(store.modifierEvenement(tetee.id, patch));
    toast(`Tétée notée : ${minutesTetee({ donnees: patch.donnees })} min`, { annuler: () => executer(store.modifierEvenement(tetee.id, { fin: null, donnees: tetee.donnees })) });
    naviguer('/');
  }
  return html`<div class="pile-large" style="text-align:center">
    <div class="encadre pile" style="justify-items:center">
      <${Animal} nom="brebis" taille=${96} />
      <p><span class="chiffre chiffre-saisie">${minutes}</span> <span class="doux" style="font-weight: 600">min ${String(secondes).padStart(2, '0')} s</span></p>
      <p style="font-weight: 600">Côté ${COTE[tetee.donnees.en_cours.cote]}</p>
    </div>
    <button type="button" class="bouton" style="min-height:64px;font-size:19px" onClick=${changer}>Changer de côté</button>
    <${BarreAction} libelle="Terminer la tétée" onClick=${terminer} />
  </div>`;
}

export function Tetee({ existant = null, onglets = null, titre = null }) {
  const { store, membre, executer, toast } = useApp();
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const evenements = store.evenements();
  const enCours = existant ? null : teteeEnCours(evenements);
  const dernier = dernierCote(evenements);
  const segInitiaux = existant?.donnees.segments ?? [];
  const [apresCoup, setApresCoup] = useState(Boolean(existant));
  const [cote, setCote] = useState(segInitiaux.length > 1 ? 'les_deux' : segInitiaux[0]?.cote ?? 'gauche');
  const totalInitial = segInitiaux.reduce((s, x) => s + x.minutes, 0);
  const [duree, setDuree] = useState(totalInitial && !DUREES.includes(totalInitial) ? 'autre' : totalInitial || 10);
  const [autre, setAutre] = useState(totalInitial && !DUREES.includes(totalInitial) ? String(totalInitial) : '');
  const [heure, setHeure] = useState(existant?.fin ? new Date(existant.fin) : null); // heure de fin
  const [note, setNote] = useState(existant?.donnees.note ?? '');
  const [erreur, setErreur] = useState(null);

  if (enCours) {
    return html`<${EnteteEcran} titre="Tétée en cours" section="repas" animal="brebis" />${onglets}<${ChronoTetee} tetee=${enCours} />`;
  }

  async function commencer(c) {
    const maintenant = new Date();
    const e = await executer(store.ajouterEvenement('tetee', { debut: maintenant, donnees: { segments: [], en_cours: { cote: c, depuis: maintenant.toISOString() }, note: '' } }, membre.id));
    if (e) toast(`Tétée commencée, côté ${COTE[c]}`, { annuler: () => executer(store.supprimerEvenement(e.id)) });
  }

  async function valider() {
    const minutes = duree === 'autre' ? lireNombre(autre) : duree;
    if (!minutes || minutes <= 0) return setErreur('Indiquez la durée en minutes.');
    const fin = heure ?? new Date();
    const debut = new Date(fin.getTime() - minutes * 60000);
    const donnees = { segments: segmentsSaisis(cote, Math.round(minutes)), en_cours: null, note: note.trim() };
    const res = existant
      ? await enregistrer(existant, { debut, fin, donnees })
      : await noter('tetee', { debut, fin }, donnees, `Tétée de ${Math.round(minutes)} min notée`);
    if (res?.erreur) setErreur(res.erreur);
  }

  return html`<${EnteteEcran} titre=${existant ? 'Modifier la tétée' : titre ?? 'Tétée'} section="repas" animal="brebis" />
    <div class="pile-large">
      ${onglets}
      ${existant ? null : html`<div class="pile">
        ${dernier ? html`<p class="doux" style="text-align:center">Dernière fois : côté ${COTE[dernier]}</p>` : null}
        <div class="rangee" style="gap:12px">
          <button type="button" class="bouton-principal" style="flex:1;min-height:88px" onClick=${() => commencer('gauche')}>Commencer<br />à gauche</button>
          <button type="button" class="bouton-principal" style="flex:1;min-height:88px" onClick=${() => commencer('droit')}>Commencer<br />à droite</button>
        </div>
        ${apresCoup ? null : html`<button type="button" class="bouton-lien" onClick=${() => setApresCoup(true)}>Noter une tétée déjà finie</button>`}
      </div>`}
      ${apresCoup ? html`<div class="pile-large">
        ${existant ? null : html`<h2 class="titre-section">Une tétée déjà finie</h2>`}
        <${Pastilles} etiquette="Côté" valeur=${cote} onChange=${setCote}
          options=${[{ valeur: 'gauche', libelle: 'Gauche' }, { valeur: 'droit', libelle: 'Droit' }, { valeur: 'les_deux', libelle: 'Les deux' }]} />
        <${Pastilles} etiquette="Durée" valeur=${duree} onChange=${setDuree}
          options=${[...DUREES.map((d) => ({ valeur: d, libelle: `${d} min` })), { valeur: 'autre', libelle: 'Autre' }]} />
        ${duree === 'autre' ? html`<${ChampNombre} etiquette="Durée" unite="min" valeur=${autre} onChange=${setAutre} />` : null}
        <${ChoixHeure} etiquette="Finie quand ?" valeur=${heure} onChange=${setHeure} />
        <${ChampNote} valeur=${note} onChange=${setNote} />
        ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
        ${existant ? html`<${ZoneSuppression} onSupprimer=${() => supprimer(existant)} />` : null}
        <${BarreAction} libelle=${existant ? 'Enregistrer' : 'Noter'} onClick=${valider} />
      </div>` : null}
    </div>`;
}

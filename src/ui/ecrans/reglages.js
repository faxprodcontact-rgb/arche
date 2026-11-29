import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { peutGerer } from '../../core/droits.js';
import { cleJour } from '../../core/temps.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { BarreAction } from '../composants/barre-action.js';
import { Chevron } from '../composants/icones.js';
import { Animal } from '../illustrations/animaux.js';
import { VERSION } from '../../version.js';
import { rappelSauvegarde } from '../../core/sauvegarde.js';

export function ReserveAuxParents({ children }) {
  const { membre } = useApp();
  if (peutGerer(membre)) return children;
  return html`<${EnteteEcran} titre="Réglages" /><div class="vide"><${Animal} nom="tortue" taille=${80} /><p>Cette partie est réservée aux parents.</p></div>`;
}

function Entree({ titre, detail, route }) {
  const { naviguer } = useApp();
  return html`<button type="button" class="ligne-note" onClick=${() => naviguer(route)}>
    <span class="texte"><span style="display:block;font-weight: 600">${titre}</span>${detail ? html`<span class="petit doux">${detail}</span>` : null}</span>
    <${Chevron} />
  </button>`;
}

export function Reglages() {
  const { store, reglages, executer, maintenant, client, etatSynchro } = useApp();
  const nbFamille = store.membresActifs().filter((m) => m.role !== 'parent').length;
  return html`<${ReserveAuxParents}>
    <${EnteteEcran} titre="Réglages" animal="tortue" />
    <div class="pile-large">
      <div class="encadre" style="padding-top:4px;padding-bottom:4px">
        <${Entree} titre="Consignes de garde" detail=${reglages.consignes_garde ? 'Des consignes sont écrites' : 'Aucune consigne pour l\'instant'} route="/reglages/consignes" />
        <${Entree} titre="La famille" detail=${nbFamille ? `${nbFamille} membre${nbFamille > 1 ? 's' : ''} de la famille` : 'Ajouter papy, mamie, tonton…'} route="/famille" />
        <${Entree} titre="Conservation du lait" detail=${reglages.durees_lait ? 'Durées choisies par les parents' : 'Durées officielles'} route="/reglages/lait" />
        <${Entree} titre="Sauvegarde" detail=${rappelSauvegarde(reglages, maintenant) ? 'À faire : pensez à vous envoyer une sauvegarde' : 'Envoyer ou récupérer une sauvegarde'} route="/sauvegarde" />
        <${Entree} titre="Le bébé et les parents" detail="Prénom, date de naissance, téléphone" route="/reglages/bebe" />
      </div>
      <label class="encadre case">
        <input type="checkbox" checked=${reglages.priere_du_soir !== false} onChange=${(e) => executer(store.enregistrerReglages({ priere_du_soir: e.currentTarget.checked }))} />
        <span>Prière du soir<span class="petit doux" style="display:block;font-weight:600">Une petite carte le soir, entre 19 h et 22 h</span></span>
      </label>
      ${client ? html`<p class="encadre petit" role="status"><strong>Carnet partagé</strong> · ${!etatSynchro ? 'en attente' : etatSynchro.etat === 'hors-ligne' ? `hors ligne, ${etatSynchro.enAttente} modification(s) en attente` : etatSynchro.etat === 'erreur' ? 'un souci de synchronisation, nouvel essai bientôt' : `à jour${etatSynchro.enAttente ? `, ${etatSynchro.enAttente} en cours d'envoi` : ''}`}</p>` : null}
      <p class="petit doux" style="text-align:center">L'Arche · version ${VERSION}</p>
    </div>
  <//>`;
}

export function Consignes() {
  const { store, reglages, executer, toast, naviguer } = useApp();
  const [texte, setTexte] = useState(reglages.consignes_garde ?? '');
  const enregistrer = async () => { await executer(store.enregistrerReglages({ consignes_garde: texte.trim() })); toast('Consignes enregistrées'); naviguer('/reglages'); };
  return html`<${ReserveAuxParents}>
    <${EnteteEcran} titre="Consignes de garde" retour="/reglages" />
    <div class="pile-large">
      <p class="doux">Elles s'affichent en haut de l'accueil des personnes qui gardent le bébé.</p>
      <label class="champ"><span>Consignes</span>
        <textarea rows="7" value=${texte} onInput=${(e) => setTexte(e.currentTarget.value)} placeholder="Biberon de 210 ml vers 16 h, doudou dans le sac, lait au frigo à utiliser d'abord…"></textarea></label>
      ${texte ? html`<button type="button" class="bouton" onClick=${() => setTexte('')}>Effacer les consignes</button>` : null}
    </div>
    <${BarreAction} libelle="Enregistrer" onClick=${enregistrer} />
  <//>`;
}

export function BebeEtParents() {
  const { store, enfant, reglages, executer, toast, naviguer, client } = useApp();
  const parents = store.membresActifs().filter((m) => m.role === 'parent');
  const [prenom, setPrenom] = useState(enfant.prenom);
  const [naissance, setNaissance] = useState(enfant.date_naissance);
  const [sexe, setSexe] = useState(enfant.sexe ?? 'M');
  const [telephone, setTelephone] = useState(reglages.telephone_de);
  const [erreur, setErreur] = useState(null);
  async function enregistrer() {
    if (!prenom.trim()) return setErreur('Écrivez le prénom du bébé.');
    if (!naissance || naissance > cleJour(new Date())) return setErreur('Choisissez une date de naissance valide.');
    await executer(store.enregistrerEnfant({ ...enfant, prenom: prenom.trim(), date_naissance: naissance, sexe }));
    await executer(store.enregistrerReglages({ telephone_de: telephone }));
    toast('Modifications enregistrées');
    naviguer('/reglages');
  }
  return html`<${ReserveAuxParents}>
    <${EnteteEcran} titre="Le bébé et les parents" retour="/reglages" />
    <div class="pile-large">
      <label class="champ"><span>Prénom du bébé</span><input type="text" value=${prenom} onInput=${(e) => setPrenom(e.currentTarget.value)} /></label>
      <label class="champ"><span>Date de naissance</span><input type="date" value=${naissance} max=${cleJour(new Date())} onInput=${(e) => setNaissance(e.currentTarget.value)} /></label>
      <${Pastilles} etiquette="C'est" valeur=${sexe} onChange=${setSexe} options=${[{ valeur: 'M', libelle: 'Un garçon' }, { valeur: 'F', libelle: 'Une fille' }]} />
      ${parents.length > 1 && !client ? html`<${Pastilles} etiquette="Ce téléphone est celui de" valeur=${telephone} onChange=${setTelephone}
        options=${parents.map((p) => ({ valeur: p.id, libelle: p.nom_affiche }))} />` : null}
      <button type="button" class="bouton-lien" onClick=${() => naviguer('/famille')}>Modifier les parents (prénom, animal)</button>
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
    </div>
    <${BarreAction} libelle="Enregistrer" onClick=${enregistrer} />
  <//>`;
}

// Les consignes en tête de l'accueil, pour un membre de la famille qui garde le bébé.
export function CarteConsignes() {
  const { membre, reglages } = useApp();
  if (membre?.role !== 'famille' || !membre.peut_noter || !reglages.consignes_garde) return null;
  return html`<div class="encadre pile" style="background:var(--couches);color:var(--couches-encre)">
    <strong>Consignes des parents</strong>
    <p style="white-space:pre-line">${reglages.consignes_garde}</p>
  </div>`;
}

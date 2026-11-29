import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { creerSauvegarde, lireSauvegarde, fusionner, rappelSauvegarde, ErreurSauvegarde } from '../../core/sauvegarde.js';
import { cleJour, formatIlYa } from '../../core/temps.js';
import { EnteteEcran } from '../composants/entete.js';
import { ReserveAuxParents } from './reglages.js';
import { Animal } from '../illustrations/animaux.js';

// Envoyer une sauvegarde par le menu de partage du téléphone (WhatsApp, e-mail…), ou la télécharger.
async function envoyerFichier(nom, texte) {
  const fichier = new File([texte], nom, { type: 'application/json' });
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: "Sauvegarde de L'Arche" });
      return 'partage';
    } catch (err) {
      if (err?.name === 'AbortError') return 'annule';
    }
  }
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(fichier);
  lien.download = nom;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 2000);
  return 'telechargement';
}

export function Sauvegarde() {
  const { store, reglages, maintenant, executer, toast } = useApp();
  const [message, setMessage] = useState(null);
  const [erreur, setErreur] = useState(null);

  async function envoyer() {
    setErreur(null);
    const texte = JSON.stringify(creerSauvegarde(store.etat(), new Date()));
    const r = await envoyerFichier(`arche-sauvegarde-${cleJour(new Date())}.json`, texte);
    if (r === 'annule') return;
    await executer(store.enregistrerReglages({ derniere_sauvegarde: new Date().toISOString() }));
    toast(r === 'partage' ? 'Sauvegarde envoyée' : 'Sauvegarde téléchargée');
  }

  async function recuperer(e) {
    setErreur(null);
    setMessage(null);
    const fichier = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!fichier) return;
    try {
      const { donnees: importees, ignorees } = lireSauvegarde(await fichier.text());
      const avant = store.etat();
      const idsAvant = new Set(avant.evenements.map((x) => x.id));
      const fusion = fusionner(avant, importees);
      if (!(await executer(store.remplacerTout(fusion)))) return;
      const nouvelles = fusion.evenements.filter((x) => !idsAvant.has(x.id)).length;
      setMessage(`${importees.evenements.length} notes lues, dont ${nouvelles} nouvelle${nouvelles > 1 ? 's' : ''}. Rien n'a été effacé.`
        + (ignorees ? ` ${ignorees} élément${ignorees > 1 ? 's' : ''} abîmé${ignorees > 1 ? 's' : ''} ignoré${ignorees > 1 ? 's' : ''}.` : ''));
    } catch (err) {
      if (err instanceof ErreurSauvegarde) setErreur(err.message);
      else setErreur("Impossible de lire ce fichier.");
    }
  }

  const rappel = rappelSauvegarde(reglages, maintenant);
  // Le stockage du navigateur tient environ 2,5 millions de caractères : on prévient bien avant.
  const ko = Math.round(JSON.stringify(store.etat()).length / 1000);
  const presquePlein = ko > 1500;
  return html`<${ReserveAuxParents}>
    <${EnteteEcran} titre="Sauvegarde" retour="/reglages" />
    <div class="pile-large">
      <div class="encadre pile" style="justify-items:center;text-align:center">
        <${Animal} nom="tortue" taille=${80} />
        <p>Pour l'instant, le carnet n'est que dans ce téléphone. Envoyez-vous une sauvegarde de temps en temps : par e-mail, sur WhatsApp ou dans vos fichiers.</p>
        <p class="petit doux">${reglages.derniere_sauvegarde ? `Dernière sauvegarde : ${formatIlYa(new Date(reglages.derniere_sauvegarde), maintenant)}` : 'Aucune sauvegarde pour l\'instant.'}</p>
      </div>
      ${rappel ? html`<div class="encadre carte-alerte"><strong>Pensez à faire une sauvegarde.</strong></div>` : null}
      ${presquePlein ? html`<div class="encadre carte-alerte"><strong>Le carnet commence à remplir ce téléphone (${ko} Ko). Faites une sauvegarde et prévenez la personne qui a installé l'appli.</strong></div>` : null}
      <button type="button" class="bouton-principal" onClick=${envoyer}>Envoyer une sauvegarde</button>
      <label class="bouton" style="display:grid;place-items:center;cursor:pointer">
        Récupérer une sauvegarde
        <input type="file" accept=".json,application/json" class="visuellement-cache" onChange=${recuperer} />
      </label>
      <p class="petit doux">Récupérer une sauvegarde ajoute les notes qui manquent et garde toujours la version la plus récente. Rien n'est jamais effacé. Le carnet occupe ${ko} Ko.</p>
      ${message ? html`<p class="encadre" role="status" style="font-weight: 600">${message}</p>` : null}
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
    </div>
  <//>`;
}

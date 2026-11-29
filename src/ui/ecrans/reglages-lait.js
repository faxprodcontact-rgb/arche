import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { DUREES_OFFICIELLES, dureesEnVigueur } from '../../core/lait.js';
import { lireNombre } from '../../core/nombres.js';
import { EnteteEcran } from '../composants/entete.js';
import { ChampNombre } from '../composants/champ-nombre.js';
import { BarreAction } from '../composants/barre-action.js';

// Les parents peuvent suivre l'avis de leur maternité ou de leur pédiatre.
export function ReglagesLait() {
  const { store, reglages, executer, toast, naviguer } = useApp();
  const d = dureesEnVigueur(reglages);
  const [frigo, setFrigo] = useState(String(d.frigoHeures));
  const [congelo, setCongelo] = useState(String(d.congelateurMois));
  const [decongele, setDecongele] = useState(String(d.decongeleHeures));
  const [erreur, setErreur] = useState(null);
  async function enregistrer() {
    const v = [lireNombre(frigo), lireNombre(congelo), lireNombre(decongele)];
    if (v.some((x) => !x || x <= 0)) return setErreur('Chaque durée doit être un nombre plus grand que zéro.');
    if (!Number.isInteger(v[1])) return setErreur('Le congélateur se compte en mois entiers (par exemple 4).');
    await executer(store.enregistrerReglages({ durees_lait: { frigoHeures: v[0], congelateurMois: v[1], decongeleHeures: v[2] } }));
    toast('Durées enregistrées');
    naviguer('/reglages');
  }
  async function officielles() {
    await executer(store.enregistrerReglages({ durees_lait: null }));
    toast('Durées officielles rétablies');
    naviguer('/reglages');
  }
  return html`<${EnteteEcran} titre="Conservation du lait" section="repas" animal="ecureuil" retour="/reglages" />
    <div class="pile-large">
      <p class="doux">Par défaut, l'appli suit les recommandations officielles :
        <a href=${DUREES_OFFICIELLES.source.url} target="_blank" rel="noopener">${DUREES_OFFICIELLES.source.nom}</a>.
        Vous pouvez les changer pour suivre l'avis de votre maternité ou de votre pédiatre.</p>
      <${ChampNombre} etiquette="Au frigo" unite="heures" valeur=${frigo} onChange=${setFrigo} />
      <${ChampNombre} etiquette="Au congélateur" unite="mois" valeur=${congelo} onChange=${setCongelo} />
      <${ChampNombre} etiquette="Après décongélation (au frigo)" unite="heures" valeur=${decongele} onChange=${setDecongele} />
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      ${reglages.durees_lait ? html`<button type="button" class="bouton" onClick=${officielles}>Revenir aux durées officielles</button>` : null}
    </div>
    <${BarreAction} libelle="Enregistrer" onClick=${enregistrer} />`;
}

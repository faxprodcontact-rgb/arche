import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { filtrerJournal } from '../../core/stats.js';
import { cleJour, debutDuJour } from '../../core/temps.js';
import { SECTIONS, peutVoir, evenementsVisibles } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { LigneNote } from '../composants/ligne-note.js';
import { Animal } from '../illustrations/animaux.js';

const NOMS_SECTIONS = { repas: 'Repas', sommeil: 'Sommeil', couches: 'Couches', sante: 'Santé', croissance: 'Croissance', premieres_fois: 'Premières fois' };
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const NOMS_JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const PAR_PAGE = 7;

export function Journal() {
  const { store, membre, membres, maintenant } = useApp();
  const [section, setSection] = useState(null);
  const [auteur, setAuteur] = useState(null);
  const [pages, setPages] = useState(1);
  const visibles = evenementsVisibles(membre, store.evenements());
  const liste = filtrerJournal(visibles, { section, auteurId: auteur });
  const parJour = new Map();
  for (const e of liste) {
    const c = cleJour(new Date(e.debut));
    if (!parJour.has(c)) parJour.set(c, []);
    parJour.get(c).push(e);
  }
  const jours = [...parJour.entries()];
  const aujourdhui = cleJour(maintenant);
  const titre = (c) => {
    if (c === aujourdhui) return "Aujourd'hui";
    const d = debutDuJour(c);
    return `${NOMS_JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
  };
  const auteurs = membres.filter((m) => visibles.some((e) => e.auteur_id === m.id));
  return html`<${EnteteEcran} titre="Journal" section="stats" animal="hibou" />
    <div class="pile-large">
      <${Pastilles} etiquette="Partie" valeur=${section} onChange=${setSection}
        options=${[{ valeur: null, libelle: 'Tout' }, ...SECTIONS.filter((s) => peutVoir(membre, s)).map((s) => ({ valeur: s, libelle: NOMS_SECTIONS[s] }))]} />
      ${auteurs.length > 1 ? html`<${Pastilles} etiquette="Noté par" valeur=${auteur} onChange=${setAuteur}
        options=${[{ valeur: null, libelle: 'Tout le monde' }, ...auteurs.map((m) => ({ valeur: m.id, libelle: m.nom_affiche }))]} />` : null}
      ${jours.length ? jours.slice(0, pages * PAR_PAGE).map(([c, evts]) => html`<section class="pile" key=${c}>
        <h2 class="titre-section">${titre(c)}</h2>
        <div class="encadre" style="padding-top:4px;padding-bottom:4px">${evts.map((e) => html`<${LigneNote} key=${e.id} evt=${e} />`)}</div>
      </section>`) : html`<div class="vide"><${Animal} nom="hibou" taille=${80} /><p>Rien à afficher ici.</p></div>`}
      ${jours.length > pages * PAR_PAGE ? html`<button type="button" class="bouton" onClick=${() => setPages(pages + 1)}>Voir les jours d'avant</button>` : null}
    </div>`;
}

import { html, useRef } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { resume24h, dernierRepas, derniereCouche, dernierSommeilFini } from '../../core/stats.js';
import { sommeilEnCours } from '../../core/sommeil.js';
import { formatDuree, formatIlYa } from '../../core/temps.js';
import { minutesTetee } from '../../core/repas.js';
import { peutVoir, peutNoter, evenementsVisibles } from '../../core/droits.js';
import { EnTete } from '../composants/entete.js';
import { Carte } from '../composants/carte.js';
import { LigneNote } from '../composants/ligne-note.js';
import { Animal } from '../illustrations/animaux.js';
import { CarteReserve } from './reserve.js';
import { CartesSante } from './sante.js';
import { CarteConsignes } from './reglages.js';
import { CarteFete, CarteVerset, CartePriere, ComptesARebours } from '../composants/bonus.js';
import { tempsLiturgique } from '../../core/liturgie.js';
import { PortraitBebe } from '../composants/portrait-bebe.js';
import { GrapheJournee } from '../composants/graphe-journee.js';

const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const CONTENU = { pipi: 'pipi', caca: 'caca', les_deux: 'pipi et caca' };
const JOUR = 86400000;

function CarteRepas({ evenements }) {
  const { maintenant, membre, naviguer } = useApp();
  const r = dernierRepas(evenements);
  const ouvrir = peutNoter(membre, 'biberon') ? () => naviguer('/lait') : null;
  if (!r) return html`<${Carte} section="repas" animal="ourson" titre="Dernier repas" valeur="Rien de noté" onClick=${ouvrir} />`;
  if (r.type === 'tetee' && !r.fin) {
    return html`<${Carte} section="repas" animal="brebis" titre="Tétée en cours" valeur=${`${minutesTetee(r, maintenant)} min`}
      detail=${`Côté ${r.donnees.en_cours?.cote ?? ''}`} onClick=${ouvrir} />`;
  }
  const quoi = r.type === 'biberon' ? `Biberon de ${r.donnees.ml} ml` : `Tétée, côté ${r.donnees.segments?.at(-1)?.cote ?? ''}`;
  const depuis = new Date(r.fin && r.type === 'tetee' ? r.fin : r.debut);
  return html`<${Carte} section="repas" animal=${r.type === 'tetee' ? 'brebis' : 'ourson'} titre="Dernier repas"
    valeur=${majuscule(formatIlYa(depuis, maintenant))} detail=${quoi} onClick=${ouvrir} />`;
}

function CarteSommeil({ evenements }) {
  const { maintenant, enfant, membre, naviguer } = useApp();
  const ouvrir = peutNoter(membre, 'sommeil') ? () => naviguer('/dodo') : null;
  const enCours = sommeilEnCours(evenements);
  if (enCours) {
    return html`<${Carte} section="sommeil" animal="agneau" etatAnimal="dort" titre=${`${enfant.prenom} dort depuis`}
      valeur=${formatDuree(new Date(enCours.debut), maintenant)} detail=${enCours.donnees.nuit ? 'Nuit' : 'Sieste'} onClick=${ouvrir} />`;
  }
  const dernier = dernierSommeilFini(evenements);
  return html`<${Carte} section="sommeil" animal="agneau" titre="Éveillé depuis"
    valeur=${dernier ? formatDuree(new Date(dernier.fin), maintenant) : 'Pas encore de dodo noté'} onClick=${ouvrir} />`;
}

function CarteCouche({ evenements }) {
  const { maintenant, membre, naviguer } = useApp();
  const c = derniereCouche(evenements);
  const ouvrir = peutNoter(membre, 'couche') ? () => naviguer('/couche') : null;
  return html`<${Carte} section="couches" animal="canard" titre="Dernière couche"
    valeur=${c ? majuscule(formatIlYa(new Date(c.debut), maintenant)) : 'Rien de noté'} detail=${c ? CONTENU[c.donnees.contenu] : null} onClick=${ouvrir} />`;
}

function Resume({ evenements }) {
  const { maintenant, membre } = useApp();
  const r = resume24h(evenements, maintenant);
  const parties = [];
  if (peutVoir(membre, 'repas')) {
    if (r.repas) parties.push(`${r.repas} repas`);
    if (r.mlBiberon) parties.push(`${r.mlBiberon} ml au biberon`);
    if (r.tetees) parties.push(`${r.tetees} tétée${r.tetees > 1 ? 's' : ''}`);
  }
  if (peutVoir(membre, 'sommeil')) {
    if (r.siestes.nombre) parties.push(`${r.siestes.nombre} sieste${r.siestes.nombre > 1 ? 's' : ''} (${formatDuree(new Date(0), new Date(r.siestes.minutes * 60000))})`);
    if (r.nuitMinutes) parties.push(`nuit : ${formatDuree(new Date(0), new Date(r.nuitMinutes * 60000))}`);
  }
  if (peutVoir(membre, 'couches') && r.couches) parties.push(`${r.couches} couche${r.couches > 1 ? 's' : ''}`);
  return parties.length ? html`<p class="doux" style="font-weight: 600">${parties.join(' · ')}</p>` : null;
}

export function Accueil() {
  const { store, membre, maintenant, naviguer, celebrer } = useApp();
  // Surprise : 7 touches sur l'arche en moins de 3 secondes, les animaux défilent deux par deux.
  const touches = useRef([]);
  const toucherArche = () => {
    const t = Date.now();
    touches.current = [...touches.current.filter((x) => t - x < 3000), t];
    if (touches.current.length >= 7) { touches.current = []; celebrer('arc'); }
  };
  const liturgie = tempsLiturgique(maintenant);
  const evenements = evenementsVisibles(membre, store.evenements());
  const recents = evenements.filter((e) => maintenant - new Date(e.debut) <= JOUR && new Date(e.debut) <= maintenant);
  return html`<${EnTete} mention=${liturgie.fete ?? liturgie.libelle} onArche=${toucherArche} avant=${html`<${PortraitBebe} />`} />
    <div class="pile-large">
      <${GrapheJournee} />
      <${CarteFete} />
      <${CarteConsignes} />
      <div class="pile">
        ${peutVoir(membre, 'repas') ? html`<${CarteRepas} evenements=${evenements} />` : null}
        ${peutVoir(membre, 'sommeil') ? html`<${CarteSommeil} evenements=${evenements} />` : null}
        ${peutVoir(membre, 'couches') ? html`<${CarteCouche} evenements=${evenements} />` : null}
        ${peutVoir(membre, 'repas') ? html`<${CarteReserve} />` : null}
        ${peutVoir(membre, 'sante') ? html`<${CartesSante} />` : null}
      </div>
      <section class="pile">
        <div class="rangee-espacee">
          <h2 class="titre-section">Dernières 24 heures</h2>
          <button type="button" class="bouton-lien" onClick=${() => naviguer('/journal')}>Tout le journal</button>
        </div>
        <${Resume} evenements=${evenements} />
        ${recents.length
          ? html`<div class="encadre" style="padding-top:4px;padding-bottom:4px">${recents.map((e) => html`<${LigneNote} key=${e.id} evt=${e} />`)}</div>`
          : html`<div class="vide"><${Animal} nom="ourson" taille=${72} /><p>Rien de noté pour l'instant. Touchez Biberon pour commencer.</p></div>`}
      </section>
      <${CarteVerset} />
      <${CartePriere} />
      <${ComptesARebours} />
    </div>`;
}

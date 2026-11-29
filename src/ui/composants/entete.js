import { html, useRef } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { ageDe, formatAge } from '../../core/temps.js';
import { Arche } from '../illustrations/arche.js';
import { Vagues, Etoiles } from '../illustrations/decor.js';
import { Animal } from '../illustrations/animaux.js';
import { Avatar } from './avatar.js';
import { Retour, Auto, LuneTrait, Soleil } from './icones.js';

const SUIVANT_NUIT = { auto: 'nuit', nuit: 'jour', jour: 'auto' };
const LIBELLE_NUIT = { auto: 'Mode nuit automatique', nuit: 'Mode nuit activé', jour: 'Mode jour forcé' };

export function BoutonNuit() {
  const { store, reglages, executer } = useApp();
  const mode = reglages.mode_nuit ?? 'auto';
  const Icone = { auto: Auto, nuit: LuneTrait, jour: Soleil }[mode];
  return html`<button type="button" class="bouton-rond" aria-label=${`${LIBELLE_NUIT[mode]}. Toucher pour changer.`}
    onClick=${() => executer(store.enregistrerReglages({ mode_nuit: SUIVANT_NUIT[mode] }))}><${Icone} /></button>`;
}

// L'en-tête de l'accueil : l'arche sur les vagues, le prénom et l'âge.
export function EnTete({ mention = null, onArche = null }) {
  const { enfant, membre, maintenant, ouvrirMenu } = useApp();
  const age = formatAge(ageDe(enfant.date_naissance, maintenant));
  return html`<header class="entete">
    <div class="ciel-nuit"><${Etoiles} /></div>
    <div class="entete-haut">
      <button type="button" class="bouton-rond" style="width:52px;height:52px" aria-label=${`Menu — ${membre?.nom_affiche ?? ''}`} onClick=${ouvrirMenu}>
        <${Avatar} membre=${membre} taille=${44} />
      </button>
      <${BoutonNuit} />
    </div>
    <div class="entete-scene">
      <div class="tangue"><${Arche} taille=${210} onClick=${onArche} /></div>
      <${Vagues} />
    </div>
    <h1>${enfant.prenom}</h1>
    <p class="entete-age">${age}</p>
    ${mention ? html`<p class="entete-liturgie">${mention}</p>` : null}
  </header>`;
}

// L'en-tête des autres écrans : retour, titre, animal de la partie.
export function EnteteEcran({ titre, section = null, animal = null, retour = '/' }) {
  const { naviguer } = useApp();
  const revenir = () => (history.length > 1 && retour === '/' ? history.back() : naviguer(retour));
  return html`<header class=${`entete-ecran${section ? ` section-${section}` : ''}`}>
    <button type="button" class="bouton-rond" aria-label="Retour" onClick=${revenir}><${Retour} /></button>
    <h1>${titre}</h1>
    ${animal ? html`<span class="carte-badge" style="width:48px;height:48px"><${Animal} nom=${animal} taille=${40} /></span>` : null}
  </header>`;
}

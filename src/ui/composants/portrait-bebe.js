import { html, useState, useEffect } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { ageDe, cleJour, formatDuree } from '../../core/temps.js';
import { statsJour } from '../../core/stats.js';
import { moyennesSemaine } from '../../core/journee.js';
import { formatNombre } from '../../core/nombres.js';
import { peutVoir, peutGerer, evenementsVisibles } from '../../core/droits.js';
import { etatDents } from '../../core/premieres.js';
import { stadeBebe, dentsVisibles, APPARENCE_PAR_DEFAUT, CHOIX_APPARENCE } from '../../core/bebe.js';
import { Bebe } from '../illustrations/bebe.js';

function Coeurs() {
  return html`<div class="coeurs" aria-hidden="true">
    ${[[-56, 0], [52, 0.15], [-20, 0.3], [28, 0.45], [-40, 0.6]].map(([x, d]) => html`<svg class="coeur" viewBox="0 0 20 18" width="18" height="16"
      style=${`left:calc(50% + ${x}px);animation-delay:${d}s`}><path d="M10 17 C2 11 0 7 3 3.5 C5.5 0.8 9 1.8 10 4.5 C11 1.8 14.5 0.8 17 3.5 C20 7 18 11 10 17 Z" fill="var(--sante)" /></svg>`)}
  </div>`;
}

function Bulle({ classe, etiquette, valeur, detail, onClick }) {
  const contenu = html`<span class="bulle-etiquette">${etiquette}</span><span class="bulle-valeur">${valeur}</span>${detail ? html`<span class="bulle-detail">${detail}</span>` : null}`;
  return onClick
    ? html`<button type="button" class=${`bulle-info ${classe}`} onClick=${onClick}>${contenu}</button>`
    : html`<div class=${`bulle-info ${classe}`}>${contenu}</div>`;
}

function Personnalisation({ apparence, onChange, onFermer, fille }) {
  const libelles = { peau: 'Peau', cheveux: 'Cheveux', yeux: 'Yeux', tenue: 'Pyjama' };
  return html`<div class="voile" onClick=${onFermer}></div>
  <div class="feuille pile" role="dialog" aria-modal="true" aria-label="Personnaliser le bébé">
    <div class="feuille-poignee"></div>
    <h2>Personnaliser</h2>
    ${Object.entries(CHOIX_APPARENCE).map(([cle, choix]) => html`<div class="champ" key=${cle}>
      <span class="etiquette">${libelles[cle]}</span>
      <div class="nuancier" role="group" aria-label=${libelles[cle]}>
        ${choix.map(([nom, couleur]) => html`<button type="button" class="pastille-couleur" aria-label=${nom} aria-pressed=${apparence[cle] === couleur ? 'true' : 'false'}
          style=${`background:${couleur}`} onClick=${() => onChange({ ...apparence, [cle]: couleur })}></button>`)}
      </div>
    </div>`)}
    <button type="button" class="bouton-principal" onClick=${onFermer}>${fille ? "C'est elle" : "C'est lui"}</button>
  </div>`;
}

// Le portrait du bébé en haut de l'accueil : il grandit avec l'âge, ses mesures l'entourent, il rit quand on touche sa tête.
export function PortraitBebe() {
  const { store, enfant, membre, maintenant, naviguer, executer } = useApp();
  const [rit, setRit] = useState(false);
  const [reglage, setReglage] = useState(false);
  useEffect(() => {
    if (!rit) return undefined;
    const t = setTimeout(() => setRit(false), 1900);
    return () => clearTimeout(t);
  }, [rit]);

  const evenements = store.evenements();
  const age = ageDe(enfant.date_naissance, maintenant);
  const apparence = { ...APPARENCE_PAR_DEFAUT, ...(enfant.apparence ?? {}) };
  const dents = etatDents(evenements);
  const visibles = evenementsVisibles(membre, evenements);
  const jour = statsJour(visibles, cleJour(maintenant), maintenant);
  const semaine = moyennesSemaine(visibles, maintenant);
  const voirRepas = peutVoir(membre, 'repas');
  const voirSommeil = peutVoir(membre, 'sommeil');
  const duree = (min) => (min ? formatDuree(new Date(0), new Date(min * 60000)) : '—');
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const detailLait = [jour.biberons.nombre ? pluriel(jour.biberons.nombre, 'biberon') : null, jour.tetees.nombre ? pluriel(jour.tetees.nombre, 'tétée') : null].filter(Boolean).join(' · ') || 'rien encore';

  return html`<section class="portrait" aria-label=${`Portrait de ${enfant.prenom}`}>
    <div class="portrait-scene">
      ${rit ? html`<p class="portrait-nom" aria-live="polite">${enfant.prenom}<span>hi hi hi</span></p>` : null}
      ${rit ? html`<${Coeurs} />` : null}
      <${Bebe} stade=${stadeBebe(age.mois)} apparence=${apparence} rit=${rit} dents=${dentsVisibles(new Set(dents.keys()))}
        onTete=${() => setRit(true)} nom=${enfant.prenom} />
      ${voirRepas ? html`<${Bulle} classe="bulle-age" etiquette="Lait du jour" valeur=${`${jour.biberons.totalMl} ml`} detail=${detailLait}
        onClick=${() => naviguer('/stats')} />` : null}
      ${voirRepas ? html`<${Bulle} classe="bulle-taille" etiquette="Solides du jour" valeur=${`${formatNombre(jour.solides.grammes)} g`}
        detail=${jour.solides.nombre ? pluriel(jour.solides.nombre, 'repas').replace('repass', 'repas') : 'rien encore'} onClick=${() => naviguer('/stats')} />` : null}
      ${voirRepas ? html`<${Bulle} classe="bulle-poids" etiquette=${semaine.semaineDerniere ? 'Sem. dernière' : 'Moy. semaine'} valeur=${`${semaine.mlJour} ml`}
        detail=${`+ ${formatNombre(semaine.gJour)} g / jour`} onClick=${() => naviguer('/stats')} />` : null}
      ${voirSommeil ? html`<${Bulle} classe="bulle-dents" etiquette="Sommeil moyen" valeur=${duree(semaine.sommeilMinJour)}
        detail="par jour" onClick=${() => naviguer('/stats')} />` : null}
    </div>
    ${peutGerer(membre) ? html`<button type="button" class="bouton-lien portrait-perso" onClick=${() => setReglage(true)}>Personnaliser</button>` : null}
    ${reglage ? html`<${Personnalisation} apparence=${apparence} fille=${enfant.sexe === 'F'}
      onChange=${(a) => executer(store.enregistrerEnfant({ ...enfant, apparence: a }))} onFermer=${() => setReglage(false)} />` : null}
  </section>`;
}

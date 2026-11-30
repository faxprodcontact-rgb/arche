import { html, useState, useEffect } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { ageDe } from '../../core/temps.js';
import { formatNombre } from '../../core/nombres.js';
import { peutVoir, peutGerer } from '../../core/droits.js';
import { etatDents } from '../../core/premieres.js';
import { stadeBebe, mesuresRecentes, dentsVisibles, APPARENCE_PAR_DEFAUT, CHOIX_APPARENCE } from '../../core/bebe.js';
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
  const mesures = mesuresRecentes(evenements);
  const dents = etatDents(evenements);
  const voirCroissance = peutVoir(membre, 'croissance');
  const voirDents = peutVoir(membre, 'premieres_fois');

  const ans = Math.floor(age.mois / 12);
  const valeurAge = age.mois === 0 ? `${age.jours} j` : ans >= 2 ? `${ans} ans` : `${age.mois} mois`;
  const detailAge = age.mois === 0 ? null : ans >= 2 ? null : age.jours ? `et ${age.jours} jour${age.jours > 1 ? 's' : ''}` : 'tout rond';

  return html`<section class="portrait" aria-label=${`Portrait de ${enfant.prenom}`}>
    <div class="portrait-scene">
      ${rit ? html`<p class="portrait-nom" aria-live="polite">${enfant.prenom}<span>hi hi hi</span></p>` : null}
      ${rit ? html`<${Coeurs} />` : null}
      <${Bebe} stade=${stadeBebe(age.mois)} apparence=${apparence} rit=${rit} dents=${dentsVisibles(new Set(dents.keys()))}
        onTete=${() => setRit(true)} nom=${enfant.prenom} />
      <${Bulle} classe="bulle-age" etiquette="Âge" valeur=${valeurAge} detail=${detailAge} />
      ${voirCroissance ? html`<${Bulle} classe="bulle-taille" etiquette="Taille" valeur=${mesures.taille_cm != null ? `${formatNombre(mesures.taille_cm)} cm` : '—'}
        onClick=${() => naviguer('/croissance')} />` : null}
      ${voirCroissance ? html`<${Bulle} classe="bulle-poids" etiquette="Poids" valeur=${mesures.poids_kg != null ? `${formatNombre(mesures.poids_kg, 2)} kg` : '—'}
        onClick=${() => naviguer('/croissance')} />` : null}
      ${voirDents ? html`<${Bulle} classe="bulle-dents" etiquette="Dents" valeur=${String(dents.size)} detail=${dents.size ? null : 'pas encore'}
        onClick=${() => naviguer('/dents')} />` : null}
    </div>
    ${peutGerer(membre) ? html`<button type="button" class="bouton-lien portrait-perso" onClick=${() => setReglage(true)}>Personnaliser</button>` : null}
    ${reglage ? html`<${Personnalisation} apparence=${apparence} fille=${enfant.sexe === 'F'}
      onChange=${(a) => executer(store.enregistrerEnfant({ ...enfant, apparence: a }))} onFermer=${() => setReglage(false)} />` : null}
  </section>`;
}

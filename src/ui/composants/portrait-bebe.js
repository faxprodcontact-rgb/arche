import { html, useState, useEffect } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { ageDe, cleJour, formatDuree } from '../../core/temps.js';
import { statsJour } from '../../core/stats.js';
import { moyennesSemaine, listeJour, tableauSemaine, sommeilDuJour } from '../../core/journee.js';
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

const JOURS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const jourCourt = (cle) => { const [a, m, j] = cle.split('-').map(Number); const d = new Date(a, m - 1, j); return `${JOURS[d.getDay()]} ${j}/${m}`; };
const hm = (min) => (min ? formatDuree(new Date(0), new Date(min * 60000)) : '—');

// Les tableaux qui s'ouvrent depuis les rectangles : le détail du jour, ou la semaine jour par jour.
function Tableau({ type, evenements, maintenant, onFermer }) {
  const cle = cleJour(maintenant);
  let titre;
  let tete;
  let lignes;
  let pied;
  let enCours = [];
  if (type === 'lait' || type === 'tire' || type === 'solides') {
    const source = { lait: 'biberon', tire: 'pot_lait', solides: 'repas' }[type];
    const unite = type === 'solides' ? 'g' : 'ml';
    const liste = listeJour(evenements, source, cle);
    titre = { lait: 'Lait bu aujourd\'hui', tire: 'Lait tiré aujourd\'hui', solides: 'Repas solides aujourd\'hui' }[type];
    tete = type === 'solides' ? ['Heure', 'Aliments', 'Quantité'] : ['Heure', 'Quantité'];
    lignes = liste.map((l) => (type === 'solides' ? [l.heure, l.detail, l.quantite ? `${formatNombre(l.quantite)} g` : '—'] : [l.heure, `${l.quantite} ${unite}`]));
    const total = liste.reduce((t, l) => t + l.quantite, 0);
    pied = type === 'solides' ? ['Total', '', `${formatNombre(total)} g`] : ['Total', `${total} ${unite}`];
    if (!liste.length) lignes = [[type === 'solides' ? 'Aucun repas solide noté depuis 0 h.' : type === 'tire' ? 'Aucun tirage noté depuis 0 h.' : 'Aucun biberon noté depuis 0 h.']];
  } else if (type === 'sommeilJour') {
    const s = sommeilDuJour(evenements, cle, maintenant);
    titre = "Sommeil d'aujourd'hui";
    tete = ['', 'De', 'À', 'Durée'];
    lignes = s.lignes.map((l) => [l.type === 'nuit' ? 'Nuit' : 'Sieste', l.debut, l.fin ?? 'en cours', hm(l.minutes)]);
    enCours = s.lignes.map((l) => l.enCours);
    pied = ['Total', '', '', hm(s.totalMin)];
    if (!lignes.length) lignes = [['Aucun sommeil noté depuis hier soir.']];
  } else {
    const t = tableauSemaine(evenements, maintenant);
    const libelle = (l) => (l.enCours ? html`${jourCourt(l.cle)}<span class="tableau-note">en cours</span>` : jourCourt(l.cle));
    enCours = t.lignes.map((l) => l.enCours);
    if (type === 'semaine') {
      titre = t.semaineDerniere ? 'La semaine dernière' : 'Cette semaine';
      tete = ['Jour', 'Lait', 'Solides', 'Tiré'];
      lignes = t.lignes.map((l) => [libelle(l), `${l.ml} ml`, `${formatNombre(l.g)} g`, `${l.tire} ml`]);
      pied = ['Moyenne', `${t.moyenne.ml} ml`, `${formatNombre(t.moyenne.g)} g`, `${t.moyenne.tire} ml`];
    } else {
      titre = t.semaineDerniere ? 'Sommeil, la semaine dernière' : 'Sommeil cette semaine';
      tete = ['Jour', 'Nuit', 'Siestes', 'Total'];
      lignes = t.lignes.map((l) => [libelle(l), hm(l.sommeil.nuit), hm(l.sommeil.siestes), hm(l.sommeil.nuit + l.sommeil.siestes)]);
      pied = ['Moyenne', hm(t.moyenne.nuit), hm(t.moyenne.siestes), hm(t.moyenne.nuit + t.moyenne.siestes)];
    }
  }
  return html`<div class="voile" onClick=${onFermer}></div>
  <div class="feuille pile" role="dialog" aria-modal="true" aria-label=${titre}>
    <div class="feuille-poignee"></div>
    <h2>${titre}</h2>
    <table class=${`tableau${type === 'solides' ? ' tableau-solides' : ''}`}>
      <thead><tr>${tete.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
      <tbody>${lignes.map((l, i) => html`<tr class=${enCours[i] ? 'en-cours' : null}>
        ${l.length === 1 ? html`<td colspan=${tete.length} class="doux">${l[0]}</td>` : l.map((c) => html`<td>${c}</td>`)}</tr>`)}</tbody>
      ${pied && lignes[0]?.length > 1 ? html`<tfoot><tr>${pied.map((c) => html`<td>${c}</td>`)}</tr></tfoot>` : null}
    </table>
    ${type === 'semaine' || type === 'sommeil' ? html`<p class="petit doux">La moyenne compte seulement les jours terminés.</p>` : null}
    ${type === 'sommeilJour' ? html`<p class="petit doux">La nuit comptée est celle d'hier soir à ce matin ; celle de ce soir comptera pour demain.</p>` : null}
    <button type="button" class="bouton" onClick=${onFermer}>Fermer</button>
  </div>`;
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
  const [tableau, setTableau] = useState(null);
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
  const dodo = sommeilDuJour(visibles, cleJour(maintenant), maintenant);
  const voirRepas = peutVoir(membre, 'repas');
  const voirSommeil = peutVoir(membre, 'sommeil');
  const duree = (min) => (min ? formatDuree(new Date(0), new Date(min * 60000)) : '—');
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const detailLait = jour.biberons.nombre ? pluriel(jour.biberons.nombre, 'biberon') : 'rien encore';

  return html`<section class="portrait" aria-label=${`Portrait de ${enfant.prenom}`}>
    <div class="portrait-scene">
      ${rit ? html`<p class="portrait-nom" aria-live="polite">${enfant.prenom}<span>hi hi hi</span></p>` : null}
      ${rit ? html`<${Coeurs} />` : null}
      <${Bebe} stade=${stadeBebe(age.mois)} apparence=${apparence} rit=${rit} dents=${dentsVisibles(new Set(dents.keys()))}
        onTete=${() => setRit(true)} nom=${enfant.prenom} />
      ${voirRepas ? html`<${Bulle} classe="bulle-g1" etiquette="Lait tiré" valeur=${`${jour.laitTireMl} ml`}
        detail=${`moy. ${semaine.tireJour} ml / j`} onClick=${() => setTableau('tire')} />` : null}
      ${voirRepas ? html`<${Bulle} classe="bulle-g2" etiquette="Lait du jour" valeur=${`${jour.biberons.totalMl} ml`} detail=${detailLait}
        onClick=${() => setTableau('lait')} />` : null}
      ${voirRepas ? html`<${Bulle} classe="bulle-g3" etiquette="Solides du jour" valeur=${`${formatNombre(jour.solides.grammes)} g`}
        detail=${jour.solides.nombre ? `${jour.solides.nombre} repas` : 'rien encore'} onClick=${() => setTableau('solides')} />` : null}
      ${voirRepas ? html`<${Bulle} classe="bulle-d1" etiquette=${semaine.semaineDerniere ? 'Sem. dernière' : 'Moy. semaine'} valeur=${`${semaine.mlJour} ml`}
        detail=${`+ ${formatNombre(semaine.gJour)} g / jour`} onClick=${() => setTableau('semaine')} />` : null}
      ${voirSommeil ? html`<${Bulle} classe="bulle-d2" etiquette="Dodo du jour" valeur=${duree(dodo.totalMin)}
        detail=${dodo.nuitMin ? `nuit ${duree(dodo.nuitMin)}` : 'nuit non notée'} onClick=${() => setTableau('sommeilJour')} />` : null}
      ${voirSommeil ? html`<${Bulle} classe="bulle-d3" etiquette="Sommeil moyen" valeur=${duree(semaine.sommeilMinJour)}
        detail="par jour" onClick=${() => setTableau('sommeil')} />` : null}
    </div>
    ${peutGerer(membre) ? html`<button type="button" class="bouton-lien portrait-perso" onClick=${() => setReglage(true)}>Personnaliser</button>` : null}
    ${tableau ? html`<${Tableau} type=${tableau} evenements=${visibles} maintenant=${maintenant} onFermer=${() => setTableau(null)} />` : null}
    ${reglage ? html`<${Personnalisation} apparence=${apparence} fille=${enfant.sexe === 'F'}
      onChange=${(a) => executer(store.enregistrerEnfant({ ...enfant, apparence: a }))} onFermer=${() => setReglage(false)} />` : null}
  </section>`;
}

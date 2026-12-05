import { html, useState, useEffect } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { ageDe, cleJour, formatDuree, jourDecale, libelleJour, libelleSemaine } from '../../core/temps.js';
import { statsJour } from '../../core/stats.js';
import { moyennesSemaine, listeJour, tableauSemaine, sommeilDuJour } from '../../core/journee.js';
import { formatNombre } from '../../core/nombres.js';
import { peutVoir, peutGerer, evenementsVisibles } from '../../core/droits.js';
import { etatDents } from '../../core/premieres.js';
import { stadeBebe, dentsVisibles, APPARENCE_PAR_DEFAUT, CHOIX_APPARENCE } from '../../core/bebe.js';
import { Bebe } from '../illustrations/bebe.js';
import { NavPeriode } from './navigation-periode.js';

function Coeurs() {
  return html`<div class="coeurs" aria-hidden="true">
    ${[[-56, 0], [52, 0.15], [-20, 0.3], [28, 0.45], [-40, 0.6]].map(([x, d]) => html`<svg class="coeur" viewBox="0 0 20 18" width="18" height="16"
      style=${`left:calc(50% + ${x}px);animation-delay:${d}s`}><path d="M10 17 C2 11 0 7 3 3.5 C5.5 0.8 9 1.8 10 4.5 C11 1.8 14.5 0.8 17 3.5 C20 7 18 11 10 17 Z" fill="var(--sante)" /></svg>`)}
  </div>`;
}

// Un rectangle autour du bébé. Touché, il ouvre son tableau.
function Bulle({ classe, etiquette, onClick, children }) {
  const contenu = html`<span class="bulle-etiquette">${etiquette}</span>${children}`;
  return onClick
    ? html`<button type="button" class=${`bulle-info ${classe}`} onClick=${onClick}>${contenu}</button>`
    : html`<div class=${`bulle-info ${classe}`}>${contenu}</div>`;
}

// Total en petit, siestes en grand, nuit en dessous : on distingue les deux d'un coup d'œil.
function DetailSommeil({ total, siestes, nuit, parJour = false }) {
  return html`<span class="bulle-total">${total}${parJour ? ' / jour' : ' en tout'}</span>
    <span class="bulle-sommeil"><span class="bulle-mot">Siestes</span><span class="bulle-valeur">${siestes}</span></span>
    <span class="bulle-sommeil bulle-nuit"><span class="bulle-mot">Nuit</span><span>${nuit}</span></span>`;
}

const JOURS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const jourCourt = (cle) => { const [a, m, j] = cle.split('-').map(Number); const d = new Date(a, m - 1, j); return `${JOURS[d.getDay()]} ${j}/${m}`; };
const hm = (min) => (min ? formatDuree(new Date(0), new Date(min * 60000)) : '—');

const TYPES_JOUR = ['lait', 'tire', 'solides', 'sommeilJour'];
const TITRES = {
  lait: 'Lait bu', tire: 'Lait tiré', solides: 'Repas solides', sommeilJour: 'Sommeil',
  semaine: 'Lait et solides', sommeil: 'Sommeil', tireSemaine: 'Lait tiré',
};

// Les tableaux qui s'ouvrent depuis les rectangles : un jour (avec les jours d'avant) ou une semaine (avec les semaines d'avant).
function Tableau({ type, evenements, maintenant, naissance, onFermer }) {
  const [recul, setRecul] = useState(0);
  const parJour = TYPES_JOUR.includes(type);
  const aujourdhui = cleJour(maintenant);
  const cle = jourDecale(aujourdhui, -recul);
  let periode;
  let peutReculer;
  let tete;
  let lignes;
  let pied = null;
  let note = null;
  let enCours = [];
  if (parJour) {
    periode = libelleJour(cle, maintenant);
    peutReculer = !naissance || cle > naissance;
    const vide = recul === 0 ? 'depuis 0 h' : 'ce jour-là';
    if (type === 'sommeilJour') {
      const s = sommeilDuJour(evenements, cle, maintenant);
      tete = ['', 'De', 'À', 'Durée'];
      lignes = s.lignes.map((l) => [l.type === 'nuit' ? 'Nuit' : 'Sieste', l.debut, l.fin ?? 'en cours', hm(l.minutes)]);
      enCours = s.lignes.map((l) => l.enCours);
      pied = ['Total', '', '', hm(s.totalMin)];
      if (!lignes.length) lignes = [[recul === 0 ? 'Aucun sommeil noté depuis hier soir.' : 'Aucun sommeil noté ce jour-là.']];
      note = recul === 0 ? "La nuit comptée est celle d'hier soir à ce matin ; celle de ce soir comptera pour demain." : 'La nuit comptée est celle qui a commencé la veille au soir.';
    } else {
      const source = { lait: 'biberon', tire: 'pot_lait', solides: 'repas' }[type];
      const unite = type === 'solides' ? 'g' : 'ml';
      const liste = listeJour(evenements, source, cle);
      tete = type === 'solides' ? ['Heure', 'Aliments', 'Quantité'] : ['Heure', 'Quantité'];
      lignes = liste.map((l) => (type === 'solides' ? [l.heure, l.detail, l.quantite ? `${formatNombre(l.quantite)} g` : '—'] : [l.heure, `${l.quantite} ${unite}`]));
      const total = liste.reduce((t, l) => t + l.quantite, 0);
      pied = type === 'solides' ? ['Total', '', `${formatNombre(total)} g`] : ['Total', `${total} ${unite}`];
      const quoi = { lait: 'Aucun biberon noté', tire: 'Aucun tirage noté', solides: 'Aucun repas solide noté' }[type];
      if (!liste.length) lignes = [[`${quoi} ${vide}.`]];
    }
  } else {
    const t = tableauSemaine(evenements, maintenant, { recul, naissance });
    periode = recul === 0 ? (t.semaineDerniere ? 'La semaine dernière' : 'Cette semaine') : libelleSemaine(t.lundi, maintenant);
    peutReculer = t.peutReculer;
    const libelle = (l) => (l.enCours ? html`${jourCourt(l.cle)}<span class="tableau-note">en cours</span>` : jourCourt(l.cle));
    enCours = t.lignes.map((l) => l.enCours);
    if (type === 'semaine') {
      tete = ['Jour', 'Lait', 'Solides'];
      lignes = t.lignes.map((l) => [libelle(l), `${l.ml} ml`, `${formatNombre(l.g)} g`]);
      pied = ['Moyenne', `${t.moyenne.ml} ml`, `${formatNombre(t.moyenne.g)} g`];
    } else if (type === 'tireSemaine') {
      tete = ['Jour', 'Lait tiré'];
      lignes = t.lignes.map((l) => [libelle(l), `${l.tire} ml`]);
      pied = ['Moyenne', `${t.moyenne.tire} ml`];
    } else {
      tete = ['Jour', 'Siestes', 'Nuit', 'Total'];
      lignes = t.lignes.map((l) => [libelle(l), hm(l.sommeil.siestes), hm(l.sommeil.nuit), hm(l.sommeil.nuit + l.sommeil.siestes)]);
      pied = ['Moyenne', hm(t.moyenne.siestes), hm(t.moyenne.nuit), hm(t.moyenne.nuit + t.moyenne.siestes)];
    }
    if (!lignes.length) lignes = [['Pas encore de jour terminé cette semaine-là.']];
    note = type === 'sommeil'
      ? 'Chaque jour compte la nuit de la veille au soir et ses siestes. La moyenne compte seulement les jours terminés.'
      : 'La moyenne compte seulement les jours terminés.';
  }
  const titre = TITRES[type];
  return html`<div class="voile" onClick=${onFermer}></div>
  <div class="feuille pile" role="dialog" aria-modal="true" aria-label=${`${titre}, ${periode}`}>
    <div class="feuille-poignee"></div>
    <p class="feuille-sur-titre">${titre}</p>
    <${NavPeriode} titre=${periode} unite=${parJour ? 'Jour' : 'Semaine'} peutReculer=${peutReculer} peutAvancer=${recul > 0}
      onReculer=${() => peutReculer && setRecul(recul + 1)} onAvancer=${() => recul > 0 && setRecul(recul - 1)}
      onRevenir=${recul > 0 ? () => setRecul(0) : null} />
    <table class=${`tableau${type === 'solides' ? ' tableau-solides' : ''}`}>
      <thead><tr>${tete.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
      <tbody>${lignes.map((l, i) => html`<tr class=${enCours[i] ? 'en-cours' : null}>
        ${l.length === 1 ? html`<td colspan=${tete.length} class="doux">${l[0]}</td>` : l.map((c) => html`<td>${c}</td>`)}</tr>`)}</tbody>
      ${pied && lignes[0]?.length > 1 ? html`<tfoot><tr>${pied.map((c) => html`<td>${c}</td>`)}</tr></tfoot>` : null}
    </table>
    ${note ? html`<p class="petit doux">${note}</p>` : null}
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

// Le portrait du bébé en haut de l'accueil : les moyennes au-dessus, la journée de chaque côté, le lait tiré en dessous.
// Il grandit avec l'âge et rit quand on touche sa tête.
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
  const aujourdhui = cleJour(maintenant);
  const jour = statsJour(visibles, aujourdhui, maintenant);
  const semaine = moyennesSemaine(visibles, maintenant);
  const dodo = sommeilDuJour(visibles, aujourdhui, maintenant);
  const voirRepas = peutVoir(membre, 'repas');
  const voirSommeil = peutVoir(membre, 'sommeil');
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const nbTirages = visibles.filter((e) => e.type === 'pot_lait' && !e.supprime_le && cleJour(new Date(e.debut)) === aujourdhui).length;
  const ouvrir = (type) => () => setTableau(type);
  const moyennes = semaine.semaineDerniere ? 'Moyennes de la semaine dernière' : 'Moyennes de la semaine';

  return html`<section class="portrait" aria-label=${`Portrait de ${enfant.prenom}`}>
    <div class="portrait-scene">
      ${voirRepas || voirSommeil ? html`<div class="portrait-haut" role="group" aria-label=${moyennes}>
        <p class="portrait-rangee-titre">${moyennes}</p>
        <div class="portrait-rangee">
          ${voirRepas ? html`<${Bulle} classe="bulle-moyenne bulle-h1" etiquette="Lait + solides" onClick=${ouvrir('semaine')}>
            <span class="bulle-valeur">${semaine.mlJour} ml</span>
            <span class="bulle-detail">+ ${formatNombre(semaine.gJour)} g de solides / jour</span><//>` : null}
          ${voirSommeil ? html`<${Bulle} classe="bulle-moyenne bulle-h2" etiquette="Sommeil moyen" onClick=${ouvrir('sommeil')}>
            <${DetailSommeil} total=${hm(semaine.sommeilMinJour)} siestes=${hm(semaine.siestesMinJour)} nuit=${hm(semaine.nuitMinJour)} parJour=${true} /><//>` : null}
        </div>
      </div>` : null}
      <div class="portrait-milieu">
        <div class="portrait-cote">
          ${voirRepas ? html`<${Bulle} classe="bulle-g1" etiquette="Lait du jour" onClick=${ouvrir('lait')}>
            <span class="bulle-valeur">${jour.biberons.totalMl} ml</span>
            <span class="bulle-detail">${jour.biberons.nombre ? pluriel(jour.biberons.nombre, 'biberon') : 'rien encore'}</span><//>` : null}
          ${voirRepas ? html`<${Bulle} classe="bulle-g2" etiquette="Solides du jour" onClick=${ouvrir('solides')}>
            <span class="bulle-valeur">${formatNombre(jour.solides.grammes)} g</span>
            <span class="bulle-detail">${jour.solides.nombre ? `${jour.solides.nombre} repas` : 'rien encore'}</span><//>` : null}
        </div>
        <div class="portrait-bebe">
          ${rit ? html`<p class="portrait-nom" aria-live="polite">${enfant.prenom}<span>hi hi hi</span></p>` : null}
          ${rit ? html`<${Coeurs} />` : null}
          <${Bebe} stade=${stadeBebe(age.mois)} apparence=${apparence} rit=${rit} dents=${dentsVisibles(new Set(dents.keys()))}
            onTete=${() => setRit(true)} nom=${enfant.prenom} />
        </div>
        <div class="portrait-cote">
          ${voirSommeil ? html`<${Bulle} classe="bulle-d1" etiquette="Dodo du jour" onClick=${ouvrir('sommeilJour')}>
            <${DetailSommeil} total=${hm(dodo.totalMin)} siestes=${hm(dodo.siestesMin)} nuit=${hm(dodo.nuitMin)} /><//>` : null}
        </div>
      </div>
      ${voirRepas ? html`<div class="portrait-rangee portrait-bas">
        <${Bulle} classe="bulle-b1" etiquette="Lait tiré" onClick=${ouvrir('tire')}>
          <span class="bulle-valeur">${jour.laitTireMl} ml</span>
          <span class="bulle-detail">${nbTirages ? `aujourd'hui, ${pluriel(nbTirages, 'tirage')}` : "rien aujourd'hui"}</span><//>
        <${Bulle} classe="bulle-moyenne bulle-b2" etiquette="Tiré, moyenne" onClick=${ouvrir('tireSemaine')}>
          <span class="bulle-valeur">${semaine.tireJour} ml</span>
          <span class="bulle-detail">par jour, ${semaine.semaineDerniere ? 'sem. dernière' : 'cette semaine'}</span><//>
      </div>` : null}
    </div>
    ${peutGerer(membre) ? html`<button type="button" class="bouton-lien portrait-perso" onClick=${() => setReglage(true)}>Personnaliser</button>` : null}
    ${tableau ? html`<${Tableau} type=${tableau} evenements=${visibles} maintenant=${maintenant} naissance=${enfant.date_naissance} onFermer=${() => setTableau(null)} />` : null}
    ${reglage ? html`<${Personnalisation} apparence=${apparence} fille=${enfant.sexe === 'F'}
      onChange=${(a) => executer(store.enregistrerEnfant({ ...enfant, apparence: a }))} onFermer=${() => setReglage(false)} />` : null}
  </section>`;
}

import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { statsJour, statsSemaine, statsMois } from '../../core/stats.js';
import { cleJour, debutDuJour, formatDuree } from '../../core/temps.js';
import { formatNombre } from '../../core/nombres.js';
import { peutVoir, evenementsVisibles } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { Histogramme } from '../composants/histogramme.js';
import { Retour, Chevron } from '../composants/icones.js';

const JOURS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const NOMS_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const duree = (min) => (min ? formatDuree(new Date(0), new Date(min * 60000)) : '0 min');
const heures = (min) => (min ? `${Math.round(min / 6) / 10}`.replace('.', ',') : '0');
const decaler = (cle, n) => { const d = debutDuJour(cle); return cleJour(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
const titreJour = (cle, aujourdhui) => {
  if (cle === aujourdhui) return "Aujourd'hui";
  if (cle === decaler(aujourdhui, -1)) return 'Hier';
  const d = debutDuJour(cle);
  return `${NOMS_JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
};

function Ligne({ libelle, valeur, detail }) {
  return html`<div class="rangee-espacee" style="padding:12px 0;border-bottom:1px solid var(--trait)">
    <span class="doux" style="font-weight: 600">${libelle}</span>
    <span style="text-align:right"><strong style="font-size:19px">${valeur}</strong>${detail ? html`<span class="petit doux" style="display:block">${detail}</span>` : null}</span>
  </div>`;
}

function Navigation({ libelle, unite, onAvant, onApres, apresPossible }) {
  return html`<div class="rangee-espacee">
    <button type="button" class="bouton-rond" aria-label=${`${unite} précédent${unite === "Semaine" ? "e" : ""}`} onClick=${onAvant}><${Retour} /></button>
    <strong style="text-align:center;flex:1">${libelle}</strong>
    <button type="button" class="bouton-rond" aria-label=${`${unite} suivant${unite === "Semaine" ? "e" : ""}`} onClick=${onApres} disabled=${!apresPossible} style=${apresPossible ? '' : 'opacity:.3'}><${Chevron} /></button>
  </div>`;
}

export function Stats() {
  const { store, membre, maintenant } = useApp();
  const evenements = evenementsVisibles(membre, store.evenements());
  const aujourdhui = cleJour(maintenant);
  const [vue, setVue] = useState('jour');
  const [cle, setCle] = useState(aujourdhui);
  const voir = (s) => peutVoir(membre, s);
  const changerVue = (v) => { setVue(v); setCle(aujourdhui); };
  const pas = vue === 'jour' ? 1 : vue === 'semaine' ? 7 : 28;

  let contenu;
  if (vue === 'jour') {
    const s = statsJour(evenements, cle, maintenant);
    contenu = html`<div class="encadre">
      ${voir('repas') ? html`
        <${Ligne} libelle="Biberons" valeur=${`${s.biberons.totalMl} ml`} detail=${s.biberons.nombre ? `${s.biberons.nombre} biberon${s.biberons.nombre > 1 ? 's' : ''} · ${s.biberons.moyenneMl} ml en moyenne` : null} />
        <${Ligne} libelle="Tétées" valeur=${String(s.tetees.nombre)} detail=${s.tetees.nombre ? duree(s.tetees.minutes) : null} />
        <${Ligne} libelle="Entre deux repas" valeur=${s.intervalleMoyenMin ? duree(s.intervalleMoyenMin) : '—'} detail="en moyenne" />
        <${Ligne} libelle="Lait tiré" valeur=${`${s.laitTireMl} ml`} />
        <${Ligne} libelle="Repas solides" valeur=${String(s.solides.nombre)} detail=${s.solides.grammes ? `${formatNombre(s.solides.grammes)} g en tout` : null} />` : null}
      ${voir('sommeil') ? html`
        <${Ligne} libelle="Nuit" valeur=${duree(s.sommeil.nuitMin)} detail="la nuit qui commence ce soir-là" />
        <${Ligne} libelle="Siestes" valeur=${duree(s.sommeil.siestesMin)} />` : null}
      ${voir('couches') ? html`<${Ligne} libelle="Couches" valeur=${String(s.couches)} />` : null}
    </div>`;
  } else if (vue === 'semaine') {
    const s = statsSemaine(evenements, cle, maintenant);
    const barres = (f) => s.jours.map((j) => ({ libelle: JOURS[debutDuJour(j.cle).getDay()], valeur: f(j) }));
    contenu = html`<div class="pile">
      ${voir('repas') ? html`<div class="encadre pile"><h3>Lait bu au biberon</h3><p class="doux">${s.moyennes.mlParJour} ml par jour en moyenne</p>
        <${Histogramme} titre="ml par jour" barres=${barres((j) => j.biberons.totalMl)} couleur="var(--repas-encre)" /></div>` : null}
      ${voir('sommeil') ? html`<div class="encadre pile"><h3>Sommeil</h3><p class="doux">${duree(s.moyennes.sommeilParJour)} par jour en moyenne</p>
        <${Histogramme} titre="heures de sommeil" barres=${barres((j) => j.sommeil.nuitMin + j.sommeil.siestesMin)} format=${heures} couleur="var(--sommeil-encre)" /></div>` : null}
      ${voir('repas') && s.jours.some((j) => j.laitTireMl) ? html`<div class="encadre pile"><h3>Lait tiré</h3><p class="doux">${s.moyennes.laitTireParJour} ml par jour en moyenne</p>
        <${Histogramme} titre="lait tiré" barres=${barres((j) => j.laitTireMl)} couleur="var(--repas-encre)" /></div>` : null}
    </div>`;
  } else {
    const m = statsMois(evenements, cle, maintenant);
    const libelle = (w) => { const d = debutDuJour(w.debut); return `${d.getDate()}/${d.getMonth() + 1}`; };
    contenu = html`<div class="pile">
      ${voir('repas') ? html`<div class="encadre pile"><h3>Lait bu par jour, semaine après semaine</h3>
        <${Histogramme} titre="ml par jour" barres=${m.semaines.map((w) => ({ libelle: libelle(w), valeur: w.moyenneMlJour }))} couleur="var(--repas-encre)" /></div>` : null}
      ${voir('sommeil') ? html`<div class="encadre pile"><h3>Sommeil par jour, semaine après semaine</h3>
        <${Histogramme} titre="heures de sommeil" barres=${m.semaines.map((w) => ({ libelle: libelle(w), valeur: w.moyenneSommeilJour }))} format=${heures} couleur="var(--sommeil-encre)" /></div>` : null}
    </div>`;
  }

  const libelleNav = vue === 'jour' ? titreJour(cle, aujourdhui) : vue === 'semaine' ? `7 jours jusqu'à ${titreJour(cle, aujourdhui).toLowerCase()}` : `4 semaines jusqu'à ${titreJour(cle, aujourdhui).toLowerCase()}`;
  return html`<${EnteteEcran} titre="Statistiques" section="stats" animal="hibou" />
    <div class="pile-large">
      <${Pastilles} etiquette="Période" valeur=${vue} onChange=${changerVue} options=${[{ valeur: 'jour', libelle: 'Jour' }, { valeur: 'semaine', libelle: 'Semaine' }, { valeur: 'mois', libelle: 'Mois' }]} />
      <${Navigation} unite=${{ jour: 'Jour', semaine: 'Semaine', mois: 'Mois' }[vue]} libelle=${libelleNav} onAvant=${() => setCle(decaler(cle, -pas))} onApres=${() => setCle(decaler(cle, pas) > aujourdhui ? aujourdhui : decaler(cle, pas))} apresPossible=${cle < aujourdhui} />
      ${contenu}
      <p class="petit doux">Ces chiffres décrivent ce qui a été noté. Chaque bébé a son rythme : pour toute question, parlez-en à votre médecin.</p>
    </div>`;
}

import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { estFievre, dernierMedicament, rendezVousAAfficher, nomsMedicaments } from '../../core/sante.js';
import { lireNombre, formatNombre } from '../../core/nombres.js';
import { formatIlYa, versSaisieLocale, depuisSaisieLocale, cleJour, dateDuJourChoisi } from '../../core/temps.js';
import { peutNoter } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { Carte } from '../composants/carte.js';
import { ChoixHeure } from '../composants/choix-heure.js';
import { ChampNombre } from '../composants/champ-nombre.js';
import { ChampNote } from '../composants/champ-note.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { LigneNote } from '../composants/ligne-note.js';
import { useEnregistrement } from '../composants/enregistrement.js';
import { Animal } from '../illustrations/animaux.js';

export const MESSAGE_FIEVRE = 'En cas de doute, appelez votre médecin, ou le 15 en urgence.';
const TYPES_SANTE = ['temperature', 'medicament', 'vaccin', 'rendez_vous', 'note_sante'];
const ROUTE_DU_TYPE = { temperature: 'temperature', medicament: 'medicament', vaccin: 'vaccin', rendez_vous: 'rendez-vous', note_sante: 'note' };
const TYPE_DE_ROUTE = Object.fromEntries(Object.entries(ROUTE_DU_TYPE).map(([t, r]) => [r, t]));
const TITRES = { temperature: 'Température', medicament: 'Médicament', vaccin: 'Vaccin', rendez_vous: 'Rendez-vous', note_sante: 'Note de santé' };

const pad = (n) => String(n).padStart(2, '0');
const heureCourte = (d) => `${d.getHours()} h ${pad(d.getMinutes())}`;

function Champ({ etiquette, valeur, onChange, liste = null, type = 'text' }) {
  return html`<label class="champ"><span>${etiquette}</span>
    <input type=${type} value=${valeur} list=${liste} onInput=${(e) => onChange(e.currentTarget.value)} /></label>`;
}

// Un seul écran pour les cinq sortes de notes de santé.
export function FormulaireSante({ type: typeRoute = null, existant = null }) {
  const type = existant?.type ?? TYPE_DE_ROUTE[typeRoute] ?? 'note_sante';
  const { store } = useApp();
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const d = existant?.donnees ?? {};
  const [celsius, setCelsius] = useState(d.celsius != null ? formatNombre(d.celsius) : '');
  const [nom, setNom] = useState(d.nom ?? '');
  const [dose, setDose] = useState(d.dose ?? '');
  const [medecin, setMedecin] = useState(d.medecin ?? '');
  const [motif, setMotif] = useState(d.motif ?? '');
  const [questions, setQuestions] = useState(d.questions ?? '');
  const [texte, setTexte] = useState(d.texte ?? '');
  const [note, setNote] = useState(d.note ?? '');
  const [heure, setHeure] = useState(existant ? new Date(existant.debut) : null);
  const [dateRdv, setDateRdv] = useState(existant ? new Date(existant.debut) : null);
  const [dateVaccin, setDateVaccin] = useState(existant ? cleJour(new Date(existant.debut)) : cleJour(new Date()));
  const [erreur, setErreur] = useState(null);
  const temperature = lireNombre(celsius);

  async function valider() {
    let donnees;
    let debut = heure;
    let message;
    let futur = false;
    if (type === 'temperature') {
      if (temperature === null || temperature < 30 || temperature > 45) return setErreur('Écrivez la température, par exemple 37,8.');
      donnees = { celsius: temperature, note: note.trim() };
      message = `Température notée : ${formatNombre(temperature)} °C`;
    } else if (type === 'medicament') {
      if (!nom.trim()) return setErreur('Écrivez le nom du médicament.');
      donnees = { nom: nom.trim(), dose: dose.trim(), note: note.trim() };
      message = `${nom.trim()} noté`;
    } else if (type === 'vaccin') {
      if (!nom.trim()) return setErreur('Écrivez le nom du vaccin.');
      donnees = { nom: nom.trim(), note: note.trim() };
      debut = dateDuJourChoisi(dateVaccin);
      if (!debut) return setErreur(dateVaccin ? 'Cette date est dans le futur.' : 'Choisissez la date du vaccin.');
      message = 'Vaccin noté';
    } else if (type === 'rendez_vous') {
      if (!dateRdv) return setErreur('Choisissez la date et l\'heure du rendez-vous.');
      donnees = { medecin: medecin.trim(), motif: motif.trim(), questions: questions.trim() };
      debut = dateRdv;
      futur = true;
      message = 'Rendez-vous noté';
    } else {
      if (!texte.trim()) return setErreur('Écrivez la note.');
      donnees = { texte: texte.trim() };
      message = 'Note de santé enregistrée';
    }
    const res = existant
      ? await enregistrer(existant, { debut: debut ?? new Date(existant.debut), donnees }, 'Modification enregistrée', { retour: '/sante', futur })
      : await noter(type, { debut }, donnees, message, { futur, retour: type === 'temperature' || type === 'medicament' ? '/' : '/sante' });
    if (res?.erreur) setErreur(res.erreur);
  }

  return html`<${EnteteEcran} titre=${existant ? `Modifier : ${TITRES[type].toLowerCase()}` : TITRES[type]} section="sante" animal="colombe" />
    <div class="pile-large">
      ${type === 'temperature' ? html`
        <${ChampNombre} etiquette="Température" unite="°C" valeur=${celsius} onChange=${setCelsius} placeholder="37,5" />
        ${temperature !== null && estFievre(temperature) ? html`<div class="encadre carte-alerte pile">
          <p class="chiffre" style="color:var(--alerte)">${formatNombre(temperature)} °C</p>
          <p style="font-weight: 600">${MESSAGE_FIEVRE}</p>
        </div>` : null}` : null}
      ${type === 'medicament' ? html`
        <${Champ} etiquette="Nom du médicament" valeur=${nom} onChange=${setNom} liste="noms-medicaments" />
        <datalist id="noms-medicaments">${nomsMedicaments(store.evenements()).map((n) => html`<option value=${n} />`)}</datalist>
        <${Champ} etiquette="Dose (comme écrit sur l'ordonnance)" valeur=${dose} onChange=${setDose} />` : null}
      ${type === 'vaccin' ? html`
        <${Champ} etiquette="Nom du vaccin" valeur=${nom} onChange=${setNom} />
        <${Champ} etiquette="Date" type="date" valeur=${dateVaccin} onChange=${setDateVaccin} />` : null}
      ${type === 'rendez_vous' ? html`
        <label class="champ"><span>Date et heure</span>
          <input type="datetime-local" value=${dateRdv ? versSaisieLocale(dateRdv) : ''} onInput=${(e) => setDateRdv(depuisSaisieLocale(e.currentTarget.value))} /></label>
        <${Champ} etiquette="Médecin" valeur=${medecin} onChange=${setMedecin} />
        <${Champ} etiquette="Motif" valeur=${motif} onChange=${setMotif} />
        <label class="champ"><span>Questions à poser</span>
          <textarea rows="5" value=${questions} onInput=${(e) => setQuestions(e.currentTarget.value)} placeholder="Une question par ligne"></textarea></label>` : null}
      ${type === 'note_sante' ? html`<label class="champ"><span>Note</span>
        <textarea rows="5" value=${texte} onInput=${(e) => setTexte(e.currentTarget.value)} placeholder="Rhume, poussée dentaire…"></textarea></label>` : null}
      ${type === 'temperature' || type === 'medicament' ? html`<${ChoixHeure} valeur=${heure} onChange=${setHeure} />` : null}
      ${['temperature', 'medicament', 'vaccin'].includes(type) ? html`<${ChampNote} valeur=${note} onChange=${setNote} />` : null}
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      ${existant ? html`<${ZoneSuppression} onSupprimer=${() => supprimer(existant, { retour: '/sante' })} />` : null}
    </div>
    <${BarreAction} libelle=${existant ? 'Enregistrer' : 'Noter'} onClick=${valider} />`;
}

export function Sante() {
  const { store, membre, maintenant, naviguer } = useApp();
  const notes = store.evenements().filter((e) => TYPES_SANTE.includes(e.type));
  const aVenir = notes.filter((e) => e.type === 'rendez_vous' && new Date(e.debut) >= maintenant).reverse();
  const historique = notes.filter((e) => !aVenir.includes(e));
  const ajouts = TYPES_SANTE.filter((t) => peutNoter(membre, t));
  return html`<${EnteteEcran} titre="Santé" section="sante" animal="colombe" />
    <div class="pile-large">
      ${ajouts.length ? html`<div class="liste-menu">
        ${ajouts.map((t) => html`<button type="button" class="section-sante" onClick=${() => naviguer(`/sante/${ROUTE_DU_TYPE[t]}`)}>
          <span class="puce-section"><${Animal} nom="colombe" taille=${40} /></span>${TITRES[t]}</button>`)}
      </div>` : null}
      ${aVenir.length ? html`<section class="pile"><h2 class="titre-section">À venir</h2>
        ${aVenir.map((e) => html`<${CarteRendezVous} key=${e.id} rdv=${e} />`)}</section>` : null}
      <section class="pile"><h2 class="titre-section">Historique</h2>
        ${historique.length
          ? html`<div class="encadre" style="padding-top:4px;padding-bottom:4px">${historique.map((e) => html`<${LigneNote} key=${e.id} evt=${e} avecDate=${true} />`)}</div>`
          : html`<div class="vide"><${Animal} nom="colombe" taille=${72} /><p>Rien de noté pour l'instant.</p></div>`}
      </section>
      <p class="petit doux">L'appli ne remplace pas l'avis du médecin. En cas d'urgence, appelez le 15.</p>
    </div>`;
}

function CarteRendezVous({ rdv }) {
  const { maintenant, naviguer } = useApp();
  const d = new Date(rdv.debut);
  const jour = cleJour(d) === cleJour(maintenant) ? "Aujourd'hui"
    : cleJour(d) === cleJour(new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + 1)) ? 'Demain'
      : `Le ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  const questions = (rdv.donnees.questions ?? '').split('\n').filter((q) => q.trim()).length;
  return html`<${Carte} section="sante" animal="colombe" titre=${`Rendez-vous${rdv.donnees.medecin ? ` · ${rdv.donnees.medecin}` : ''}`}
    valeur=${`${jour} à ${heureCourte(d)}`} detail=${[rdv.donnees.motif, questions ? `${questions} question${questions > 1 ? 's' : ''} à poser` : null].filter(Boolean).join(' · ')}
    onClick=${() => naviguer(`/note/${rdv.id}`)} />`;
}

// Les cartes santé de l'accueil : dernier médicament, rendez-vous de la veille et du jour.
export function CartesSante() {
  const { store, maintenant } = useApp();
  const evenements = store.evenements();
  const medoc = dernierMedicament(evenements, maintenant);
  const rdvs = rendezVousAAfficher(evenements, maintenant);
  return html`
    ${medoc ? html`<${Carte} section="sante" animal="colombe" titre="Dernier médicament"
      valeur=${`${medoc.donnees.nom}, ${formatIlYa(new Date(medoc.debut), maintenant)}`} detail=${medoc.donnees.dose} />` : null}
    ${rdvs.map((r) => html`<${CarteRendezVous} key=${r.id} rdv=${r} />`)}`;
}

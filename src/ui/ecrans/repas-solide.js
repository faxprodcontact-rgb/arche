import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { ALIMENTS, FAMILLES, REACTIONS, alimentsDecouverts, normaliser } from '../../core/aliments.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { ChoixHeure } from '../composants/choix-heure.js';
import { ChampNote } from '../composants/champ-note.js';
import { BarreAction } from '../composants/barre-action.js';
import { ZoneSuppression } from '../composants/zone-suppression.js';
import { useEnregistrement } from '../composants/enregistrement.js';
import { Visage } from '../illustrations/visages.js';
import { pronom } from '../../core/textes.js';

export const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const APPRECIATIONS = [
  { valeur: 'aime', libelle: 'A aimé' },
  { valeur: 'bof', libelle: 'Bof' },
  { valeur: 'pas_aime', libelle: "N'a pas aimé" },
];
const QUANTITES = [
  { valeur: 'quelques_cuilleres', libelle: 'Quelques cuillères' },
  { valeur: 'moitie', libelle: 'La moitié' },
  { valeur: 'tout', libelle: 'Tout' },
];

export function RepasSolide({ existant = null }) {
  const { store, enfant } = useApp();
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const [choisis, setChoisis] = useState(existant?.donnees.aliments ?? []);
  const [famille, setFamille] = useState('legumes');
  const [recherche, setRecherche] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [quantite, setQuantite] = useState(existant?.donnees.quantite ?? 'moitie');
  const [appreciation, setAppreciation] = useState(existant?.donnees.appreciation ?? 'aime');
  const [reactions, setReactions] = useState(existant?.donnees.reactions ?? []);
  const [heure, setHeure] = useState(existant ? new Date(existant.debut) : null);
  const [note, setNote] = useState(existant?.donnees.note ?? '');
  const [erreur, setErreur] = useState(null);

  const connus = new Set(alimentsDecouverts(store.evenements()).map((a) => a.nom));
  const r = normaliser(recherche);
  const visibles = r ? ALIMENTS.filter((a) => a.nom.includes(r)) : ALIMENTS.filter((a) => a.famille === famille);
  const basculer = (nom) => setChoisis(choisis.includes(nom) ? choisis.filter((x) => x !== nom) : [...choisis, nom]);
  const ajouter = () => { const n = normaliser(nouveau); if (n && !choisis.includes(n)) setChoisis([...choisis, n]); setNouveau(''); };

  async function valider() {
    if (!choisis.length) return setErreur('Choisissez au moins un aliment.');
    const donnees = { aliments: choisis, quantite, appreciation, reactions, note: note.trim() };
    const decouvertes = choisis.filter((a) => !connus.has(a));
    const message = !existant && decouvertes.length ? `Nouvelle découverte : ${decouvertes.join(', ')}` : 'Repas noté';
    const res = existant ? await enregistrer(existant, { debut: heure ?? new Date(existant.debut), donnees }) : await noter('repas', { debut: heure }, donnees, message);
    if (res?.erreur) setErreur(res.erreur);
  }

  return html`<${EnteteEcran} titre=${existant ? 'Modifier le repas' : 'Repas solide'} section="repas" animal="ourson" />
    <div class="pile-large">
      ${choisis.length ? html`<div class="pile"><span class="etiquette">Au menu</span><div class="pastilles">
        ${choisis.map((a) => html`<button type="button" class="pastille" aria-pressed="true" onClick=${() => basculer(a)} aria-label=${`Retirer ${a}`}>${majuscule(a)} ×</button>`)}
      </div></div>` : null}
      <label class="champ"><span>Chercher un aliment</span>
        <input type="search" value=${recherche} onInput=${(e) => setRecherche(e.currentTarget.value)} placeholder="carotte, pomme…" /></label>
      ${r ? null : html`<${Pastilles} etiquette="Familles" valeur=${famille} onChange=${setFamille} options=${FAMILLES.map((f) => ({ valeur: f.cle, libelle: f.libelle }))} />`}
      <div class="pastilles">
        ${visibles.map((a) => html`<button type="button" class="pastille" aria-pressed=${choisis.includes(a.nom) ? 'true' : 'false'} onClick=${() => basculer(a.nom)}>
          ${majuscule(a.nom)}${connus.has(a.nom) ? null : html`<span class="petit" style="opacity:.7">· nouveau</span>`}
        </button>`)}
      </div>
      <div class="rangee">
        <label class="champ" style="flex:1"><span>Un autre aliment</span>
          <input type="text" value=${nouveau} onInput=${(e) => setNouveau(e.currentTarget.value)} onKeyDown=${(e) => e.key === 'Enter' && ajouter()} /></label>
        <button type="button" class="bouton" style="align-self:flex-end" onClick=${ajouter}>Ajouter</button>
      </div>
      <${Pastilles} etiquette="Quantité" valeur=${quantite} onChange=${setQuantite} options=${QUANTITES} />
      <div class="champ"><span class="etiquette">A-t-${pronom(enfant)} aimé ?</span>
        <div class="rangee" style="gap:8px">
          ${APPRECIATIONS.map((a) => html`<button type="button" class="pastille" style="flex:1;flex-direction:column;min-height:88px;border-radius:20px;justify-content:center"
            aria-pressed=${appreciation === a.valeur ? 'true' : 'false'} onClick=${() => setAppreciation(a.valeur)}>
            <${Visage} humeur=${a.valeur} taille=${36} />${a.libelle}</button>`)}
        </div>
      </div>
      <${Pastilles} etiquette="Réaction à surveiller (facultatif)" multiple=${true} valeur=${reactions} onChange=${setReactions}
        options=${REACTIONS.map((x) => ({ valeur: x.cle, libelle: x.libelle }))} />
      <${ChoixHeure} valeur=${heure} onChange=${setHeure} />
      <${ChampNote} valeur=${note} onChange=${setNote} />
      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      ${existant ? html`<${ZoneSuppression} onSupprimer=${() => supprimer(existant)} />` : null}
    </div>
    <${BarreAction} libelle=${existant ? 'Enregistrer' : 'Noter'} onClick=${valider} />`;
}

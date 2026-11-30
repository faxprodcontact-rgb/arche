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
import { lireNombre, formatNombre } from '../../core/nombres.js';

export const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const APPRECIATIONS = [
  { valeur: 'aime', libelle: 'A aimé' },
  { valeur: 'bof', libelle: 'Bof' },
  { valeur: 'pas_aime', libelle: "N'a pas aimé" },
];

export function RepasSolide({ existant = null }) {
  const { store, enfant } = useApp();
  const { noter, enregistrer, supprimer } = useEnregistrement();
  const [choisis, setChoisis] = useState(existant?.donnees.aliments ?? []);
  const [famille, setFamille] = useState('legumes');
  const [recherche, setRecherche] = useState('');
  const [nouveau, setNouveau] = useState('');
  // Le poids mangé de chaque aliment, en grammes (facultatif) : { carotte: '60' }.
  const [grammes, setGrammes] = useState(() => Object.fromEntries(Object.entries(existant?.donnees.grammes ?? {}).map(([a, g]) => [a, formatNombre(g)])));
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
    const poids = {};
    for (const a of choisis) {
      const texte = (grammes[a] ?? '').trim();
      if (!texte) continue;
      const g = lireNombre(texte);
      if (g === null || g <= 0 || g > 1000) return setErreur(`${majuscule(a)} : écrivez un poids en grammes, par exemple 60.`);
      poids[a] = g;
    }
    const donnees = { aliments: choisis, grammes: poids, appreciation, reactions, note: note.trim() };
    const decouvertes = choisis.filter((a) => !connus.has(a));
    const message = !existant && decouvertes.length ? `Nouvelle découverte : ${decouvertes.join(', ')}` : 'Repas noté';
    const res = existant ? await enregistrer(existant, { debut: heure ?? new Date(existant.debut), donnees }) : await noter('repas', { debut: heure }, donnees, message);
    if (res?.erreur) setErreur(res.erreur);
  }

  return html`<${EnteteEcran} titre=${existant ? 'Modifier le repas' : 'Repas solide'} section="repas" animal="ourson" />
    <div class="pile-large">
      ${choisis.length ? html`<div class="encadre pile">
        <span class="etiquette">Au menu · quantité mangée (facultatif)</span>
        ${choisis.map((a) => html`<div class="rangee" key=${a}>
          <span style="flex:1;font-weight:600">${majuscule(a)}</span>
          <label class="champ-nombre" style="width:132px">
            <input type="text" inputmode="decimal" autocomplete="off" aria-label=${`Grammes de ${a}`} placeholder="—"
              value=${grammes[a] ?? ''} onInput=${(e) => { const v = e.currentTarget.value; setGrammes((x) => ({ ...x, [a]: v })); }}
              style="min-height:48px;width:72px;padding:0 12px;border-radius:12px;border:1.5px solid var(--trait-fort);background:var(--fond-carte);font-size:20px" />
            <span class="unite" style="min-width:auto">g</span>
          </label>
          <button type="button" class="bouton-rond" aria-label=${`Retirer ${a}`} onClick=${() => basculer(a)}>×</button>
        </div>`)}
      </div>` : null}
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

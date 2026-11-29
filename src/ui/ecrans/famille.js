import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { uuid } from '../../data/uuid.js';
import { SECTIONS, PRESETS, appliquerPreset, avecPeutNoter } from '../../core/droits.js';
import { EnteteEcran } from '../composants/entete.js';
import { Pastilles } from '../composants/pastilles.js';
import { Avatar } from '../composants/avatar.js';
import { BarreAction } from '../composants/barre-action.js';
import { ChoixAnimal } from './premier-lancement.js';
import { genererCode, empreinteCode } from '../../core/codes.js';

const ADRESSE = 'https://faxprodcontact-rgb.github.io/arche/';

// Le code d'accès d'un membre : créé à la demande, affiché une seule fois, à envoyer par WhatsApp ou SMS.
function CodeAcces({ membre }) {
  const { client, synchro, enfant } = useApp();
  const [code, setCode] = useState(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(null);
  if (!client) return null;
  const message = (c) => `Voici ton accès au carnet de ${enfant.prenom} :\n1. Ouvre ${ADRESSE} dans Safari (iPhone) ou Chrome (Android), puis ajoute-la à l'écran d'accueil.\n2. Ouvre l'appli depuis son icône et tape ce code : ${c}`;
  async function creer() {
    setOccupe(true); setErreur(null);
    try {
      await synchro.synchroniser();
      const nouveau = genererCode();
      await client.rpc('definir_code', { membre: membre.id, empreinte: await empreinteCode(nouveau) });
      setCode(nouveau);
    } catch (err) { setErreur(`Impossible de créer le code : ${err.message}`); } finally { setOccupe(false); }
  }
  const partager = async () => {
    try { if (navigator.share) await navigator.share({ text: message(code) }); else await navigator.clipboard.writeText(message(code)); } catch { /* partage annulé */ }
  };
  return html`<section class="encadre pile">
    <h3>Accès à l'appli</h3>
    ${code ? html`<p class="doux">Envoyez ce code à ${membre.nom_affiche}. Il ne s'affichera plus ; un nouveau code remplace l'ancien.</p>
      <p class="chiffre" style="font-size:24px;letter-spacing:0.04em;text-align:center">${code}</p>
      <button type="button" class="bouton-principal" onClick=${partager}>Envoyer le code</button>`
      : html`<p class="doux">Un code personnel permet à ${membre.nom_affiche || 'ce membre'} d'ouvrir le carnet sur son téléphone, avec les droits choisis ici.</p>
      <button type="button" class="bouton" disabled=${occupe} onClick=${creer}>${occupe ? 'Création…' : 'Créer un code d\'accès'}</button>`}
    ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
  </section>`;
}

const NOMS_SECTIONS = { repas: 'Repas (et réserve de lait)', sommeil: 'Sommeil', couches: 'Couches', sante: 'Santé', croissance: 'Croissance', premieres_fois: 'Premières fois' };
const LIENS = ['Papy', 'Mamie', 'Tonton', 'Tata', 'Parrain', 'Marraine', 'Nounou', 'Autre'];

function resumeDroits(m) {
  if (m.role === 'parent') return 'Parent : accès à tout';
  const vues = m.parties_visibles?.length ?? 0;
  return `${vues} partie${vues > 1 ? 's' : ''} visible${vues > 1 ? 's' : ''}${m.peut_noter ? ' · peut noter quand il garde' : ''}`;
}

export function Famille() {
  const { store, membres, naviguer } = useApp();
  const actifs = store.membresActifs();
  const parents = actifs.filter((m) => m.role === 'parent');
  const famille = actifs.filter((m) => m.role !== 'parent');
  const ligne = (m) => html`<button type="button" class="ligne-note" key=${m.id} onClick=${() => naviguer(`/famille/${m.id}`)}>
    <${Avatar} membre=${m} taille=${44} />
    <span class="texte"><span style="display:block;font-weight: 600">${m.nom_affiche}${m.role !== 'parent' ? html` <span class="doux">· ${m.lien}</span>` : null}</span>
      <span class="petit doux">${resumeDroits(m)}</span></span>
  </button>`;
  return html`<${EnteteEcran} titre="La famille" retour="/reglages" />
    <div class="pile-large">
      <section class="pile"><h2 class="titre-section">Les parents</h2><div class="encadre" style="padding-top:4px;padding-bottom:4px">${parents.map(ligne)}</div></section>
      <section class="pile"><h2 class="titre-section">La famille</h2>
        ${famille.length ? html`<div class="encadre" style="padding-top:4px;padding-bottom:4px">${famille.map(ligne)}</div>`
          : html`<p class="doux">Personne pour l'instant. Ajoutez papy, mamie, tonton, tata… et choisissez ce qu'ils voient.</p>`}
      </section>
      <button type="button" class="bouton-principal" onClick=${() => naviguer('/famille/nouveau')}>Ajouter un membre de la famille</button>
      <p class="petit doux">Ouvrez un membre pour lui créer un code d'accès personnel.</p>
    </div>`;
}

export function Membre({ id }) {
  const { store, membres, executer, toast, naviguer, setApercu, moi } = useApp();
  const existant = id === 'nouveau' ? null : membres.find((m) => m.id === id);
  const [m, setM] = useState(() => existant ?? { id: uuid(), nom_affiche: '', lien: 'Papy', animal: 'elephant', role: 'famille', ...PRESETS.nouvelles });
  const [erreur, setErreur] = useState(null);
  const [confirmer, setConfirmer] = useState(false);
  const parent = m.role === 'parent';
  const preset = !parent && Object.entries(PRESETS).find(([, p]) =>
    p.peut_noter === m.peut_noter && p.parties_visibles.length === m.parties_visibles.length && p.parties_visibles.every((s) => m.parties_visibles.includes(s)))?.[0];

  const basculerPartie = (s) => {
    const visibles = m.parties_visibles.includes(s) ? m.parties_visibles.filter((x) => x !== s) : [...m.parties_visibles, s];
    setM({ ...m, parties_visibles: SECTIONS.filter((x) => visibles.includes(x)) });
  };
  async function enregistrer() {
    if (!m.nom_affiche.trim()) return setErreur('Écrivez un prénom ou un surnom.');
    await executer(store.enregistrerMembre({ ...m, nom_affiche: m.nom_affiche.trim() }));
    toast(existant ? 'Modifications enregistrées' : `${m.nom_affiche.trim()} fait partie de l'arche`);
    naviguer('/famille');
  }
  async function retirer() {
    await executer(store.supprimerMembre(m.id));
    toast(`${m.nom_affiche} a été retiré`, { annuler: () => executer(store.enregistrerMembre({ ...m, retire_le: null })) });
    naviguer('/famille');
  }

  return html`<${EnteteEcran} titre=${existant ? m.nom_affiche : 'Nouveau membre'} retour="/famille" />
    <div class="pile-large">
      <label class="champ"><span>Prénom ou surnom</span>
        <input type="text" value=${m.nom_affiche} onInput=${(e) => setM({ ...m, nom_affiche: e.currentTarget.value })} /></label>
      ${parent ? null : html`<${Pastilles} etiquette="Lien avec le bébé" valeur=${m.lien} onChange=${(lien) => setM({ ...m, lien })}
        options=${LIENS.map((l) => ({ valeur: l, libelle: l }))} />`}
      <${ChoixAnimal} valeur=${m.animal} onChange=${(animal) => setM({ ...m, animal })} />

      ${parent ? html`<p class="doux">Un parent a accès à tout.</p>` : html`
        <section class="pile">
          <span class="etiquette">En une touche</span>
          <div class="rangee" style="gap:8px">
            <button type="button" class="pastille" style="flex:1;min-height:72px;border-radius:18px;flex-direction:column;justify-content:center" aria-pressed=${preset === 'nouvelles' ? 'true' : 'false'}
              onClick=${() => setM(appliquerPreset(m, 'nouvelles'))}>Prendre des nouvelles<span class="petit" style="font-weight:600;opacity:.8">voir, sans noter</span></button>
            <button type="button" class="pastille" style="flex:1;min-height:72px;border-radius:18px;flex-direction:column;justify-content:center" aria-pressed=${preset === 'garde' ? 'true' : 'false'}
              onClick=${() => setM(appliquerPreset(m, 'garde'))}>Garder le bébé<span class="petit" style="font-weight:600;opacity:.8">tout voir, et noter</span></button>
          </div>
        </section>
        <section class="encadre pile">
          <span class="etiquette">Ce que ${m.nom_affiche || 'ce membre'} voit</span>
          ${SECTIONS.map((s) => html`<label class="case" key=${s}><input type="checkbox" checked=${m.parties_visibles.includes(s)} onChange=${() => basculerPartie(s)} />${NOMS_SECTIONS[s]}</label>`)}
          <hr style="border:none;border-top:1px solid var(--trait);width:100%" />
          <label class="case"><input type="checkbox" checked=${m.peut_noter} onChange=${(e) => setM(avecPeutNoter(m, e.currentTarget.checked))} />
            <span>Peut noter quand il garde le bébé<span class="petit doux" style="display:block;font-weight:600">Biberons, repas, dodos, couches, température et médicaments</span></span></label>
        </section>`}

      ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
      ${existant && m.id !== moi.id ? html`<${CodeAcces} membre=${m} />` : null}
      ${existant && !parent ? html`<button type="button" class="bouton" onClick=${() => { setApercu(m.id); naviguer('/'); }}>Voir l'appli comme ${m.nom_affiche}</button>` : null}
      ${existant && m.id !== moi.id ? (confirmer
        ? html`<div class="rangee"><button type="button" class="bouton bouton-danger" onClick=${retirer}>Oui, retirer</button>
            <button type="button" class="bouton" onClick=${() => setConfirmer(false)}>Garder</button></div>`
        : html`<button type="button" class="bouton-lien" style="color:var(--sante-encre)" onClick=${() => setConfirmer(true)}>Retirer ${m.nom_affiche} de l'arche</button>`) : null}
    </div>
    <${BarreAction} libelle=${existant ? 'Enregistrer' : 'Ajouter'} onClick=${enregistrer} />`;
}
